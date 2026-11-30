import Foundation
import Capacitor
import AVFoundation
import MediaPlayer

struct AudifyNativeSegment {
    let songId: String
    let title: String
    let artist: String
    let artworkUrl: String?
    let streamUrl: URL
    let startSec: Double
    let endSec: Double?
    let durationSec: Double
}

@objc(AudifyAudioPlugin)
public class AudifyAudioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AudifyAudioPlugin"
    public let jsName = "AudifyAudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "loadQueue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pause", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "seek", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "next", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "previous", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getState", returnType: CAPPluginReturnPromise)
    ]

    private var player: AVPlayer?
    private var queue: [AudifyNativeSegment] = []
    private var currentIndex: Int = 0
    private var queueRevision: Int = 0
    private var userPaused: Bool = false
    private var boundaryObserver: Any?
    private var timeObserver: Any?
    private var endObserver: NSObjectProtocol?
    private var remoteConfigured = false

    public override func load() {
        configureAudioSession()
        configureRemoteCommands()
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleInterruption(_:)),
            name: AVAudioSession.interruptionNotification,
            object: AVAudioSession.sharedInstance()
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleRouteChange(_:)),
            name: AVAudioSession.routeChangeNotification,
            object: AVAudioSession.sharedInstance()
        )
    }

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playback, mode: .default, options: [.allowAirPlay, .allowBluetoothA2DP])
            try session.setActive(true)
        } catch {
            notifyListeners("audioError", data: ["message": "AVAudioSession setup failed: \(error.localizedDescription)"])
        }
    }

    private func configureRemoteCommands() {
        guard !remoteConfigured else { return }
        remoteConfigured = true
        let center = MPRemoteCommandCenter.shared()

        center.playCommand.isEnabled = true
        center.playCommand.addTarget { [weak self] _ in
            self?.resumeInternal()
            return .success
        }

        center.pauseCommand.isEnabled = true
        center.pauseCommand.addTarget { [weak self] _ in
            self?.pauseInternal()
            return .success
        }

        center.nextTrackCommand.isEnabled = true
        center.nextTrackCommand.addTarget { [weak self] _ in
            self?.advanceQueue(step: 1)
            return .success
        }

        center.previousTrackCommand.isEnabled = true
        center.previousTrackCommand.addTarget { [weak self] _ in
            self?.handlePrevious()
            return .success
        }

        center.changePlaybackPositionCommand.isEnabled = true
        center.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let posEvent = event as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            self?.seekInternal(seconds: posEvent.positionTime)
            return .success
        }
    }

    @objc func loadQueue(_ call: CAPPluginCall) {
        guard let rawTracks = call.getArray("tracks", JSObject.self) else {
            call.reject("tracks array is required")
            return
        }
        let startIdx = call.getInt("startIndex") ?? 0
        let rev = call.getInt("revision") ?? (queueRevision + 1)
        let autoplay = call.getBool("autoplay") ?? true

        var parsed: [AudifyNativeSegment] = []
        for item in rawTracks {
            guard let urlStr = item["audioUrl"] as? String, let url = URL(string: urlStr) else { continue }
            let songId = (item["song_id"] as? String) ?? UUID().uuidString
            let title = (item["title"] as? String) ?? "Audify Track"
            let artist = (item["artist"] as? String) ?? "Audify DJ"
            let artwork = item["artworkUrl"] as? String
            let startSec = max(0, (item["entry_sec"] as? Double) ?? 0)
            let endRaw = item["exit_sec"] as? Double
            let playFull = (item["play_full"] as? Bool) ?? false
            let durationSec = max(1, (item["duration_sec"] as? Double) ?? 210)
            let endSec: Double? = (!playFull && endRaw != nil && endRaw! > startSec) ? min(endRaw!, durationSec) : nil

            parsed.append(AudifyNativeSegment(
                songId: songId,
                title: title,
                artist: artist,
                artworkUrl: artwork,
                streamUrl: url,
                startSec: startSec,
                endSec: endSec,
                durationSec: durationSec
            ))
        }

        queueRevision = rev
        queue = parsed
        currentIndex = max(0, min(startIdx, max(0, queue.count - 1)))

        if queue.isEmpty {
            cleanupObservers()
            player?.pause()
            emitState("IDLE")
            call.resolve(["loaded": 0, "revision": queueRevision])
            return
        }

        playSegment(at: currentIndex, autoplay: autoplay)
        call.resolve(["loaded": queue.count, "revision": queueRevision, "index": currentIndex])
    }

    @objc func play(_ call: CAPPluginCall) {
        resumeInternal()
        call.resolve(["state": "PLAYING"])
    }

    @objc func pause(_ call: CAPPluginCall) {
        pauseInternal()
        call.resolve(["state": "PAUSED"])
    }

    @objc func seek(_ call: CAPPluginCall) {
        let sec = call.getDouble("seconds") ?? 0
        seekInternal(seconds: sec)
        call.resolve(["seconds": sec])
    }

    @objc func next(_ call: CAPPluginCall) {
        advanceQueue(step: 1)
        call.resolve(["index": currentIndex])
    }

    @objc func previous(_ call: CAPPluginCall) {
        handlePrevious()
        call.resolve(["index": currentIndex])
    }

    @objc func getState(_ call: CAPPluginCall) {
        let current = currentIndex < queue.count ? queue[currentIndex] : nil
        let pos = player?.currentTime().seconds ?? 0
        let state = (player?.rate ?? 0) > 0 ? "PLAYING" : (userPaused ? "PAUSED" : "IDLE")
        call.resolve([
            "state": state,
            "index": currentIndex,
            "revision": queueRevision,
            "songId": current?.songId ?? "",
            "position": pos.isFinite ? pos : 0
        ])
    }

    private func playSegment(at index: Int, autoplay: Bool) {
        guard index >= 0 && index < queue.count else {
            emitState("ENDED")
            return
        }
        currentIndex = index
        userPaused = !autoplay
        let seg = queue[index]

        cleanupObservers()
        configureAudioSession()
        emitState("LOADING")

        let item = AVPlayerItem(url: seg.streamUrl)
        if player == nil {
            player = AVPlayer(playerItem: item)
            player?.automaticallyWaitsToMinimizeStalling = true
        } else {
            player?.replaceCurrentItem(with: item)
        }

        if seg.startSec > 0 {
            let startTime = CMTime(seconds: seg.startSec, preferredTimescale: 600)
            player?.seek(to: startTime, toleranceBefore: .zero, toleranceAfter: .zero)
        }

        // Enforce Audify DJ exit_sec natively even when JS WebView is suspended
        if let endSec = seg.endSec, endSec > seg.startSec {
            let boundary = CMTime(seconds: endSec, preferredTimescale: 600)
            boundaryObserver = player?.addBoundaryTimeObserver(
                forTimes: [NSValue(time: boundary)],
                queue: .main
            ) { [weak self] in
                self?.advanceQueue(step: 1)
            }
        }

        endObserver = NotificationCenter.default.addObserver(
            forName: .AVPlayerItemDidPlayToEndTime,
            object: item,
            queue: .main
        ) { [weak self] _ in
            self?.advanceQueue(step: 1)
        }

        timeObserver = player?.addPeriodicTimeObserver(
            forInterval: CMTime(seconds: 1.0, preferredTimescale: 10),
            queue: .main
        ) { [weak self] cmTime in
            self?.updateNowPlayingPosition(cmTime.seconds)
        }

        if autoplay {
            player?.play()
            emitState("PLAYING")
        } else {
            emitState("READY")
        }
        updateNowPlayingMetadata(seg)
    }

    private func resumeInternal() {
        userPaused = false
        configureAudioSession()
        player?.play()
        emitState("PLAYING")
    }

    private func pauseInternal() {
        userPaused = true
        player?.pause()
        emitState("PAUSED")
    }

    private func seekInternal(seconds: Double) {
        let clamped = max(0, seconds)
        let target = CMTime(seconds: clamped, preferredTimescale: 600)
        player?.seek(to: target, toleranceBefore: .zero, toleranceAfter: .zero)
        updateNowPlayingPosition(clamped)
    }

    private func handlePrevious() {
        let pos = player?.currentTime().seconds ?? 0
        let segStart = currentIndex < queue.count ? queue[currentIndex].startSec : 0
        if (pos - segStart) > 4.0 {
            seekInternal(seconds: segStart)
        } else {
            advanceQueue(step: -1)
        }
    }

    private func advanceQueue(step: Int) {
        let nextIdx = currentIndex + step
        if nextIdx < 0 || nextIdx >= queue.count {
            player?.pause()
            emitState("ENDED")
            return
        }
        playSegment(at: nextIdx, autoplay: true)
    }

    private func updateNowPlayingMetadata(_ seg: AudifyNativeSegment) {
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: seg.title,
            MPMediaItemPropertyArtist: seg.artist,
            MPMediaItemPropertyAlbumTitle: "Audify AI DJ",
            MPMediaItemPropertyPlaybackDuration: seg.durationSec,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: seg.startSec,
            MPNowPlayingInfoPropertyPlaybackRate: userPaused ? 0.0 : 1.0
        ]
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func updateNowPlayingPosition(_ seconds: Double) {
        guard seconds.isFinite else { return }
        var info = MPNowPlayingInfoCenter.default().nowPlayingInfo ?? [:]
        info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = seconds
        info[MPNowPlayingInfoPropertyPlaybackRate] = (player?.rate ?? 0) > 0 ? 1.0 : 0.0
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        notifyListeners("progress", data: ["seconds": seconds, "index": currentIndex, "revision": queueRevision])
    }

    @objc private func handleInterruption(_ notification: Notification) {
        guard let info = notification.userInfo,
              let typeRaw = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: typeRaw) else { return }

        if type == .began {
            player?.pause()
            emitState("PAUSED")
        } else if type == .ended {
            let optsRaw = info[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
            let opts = AVAudioSession.InterruptionOptions(rawValue: optsRaw)
            if opts.contains(.shouldResume) && !userPaused {
                resumeInternal()
            }
        }
    }

    @objc private func handleRouteChange(_ notification: Notification) {
        guard let info = notification.userInfo,
              let reasonRaw = info[AVAudioSessionRouteChangeReasonKey] as? UInt,
              let reason = AVAudioSession.RouteChangeReason(rawValue: reasonRaw) else { return }
        if reason == .oldDeviceUnavailable {
            pauseInternal()
        }
    }

    private func emitState(_ state: String) {
        let seg = currentIndex < queue.count ? queue[currentIndex] : nil
        notifyListeners("playbackState", data: [
            "state": state,
            "index": currentIndex,
            "revision": queueRevision,
            "songId": seg?.songId ?? ""
        ])
    }

    private func cleanupObservers() {
        if let obs = boundaryObserver {
            player?.removeTimeObserver(obs)
            boundaryObserver = nil
        }
        if let obs = timeObserver {
            player?.removeTimeObserver(obs)
            timeObserver = nil
        }
        if let obs = endObserver {
            NotificationCenter.default.removeObserver(obs)
            endObserver = nil
        }
    }

    deinit {
        cleanupObservers()
        NotificationCenter.default.removeObserver(self)
    }
}
