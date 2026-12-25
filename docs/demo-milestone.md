# Demo-first delivery plan

Agreed 24 December 2026. Feature contracts remain authoritative; milestones cut across feature areas. Do not mark contracts complete without evidence. The demo sequence was revised on 24 December: deliver M03a for the bundled example while the general-purpose M02 gate remains open.

## M02 — Create and preview an Experience

Deliver the smallest usable WordPress authoring journey: an administrator opens Experiences, pastes self-contained HTML (inline CSS and JS), previews it safely, saves a draft, reopens and edits it. No AI dependency. Use one self-contained HTML document as the canonical source. Accept direct file import/export as well as paste, with revision-enabled string source and separate release snapshots. No legacy formats or migration are required in this phase.

Implement in focused, reviewable increments:

1. Runtime harness and browser tests (F02): use repository-controlled calculator, quiz and Custom Element fixtures. Investigate opaque-origin sandboxed iframe with scripts but without same-origin, restrictive CSP and minimal validated messaging. Test in authenticated WordPress and public contexts. Do not expose arbitrary source execution until the security gate is satisfied.
2. Minimal authoring and persistence (F01/F05/F06): native administrator screen, plain source textarea, title, explicit preview and draft save/reopen. Reuse storage service, enforce capabilities and nonces, preserve exact source, escape source in host UI. Preview unsaved changes without publishing. Keep arbitrary preview disabled until increment 1 passes its gate.
3. Integrate and demonstrate: create, preview, save, reopen, edit and preview again using real self-contained artifacts. Add end-to-end tests and record limitations. No public execution endpoint or block publication yet.

### Security gate

Treat all source as untrusted. Source validation is not runtime isolation. Test actual attempted side effects: parent DOM and credentials, authenticated WP operations, network and resource loading (including same-origin), self-navigation and exfiltration, top navigation, forms, popups, downloads, storage, workers, unsafe serialization, message spoofing and cross-instance isolation. Validate message source/lifecycle/schema/size/rate; null origin is not authentication. No privileged API proxy or host secrets. Test Chromium, Firefox and WebKit; document browser coverage and residual risks, including CPU/memory exhaustion. Default deny network. If the boundary cannot meet requirements, stop arbitrary execution and report reproducible evidence; investigate alternatives, seeking approval before requiring separate-origin hosting. Do not weaken policy to make fixtures pass.

### Acceptance

- Functional fixtures execute and maintain independent state; bounded responsive sizing and error handling.
- Administrator can complete the authoring journey; unauthorized users cannot manage source.
- Unsaved preview does not change stored source; draft edits do not publish anything.
- Security gate passes before arbitrary preview is enabled.
- Tests map to F01-B01–B03, relevant F02 contracts, F05-B01 and F06-B01; record partial coverage explicitly.
- Commit dependency lockfiles and use reproducible CI installs; preserve existing quality checks. Report unrun checks.
- Update feature status and architectural rationale with evidence. Keep mandatory agent context small.

## M03a — Curated publication and embedding demo

Before general-purpose execution, explicitly approve a stable release snapshot for the exact versioned repository-owned calculator only. Select the published identity using a generic dynamic Gutenberg block and render the bundled artifact publicly using the existing contained runtime. Candidate edits remain private and cannot mutate the release. Test publication permissions, the editor picker, draft isolation, anonymous public rendering and independent instances. Do not rely on prunable revisions for durable release identity. Seed the same unpublished example in Playground for a complete create/preview/publish/embed product demonstration.

This increment does **not** approve arbitrary source execution or satisfy the full M02 gate. A marker or block attribute must not be capable of supplying executable source.

## M03b — General publication and embedding

After the M02 security gate, extend the same release and block infrastructure to independently authored self-contained artifacts. Preserve publication permission, immutable snapshots and candidate isolation; validate runtime and compatibility before enabling them for public rendering.

## M04 — Validate and refine

Exercise independently authored licensed artifacts, measure compatibility, usability and performance. Prioritise configuration, theme integration, reuse and AI authoring based on observed friction.

Deferred: schema extraction, advanced restoration, usage indexing, ZIP/remote import adapters, multi-file execution, specialised Web Component tooling, external hosting, sharing and AI integration. HTML-first remains the baseline; Web Components optional. No new feature areas or build service.

Follow AGENTS.md, engineering conventions and existing contracts. Use focused PRs and pinned status summaries; verify CI and actual merge status. No auto-merge without explicit policy.
