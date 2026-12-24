# Runtime feasibility probes

Initial test-only static harness, not a WordPress runtime or security gate. No plugin routes or arbitrary preview are enabled.

Run with Playwright after installing a locked @playwright/test dependency and browser binaries. Dependency setup, CI integration and execution remain outstanding. Run runtime.spec.js in Chromium, Firefox and WebKit.

The file URL harness is only a preliminary functional/origin probe; it cannot establish HTTP or WordPress credential isolation. Move to an HTTP-served harness and authenticated wp-env context before drawing security conclusions. Add network request and server-side side-effect assertions, especially iframe self-navigation (not comprehensively blocked by CSP), cross-instance access, malformed markup, messaging, storage, workers, forms, popups and downloads. Do not enable arbitrary source preview until the agreed gate is satisfied.

Current probes cover portions of F02-B01, B02 and B05 only. No tests have been run yet.
