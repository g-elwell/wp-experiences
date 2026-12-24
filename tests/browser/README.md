# Runtime feasibility probes

Test-only HTTP harness, not a WordPress runtime or security gate. No plugin routes or arbitrary preview are enabled.

Run `npm ci`, `npx playwright install` and `npx playwright test --config=tests/browser/playwright.config.js` from the repository root. The Runtime probes workflow tests Chromium, Firefox and WebKit with the committed npm lockfile.

The original four probes passed in all three browsers in workflow 51597664722. They cover portions of F02-B01, B02, B03 and B05: interactive instances, parent DOM isolation, Custom Elements, fetch and image resource blocking. The self-navigation diagnostic checks whether the current candidate permits an actual HTTP request from iframe navigation despite restrictive CSP. A passing diagnostic reproduces the blocker, not security approval. The diagnostic and locked CI changes were subsequently verified in workflow 51603740494.

Next: authenticated wp-env context, server-side side-effect assertions (including credentialed requests), cross-instance access, malformed markup, messaging, storage, workers, forms, popups and downloads. The HTTP harness cannot establish WordPress credential isolation. Do not enable arbitrary source preview until the agreed gate is satisfied.

## Containing frame experiment

The single-frame diagnostic reproduced a navigation request in all three browser engines in workflow 51603740494. This is a limitation of the original candidate, not a passing isolation gate.

The second candidate uses a repository-controlled containing frame with a restrictive frame policy, and a separate opaque child for the Experience source. The host retains its own CSP. Locally, all eight tests passed in Chromium, including an interactive calculator, containment of child navigation and safe source serialization. The original candidate passed cross-browser CI; authenticated WordPress validation remained pending before the preview increment.


## Shared runtime and editor preview

The containing-frame candidate passed all eight tests in Chromium, Firefox and WebKit in workflow 51608040232. The preview increment extracts the candidate into src/runtime.js; the harness and WordPress editor use the same code. Ten local Chromium tests passed, including two independent wrapped Custom Elements and bounded responsive viewport width. The editor permits only the exact built-in calculator example to run, requires an explicit preview action, and removes the frame when the source changes or preview is closed.

The expanded WordPress browser suite tests preview/reopen, unsaved source, a public-page fixture, and a harmless local request observer installed exclusively in the CI test site. The three-browser WordPress matrix still needs verification. No arbitrary preview or public rendering endpoint is enabled. No message bridge is provided yet; no dynamic height or in-frame error reporting. Remaining M02 validation and CPU/memory limitations must be addressed before enabling general source execution.
