# Delivery plan — general-purpose Experiences

Reprioritised 26 December 2026. Feature contracts remain authoritative; milestones cut across feature areas. This file owns delivery order and milestone acceptance; GitHub issues track implementation. Do not mark contracts complete without evidence.

## Completed milestone — a genuine author-to-reader vertical slice (M02 + M03b)

The curated M03a demo established draft persistence, interactive preview, explicit publication, a Gutenberg picker and public execution using the bundled calculator. M02 and M03b removed the calculator dependency after approval of the runtime boundary. The next work is reader fallback and failure handling in [#18](https://github.com/g-elwell/wp-experiences/issues/18).

Success means an administrator can bring an independently authored, self-contained HTML document (inline CSS/JS), preview the actual unsaved source, save and reopen it, explicitly publish the saved source, choose the released Experience in Gutenberg and experience its actual interaction on the anonymous public page. Subsequent draft edits must not change the published result.

A capability must not be considered complete if it only works with a repository-controlled example. Test fixtures and optional bundled starter examples are permitted; production behavior must not depend on fixture identity, source equality or substitute content. A green diagnostic is not evidence of a guaranteed security property.

### Delivery order

| Priority | Work | Tracking |
| --- | --- | --- |
| P0 | Agree and verify runtime boundary (M02) | [#14](https://github.com/g-elwell/wp-experiences/issues/14) |
| P1 | General-purpose preview of actual editor source (M02) | [#15](https://github.com/g-elwell/wp-experiences/issues/15) |
| P1 | General-purpose publication and rendering of actual release source (M03b) | [#16](https://github.com/g-elwell/wp-experiences/issues/16) |
| P1 | Verify complete independently authored journey | [#17](https://github.com/g-elwell/wp-experiences/issues/17) |
| P2 | Improve runtime failure and fallback handling | [#18](https://github.com/g-elwell/wp-experiences/issues/18) |
| P2 (parallel) | Side-by-side editor design and usability | [PR #13](https://github.com/g-elwell/wp-experiences/pull/13) |

The approved admin preview checks block enabling general preview. The P1 issues follow the approved boundary and are ordered by dependency; publication and rendering may be separate internal increments, but must not expose a publishable release without a functioning renderer. P2 work can proceed where independent. Safety defects or failures of P1 acceptance are blockers regardless of priority. Coordinate with open PRs, inspect latest main and changed paths, and avoid unrelated refactors. Keep each execution gate in place until its checks pass; do not delay independent design work unnecessarily. The editor design should stay source-agnostic and preserve existing permissions, lifecycle and form semantics.

### P0 — Security gate (M02)

The owner approved the containing-frame model and a focused admin preview gate. Verify the real editor path, host and WordPress isolation, and representative request and navigation restrictions across Chromium, Firefox and WebKit. Run Quality and Runtime probes on the same candidate commit before enabling preview. The [runtime decision record](runtime-security.md#approved-v1-admin-preview-gate) lists the checks and accepted limits. Keep public execution gated until #16 verifies release delivery and the anonymous reader boundary.

### P1 — General-purpose preview (M02)

Use one standalone HTML document as canonical source. Accept direct file import/export and paste, with revision-enabled string source. Reuse the real draft service, capability and nonce checks. Preview the actual current editor document within the approved shared runtime without implicit persistence/publication. Source must stay inert in the host UI; unsupported content or execution failure must be handled honestly. Do not add AI, package conversion, external hosting or a build service to this slice. Test actual interaction, changed unsaved source, save/reopen and independent instances in WordPress.

### P1 — General-purpose publication and embedding (M03b)

After M02 approval, extend the existing release and block infrastructure to independently authored artifacts. Explicit publication creates an approved current release snapshot containing the last saved source, separate from candidate revisions. The dynamic block resolves the release identity server-side and the approved runtime executes its actual source via safe serialization/delivery, not code taken from untrusted block attributes or a DOM marker. Reject missing, corrupt or unsupported releases; preserve prior release on failed publication and keep private candidate source inaccessible to readers. The renderer must not depend on the bundled example remaining byte-identical. Release history/pinning, schema and advanced restoration are deferred. No backwards compatibility or migrations required during early development.

### Milestone exit criteria

- [x] Runtime trust boundary agreed by the owner; security tests support the approved guarantees across Chromium, Firefox and WebKit. Residual risks recorded; no misleading guarantees or weakened checks.
- [x] Independently authored test-only HTML, not included in production code, completes import/paste → unsaved interactive preview → edit and preview → save → reopen → download → explicit publication → select in Gutenberg → anonymous frontend interaction.
- [x] A second materially different artifact exercises the supported self-contained profile. Public behaviour is that of the actual approved release; two instances retain independent state. Editing the candidate does not change the published result; explicit republication does.
- [x] Unauthorized management/publication is rejected; private source is inaccessible to readers and arbitrary block attributes cannot supply executable content. Rejected or missing releases fail closed.
- [x] No calculator-specific execution path remains in production. Optional bundled examples are ordinary authoring starters.
- [x] Map tests to F01-B01–B04/B06/B09, relevant F02 contracts, F03-B01, F05-B01 and F06-B01. Use real WordPress integration/browser checks and existing reproducible CI; record partial coverage, unrun checks, browser limitations and actual merge/build evidence. Verify the current Playground bundle and document its limitations.
- [x] Update README, feature status and architecture with demonstrated behaviour only; avoid broad claims about arbitrary HTML compatibility or marking optional capabilities complete.

### Verification of `4f6f885`

The full journey passed locally in WordPress Playground on Chromium, Firefox and WebKit. The test imports a counter, previews an unsaved edit, checks the reopened download byte for byte, publishes the saved source, and verifies two independent anonymous instances. A later draft save leaves the old behavior intact, and explicit republication updates both instances. A separate imported SVG colour picker verifies a different interaction profile across the same engines.

The packaged Playground Blueprint booted and listed its seeded draft. Docker was unavailable, so the expanded journey ran against Playground rather than wp-env. The runtime and release checks from #30 and #31 ran in GitHub CI. The expanded journey passed the [WordPress integration and Playground jobs](https://github.com/g-elwell/wp-experiences/actions/runs/52806131633) and [runtime probes in all three engines](https://github.com/g-elwell/wp-experiences/actions/runs/52806131650) on PR #32, merged at `d01fb00`. [#17](https://github.com/g-elwell/wp-experiences/issues/17) closed on merge.

## M03a — Curated demo (prior increment)

Shipped explicit approval of the exact versioned repository-owned calculator, a separate current release snapshot, generic dynamic block selection and anonymous rendering using the packaged artifact. Candidate edits remain private. The Playground seeds an unpublished starter. This increment did not approve arbitrary source execution or satisfy the full M02 gate; it is a baseline, not the milestone exit criterion.

## M04 — Validate and refine

Exercise independently authored licensed artifacts, measure compatibility, usability and performance. Improve author/reader failure feedback within the approved boundary; preserve accessible fallback and avoid claiming universal error detection. Complete the source-agnostic editor usability work without tying controls to the example. Prioritise configuration, theme integration, reuse and AI authoring based on observed friction.

### First compatibility pass

Tested three [original, test-only examples](../tests/browser/fixtures/m04) on `d877e77` in WordPress Playground. Each was imported, previewed, saved, published and exercised anonymously. Each also ran as a standalone browser control. The fixtures have no third-party dependencies.

| Example | Chromium and Firefox | WebKit |
| --- | --- | --- |
| Distance converter with a native submit handler | Clicking Convert leaves the result unchanged | Converts 5 km to 3.11 mi |
| Palette picker with an inline ES module and Shadow DOM | The button changes the output to Teal | Same |
| Tally with local storage and an in-memory fallback | The counter increments and reports Session only | Same |

Preview and public behavior matched within each engine. The standalone converter worked in all three engines and the standalone tally retained its count on reload. Treat submit-driven interaction as a portability gap and browser storage as unavailable to the embedded artifact. These observations describe interaction compatibility within the existing sandbox. The pass did not measure performance or cover third-party artifacts.

Deferred: schema extraction, promoted variations, advanced restoration, release history/pinning, usage indexing, ZIP/remote import adapters, multi-file execution, specialised Web Component tooling, external hosting, sharing and AI integration. HTML-first remains the baseline; Web Components optional. No new feature areas or build service.

Follow AGENTS.md, engineering conventions and existing contracts. Use focused PRs and concise pinned status summaries; verify CI and actual merge status. No auto-merge without explicit policy.
