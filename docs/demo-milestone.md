# Delivery plan — general-purpose Experiences

Reprioritised 26 December 2026. Feature contracts remain authoritative; milestones cut across feature areas. This file owns delivery order and milestone acceptance; GitHub issues track implementation. Do not mark contracts complete without evidence.

## Current milestone — a genuine author-to-reader vertical slice (M02 + M03b)

The curated M03a demo proved draft persistence, interactive preview of the bundled calculator, explicit publication, a Gutenberg picker and public execution. These are real but intentionally constrained: preview and publication require the exact bundled example and the public runtime mounts packaged source. PR #11 added classified problematic-code tests, not approval of general execution. The next product milestone removes those example-only dependencies **after** the security boundary is agreed.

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

P0 blocks enabling general preview and publication. P1 issues follow the approved boundary and are ordered by dependency; publication and rendering may be separate internal increments, but must not expose a publishable release without a functioning renderer. P2 work can proceed where independent. Safety defects or failures of P1 acceptance are blockers regardless of priority. Coordinate with open PRs, inspect latest main and changed paths, and avoid unrelated refactors. Keep existing gates while the security decision is outstanding; do not delay independent design work unnecessarily. The editor design should stay source-agnostic and preserve existing permissions, lifecycle and form semantics.

### P0 — Security gate (M02)

Treat all source as untrusted. Source validation is not runtime isolation. Test actual attempted side effects: parent DOM and credentials, authenticated WP operations, network and resource loading (including same-origin), self-navigation and exfiltration, top navigation, forms, popups, downloads, storage, workers, unsafe serialization, message spoofing and cross-instance isolation. Validate message source/lifecycle/schema/size/rate; null origin is not authentication. No privileged API proxy or host secrets. Test Chromium, Firefox and WebKit; document browser coverage and residual risks, including CPU/memory exhaustion. Default deny network. If the boundary cannot meet requirements, stop arbitrary execution and report reproducible evidence; investigate alternatives, seeking approval before requiring separate-origin hosting. Do not weaken policy to make fixtures pass.

Review the evidence from PR #11 and [the runtime test matrix](../tests/browser/README.md), including open network/transport coverage and the resource-exhaustion residual risk. Map required guarantees to evidence with positive controls where applicable, distinguish required blocking from required locally observable diagnostics and non-guaranteed observations, and record browser-specific limits. No hard independent CPU/memory quota is available from the current sandbox; do not claim one or run unbounded stress in ordinary CI. Document the supported profile and remaining risks in the existing docs, and obtain explicit owner approval of any residual risks or changes to trust/isolation requirements before widening execution. If the boundary is not accepted, stop and report blockers and alternatives. This plan does not itself authorise removal of the gates.

### P1 — General-purpose preview (M02)

Use one standalone HTML document as canonical source. Accept direct file import/export and paste, with revision-enabled string source. Reuse the real draft service, capability and nonce checks. Preview the actual current editor document within the approved shared runtime without implicit persistence/publication. Source must stay inert in the host UI; unsupported content or execution failure must be handled honestly. Do not add AI, package conversion, external hosting or a build service to this slice. Test actual interaction, changed unsaved source, save/reopen and independent instances in WordPress.

### P1 — General-purpose publication and embedding (M03b)

After M02 approval, extend the existing release and block infrastructure to independently authored artifacts. Explicit publication creates an approved current release snapshot containing the last saved source, separate from candidate revisions. The dynamic block resolves the release identity server-side and the approved runtime executes its actual source via safe serialization/delivery, not code taken from untrusted block attributes or a DOM marker. Reject missing, corrupt or unsupported releases; preserve prior release on failed publication and keep private candidate source inaccessible to readers. The renderer must not depend on the bundled example remaining byte-identical. Release history/pinning, schema and advanced restoration are deferred. No backwards compatibility or migrations required during early development.

### Milestone exit criteria

- [ ] Runtime trust boundary agreed by the owner; security tests support the approved guarantees across Chromium, Firefox and WebKit. Residual risks recorded; no misleading guarantees or weakened checks.
- [ ] Independently authored test-only HTML, not included in production code, completes import/paste → unsaved interactive preview → edit and preview → save → reopen → download → explicit publication → select in Gutenberg → anonymous frontend interaction.
- [ ] A second materially different artifact exercises the supported self-contained profile. Public behaviour is that of the actual approved release; two instances retain independent state. Editing the candidate does not change the published result; explicit republication does.
- [ ] Unauthorized management/publication is rejected; private source is inaccessible to readers and arbitrary block attributes cannot supply executable content. Rejected or missing releases fail closed.
- [ ] No calculator-specific execution path remains in production. Optional bundled examples are ordinary authoring starters.
- [ ] Map tests to F01-B01–B04/B06/B09, relevant F02 contracts, F03-B01, F05-B01 and F06-B01. Use real WordPress integration/browser checks and existing reproducible CI; record partial coverage, unrun checks, browser limitations and actual merge/build evidence. Verify the current Playground bundle and document its limitations.
- [ ] Update README, feature status and architecture with demonstrated behaviour only; avoid broad claims about arbitrary HTML compatibility or marking optional capabilities complete.

## M03a — Curated demo (prior increment)

Shipped explicit approval of the exact versioned repository-owned calculator, a separate current release snapshot, generic dynamic block selection and anonymous rendering using the packaged artifact. Candidate edits remain private. The Playground seeds an unpublished starter. This increment did not approve arbitrary source execution or satisfy the full M02 gate; it is a baseline, not the milestone exit criterion.

## M04 — Validate and refine

Exercise independently authored licensed artifacts, measure compatibility, usability and performance. Improve author/reader failure feedback within the approved boundary; preserve accessible fallback and avoid claiming universal error detection. Complete the source-agnostic editor usability work without tying controls to the example. Prioritise configuration, theme integration, reuse and AI authoring based on observed friction.

Deferred: schema extraction, promoted variations, advanced restoration, release history/pinning, usage indexing, ZIP/remote import adapters, multi-file execution, specialised Web Component tooling, external hosting, sharing and AI integration. HTML-first remains the baseline; Web Components optional. No new feature areas or build service.

Follow AGENTS.md, engineering conventions and existing contracts. Use focused PRs and concise pinned status summaries; verify CI and actual merge status. No auto-merge without explicit policy.
