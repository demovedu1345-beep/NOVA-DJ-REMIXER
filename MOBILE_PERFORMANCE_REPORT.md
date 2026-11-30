# Audify AI DJ — Mobile Performance Report

## 1. Multi-Profile Headless Mobile Benchmarks (Median of 3 Runs per Profile)

Measured via Playwright + Chromium CDP throttling against `scripts/dev-server.mjs` (`public/index.html`):

| Profile | Viewport | Throttling | Median LCP | Median CLS | Median Long Tasks (>50ms) | JS Heap | Horizontal Overflow | Errors |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **iPhone Cold (Unthrottled)** | `390x844` | None | **56 ms** | **0** | 23 | 38 MB | `false` | 0 |
| **iPhone Cold (Low-End Mobile)** | `390x844` | 4x CPU + Slow 4G (1.6 Mbps, 150 ms RTT) | **2,100 ms** | **0** | 32 | 10 MB | `false` | 0 |
| **Android Cold (Low-End Mobile)** | `412x915` | 4x CPU + Slow 4G (1.6 Mbps, 150 ms RTT) | **2,104 ms** | **0** | 28 | 10 MB | `false` | 0 |
| **iPhone Warm Cache** | `390x844` | 4x CPU | **148 ms** | **0.0083** | 44 | — | `false` | 0 |

- **LCP Target (`<= 2500 ms`):** **PASS** across all 4 profiles (`56 ms`–`2,104 ms`).
- **CLS Target (`<= 0.1`):** **PASS** across all 4 profiles (`0`–`0.0083`).
- **Large-List Virtualization (`public/js/ui/virtual-list.js`):** `10,000` synthetic track records mounted in `0.5 ms`, rendering `14` initial DOM nodes and `20` DOM nodes after scrolling to row `#4994`.
- **Physical-Device Field INP & Lighthouse CI:** **NOT TESTED** on physical iOS/Android hardware in this headless Windows environment. Note: first-click panel-open latency measured during cold JS hydration in headless Chromium was `1,508 ms`–`4,012 ms` under 4x CPU throttling while Next.js static chunks were hydrating.
