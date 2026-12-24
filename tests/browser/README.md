# Runtime feasibility probes

Test-only HTTP harness, not a WordPress runtime or security gate. No plugin routes or arbitrary preview are enabled.

The Runtime probes workflow runs Playwright in Chromium, Firefox and WebKit against a local HTTP server. It installs an exact Playwright version in a temporary directory; a committed dependency lockfile is still required before production security-gate use.

Current probes cover portions of F02-B01, B02, B03 and B05: interactive instances, parent DOM isolation, Custom Elements, fetch and image resource blocking. CI results must be checked before claiming these pass.

Next: authenticated wp-env context, server-side side-effect assertions (including credentialed requests), iframe self-navigation (not comprehensively blocked by CSP), cross-instance access, malformed markup, messaging, storage, workers, forms, popups and downloads. The HTTP harness cannot establish WordPress credential isolation. Do not enable arbitrary source preview until the agreed gate is satisfied.
