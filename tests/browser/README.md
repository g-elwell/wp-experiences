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

The expanded WordPress browser suite tests preview/reopen, unsaved source, a public-page fixture, and a harmless local request observer installed exclusively in the CI test site. All 21 WordPress cases passed across Chromium, Firefox and WebKit in workflow 51616316071; the 10 runtime cases passed in each browser in workflow 51616316008. Playground packaging and smoke tests also passed. These are partial validation, not approval of general source execution.

## Preview sizing, diagnostics and further validation

The editor offers two explicitly host-selected heights (360px and 640px), with a runtime clamp of 240–720px and responsive width. Resizing does not reload the frame. Optional authoring error feedback is rendered inside the source document as plain text; it is advisory and may be hidden or modified by that document. It has no access to host data and does not send any messages. WebKit redacts script error details in opaque frames (the generic error notice still appears); detailed promise rejection reporting was verified in Chromium and Firefox, not WebKit. The runtime does not accept messages to resize, report errors, or request privileged operations. If a bridge is added in future, its source, lifecycle, schema, size and rate must be independently validated.

The additional six runtime cases exercise the size bounds/state, script/rejection feedback, host cookie/storage and sibling DOM access, forms/new windows/downloads, worker/HTTP resource loading, and ignored host-directed frame messages. The HTTP observer now records both GET and POST and the suite includes a POST positive control. The authoring test verifies height changes preserve calculator state and the size control is hidden after close. Local Chromium validation: 16 cases passed; the full multi-browser and wp-env suites are required in CI.

### Remaining M02 gate

- The local HTTP observer verifies only the tested HTTP behaviours, not every browser transport or network operation. An exploratory loopback UDP check was inconclusive because its unsandboxed positive control did not observe traffic; no coverage claim is made for it. The execution environment also did not expose a usable local interface enumeration for that experiment.
- Opaque browser frames do not provide reliable independent CPU or memory quotas. Bounded source bytes and viewport dimensions do not bound execution cost. Do not claim hard resource isolation.
- Cross-instance DOM isolation is tested; frame messages remain possible at the browser level. The plugin accepts no inbound frame messages. Other host code is outside this assurance.
- No arbitrary preview or public rendering endpoint is enabled. General source execution remains gated until the outstanding criteria have been evidenced or the product's trust/isolation requirements are explicitly reconsidered. Do not interpret diagnostics or additional browser checks as a complete gate.

## Curated publication demo (M03a)

The WordPress suite includes publication and generic-block coverage: reject unauthorised and nonce-less publication, explicit snapshot creation, draft edits preserving the published release, select the released identity in Gutenberg as a normal editor, and render two independent instances on an anonymous public page. WP-CLI release tests also cover invalid candidates, corrupted snapshots and the private definition boundary. General-purpose preview and publication are still gated.

## Self-contained HTML profile — compatibility corpus

`fixtures/reading-time.html` is an original repository-authored test fixture (no third-party source, assets or libraries). It is a complete HTML document, not a WordPress component. The shared containing-frame runtime must preserve:

- F02-B01/B07: standards-mode HTML, document title, inline CSS and scripts, native range control, inline SVG, canvas rendering, embedded data image and a Custom Element with open shadow DOM.
- F02-B05/B07: separate copies maintain independent input and shadow DOM state.
- F02-B02: both runtime frames retain exactly `sandbox="allow-scripts"` and `referrerpolicy="no-referrer"`.
- F02-B06: invalid, blank and over-limit UTF-8 source is rejected before a viewport is mounted.

Initially supported profile: self-contained HTML/CSS/JS and inline or data-URL images only, subject to the existing sandbox and CSP. External scripts, styles, fonts, images, network calls, workers and nested remote frames are not supported. This fixture is a first compatibility sample, not evidence of compatibility with all arbitrary HTML or third-party artefacts.

No runtime policy, authoring permission or publication gate changes accompany these tests. The remaining M02 gate above still applies; a passing compatibility corpus does not establish universal network or resource isolation. A host CSP that forbids the inline scripts required by this candidate can also prevent rendering; the plugin must not relax host policy.

## Problematic-code regression suite

PR #10 verified the initial HTML profile: all 19 runtime tests per engine passed in workflow 51756693491 (Chromium, Firefox and WebKit). The separate `problematic.spec.js` suite runs against the same shared runtime, with repository-authored synthetic fixtures only. Existing feasibility, isolation, compatibility and authenticated WordPress regression coverage is retained.

| Classification | Contract | What is measured |
| --- | --- | --- |
| Required blocking | F02-B03/B07 | Wrapped fetch, XHR and image attempts report refusal and the localhost observer records no requests. A real request is observed as a positive control. |
| Required blocking | F02-B03/B07 | A top-targeted link cannot navigate the host or contact the local observer. |
| Required error detection | F02-B06/B07 | Syntax errors, missing DOM dependencies and an intentionally thrown `RangeError` produce a local preview notice; execution of a subsequent control and host responsiveness are verified. |
| Required error detection | F02-B05/B06/B07 | An interaction failure is reported locally, an independent instance retains its state, and removing/replacing the failed preview works. |
| Observational diagnostic — **NOT GUARANTEED BLOCKED** | F02-B06/B07 | One finite 8 MiB allocation, with allocated bytes, observed outcome, allocation elapsed time and host observation time recorded. Release the reference and remove the frame. Either allocation outcome is acceptable; the test verifies the observation and cleanup paths, not rejection. |

Each CI browser job publishes a JSON report (`runtime-report-<browser>`) with test results, annotations and the memory observation attachment, including an explicit `guaranteedBlocked: false` flag. The diagnostic carries the `@diagnostic` tag and `not-guaranteed-blocked` annotation. To run only the problematic suite:

```sh
npx playwright test --config=tests/browser/playwright.config.js problematic.spec.js
```

Use `--grep @diagnostic` to select observational tests. The shared HTTP observer is an in-memory ledger; the runtime test configuration runs specs serially to avoid interference between tests.

The simulated allocation failure is deliberately **not** an out-of-memory event. The memory diagnostic uses a modest fixed allocation and does not exhaust the machine, measure actual retained browser memory, prove a resource quota, or establish responsiveness under unbounded work. Host observation time is merely a bounded harness measurement, not a performance service-level objective. Actual browser memory/CPU exhaustion remains a documented residual risk. Never run unbounded stress code in normal CI or against an editor session. Any destructive resource lab would require disposable isolated runners, explicit limits and independent watchdogs.

Error detection is limited to observed uncaught failures in a functioning child document. HTML parser recovery, logically incorrect results, caught exceptions, browser crashes and complete hangs cannot be assumed detectable; WebKit may redact details. No arbitrary source execution, policy relaxation or new host bridge is authorised by this suite.

## WordPress state-change and host-isolation probes

The separate `security.spec.js` runs in the existing WordPress integration workflow (F02-B02/B03/B04/B07). An opt-in disposable-site MU observer records attempted POST arrivals separately from an authorised, nonce-protected synthetic counter mutation. Real host-context POST controls prove that an admin can mutate the counter and an anonymous reader's denied request is still counted. The shared sandbox is then exercised against the same observer in each context: credentialed fetch, XHR, beacon and top-targeted form submission, synthetic host DOM/cookie/local and session storage read/write attempts, and spoofed resize/error messages. The ledger must remain unchanged, the host URL/viewport/sentinels intact and no synthetic diagnostic may appear in the host page. No production routes or execution gates change; the observer is not included in the Playground plugin package. The synthetic nonce is deliberately supplied to test isolation independently of nonce secrecy.

This is scoped to tested HTTP POST and host manipulation attempts in actual WordPress pages. Browser/WordPress controls, three-engine CI and the previous security matrix remain required; transport completeness and availability are not established. Evidence is pending CI.
