# Network transport evidence (F02-B03/B07)

The WebSocket and EventSource regressions exercise the shared wrapped runtime in the Chromium, Firefox and WebKit browser jobs. The test-only loopback observer implements a minimal WebSocket handshake and sends a single SSE message. It records request arrival before responding. Each test requires:

1. The unsandboxed host browser successfully establishes the connection (WebSocket open or SSE message).
2. Exactly one matching control request is recorded.
3. The opaque inner frame reports an error or exception using the same API.
4. The observer records no additional requests after a bounded observation window.

A missing API, timeout or unsuccessful host control fails the test rather than counting as evidence of blocking. These checks cover the specific exercised local connection attempts, not every transport, redirect, origin or browser configuration.

WebRTC/UDP is **unverified**: the earlier loopback UDP experiment did not observe traffic from its positive control. Do not infer UDP isolation from the HTTP, WebSocket or SSE ledger. The arbitrary-source execution gate remains closed; this suite changes no permissions, production runtime or security policy.
