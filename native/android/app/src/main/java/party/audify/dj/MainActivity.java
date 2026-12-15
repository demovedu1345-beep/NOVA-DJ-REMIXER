package party.audify.dj;

import android.Manifest;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int REQ_POST_NOTIFICATIONS = 1001;
    private static final String DEFAULT_API_ORIGIN = "https://audify-ai-dj.vercel.app";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AudifyAudioPlugin.class);
        super.onCreate(savedInstanceState);
        requestNotificationPermissionIfNeeded();
        installApiOriginShim();
    }

    private void requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        REQ_POST_NOTIFICATIONS
                );
            }
        }
    }

    private void installApiOriginShim() {
        if (this.bridge == null) return;
        String apiOrigin = DEFAULT_API_ORIGIN;
        try {
            String configured = this.bridge.getConfig().getPluginConfiguration("AudifyAudio").getString("apiOrigin");
            if (configured != null && !configured.trim().isEmpty()) {
                apiOrigin = configured.trim().replaceAll("/+$", "");
            }
        } catch (Exception ignored) {}

        final String shimJs =
                "(function(){" +
                "if(window.__AUDIFY_API_SHIM__)return;" +
                "window.__AUDIFY_API_SHIM__=true;" +
                "var apiOrigin=" + JSONObject.quote(apiOrigin) + ";" +
                "window.__AUDIFY_API_ORIGIN__=apiOrigin;" +
                "var origFetch=window.fetch;" +
                "if(typeof origFetch==='function'&&(location.origin==='https://localhost'||location.origin==='capacitor://localhost'||location.origin==='http://localhost')){" +
                "window.fetch=function(input,init){" +
                "try{" +
                "var url=typeof input==='string'?input:(input&&input.url?input.url:'');" +
                "if(url&&url.indexOf('/api/')===0){" +
                "var nextUrl=apiOrigin+url;" +
                "var nextInit=init?Object.assign({},init):{};" +
                "if(!nextInit.credentials)nextInit.credentials='include';" +
                "return origFetch.call(this,typeof input==='string'?nextUrl:new Request(nextUrl,input),nextInit);" +
                "}" +
                "}catch(e){}" +
                "return origFetch.call(this,input,init);" +
                "};" +
                "}" +
                "})();";

        this.bridge.setWebViewClient(new BridgeWebViewClient(this.bridge) {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                view.evaluateJavascript(shimJs, null);
            }
        });
    }
}
