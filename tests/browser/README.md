# Runtime feasibility probes

Test-only HTTP harness, not a WordPress runtime or security gate. No plugin routes or arbitrary preview are enabled.

Run `npm ci`, `npx playwright install` and `npx playwright test --config=tests/browser/playwright.config.js` from the repository root. The Runtime probes workflow tests Chromium, Firefox and WebKit with the committed npm lockfile.

The original four probes passed in all three browsers in workflow 51597664722. They cover portions of F02-B01, B02, B03 and B05: interactive instances, parent DOM isolation, Custom Elements, fetch and image resource blocking. The self-navigation diagnostic checks whether the current candidate permits an actual HTTP request from iframe navigation despite restrictive CSP. A passing diagnostic reproduces the blocker, not security approval. The diagnostic and locked CI change still need a new workflow run.

Next: authenticated wp-env context, server-side side-effect assertions (including credentialed requests), cross-instance access, malformed markup, messaging, storage, workers, forms, popups and downloads. The HTTP harness cannot establish WordPress credential isolation. Do not enable arbitrary source preview until the agreed gate is satisfied.

## Containing frame experiment

The single-frame diagnostic reproduced a navigation request in all three browser engines in workflow 51603740494. This is a limitation of the original candidate, not a passing isolation gate.

The second candidate uses a repository-controlled containing frame with a restrictive frame policy, and a separate opaque child for the Experience source. The host retains its own CSP. Locally, all eight tests passed in Chromium, including an interactive calculator, containment of child navigation and safe source serialization. Cross-browser CI and the authenticated WordPress context still need verification; this experiment is not wired into the plugin.
