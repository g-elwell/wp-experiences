# Web Components and portable Experiences

Research evaluation, 23 December 2026. Recommendations and experiments, not new feature requirements or approved architecture changes.

## Outcome

The primary problem is creating and publishing bespoke interactive editorial content without conventional development. Reuse, configuration, sharing and portability are progressive capabilities. WordPress-first product, web-first architecture: an artifact should work independently of WordPress. AI is optional authoring assistance, not a runtime dependency.

Retain HTML-first, framework-agnostic architecture. Web Components are a useful optional convention for reusable interfaces, not a mandatory artifact format. Do not convert working imports merely to satisfy a format. One sandboxed document runtime can execute ordinary HTML, Custom Elements and browser-ready framework bundles. No build service, separate component engine, proprietary widget language or public registry initially.

## Standards and gaps

- Autonomous Custom Elements: lifecycle, attributes, properties, events, independent instances. Attributes are strings; boolean conventions and reactive conversion are author responsibilities. Properties can accept structured data.
- Shadow DOM: optional CSS/DOM encapsulation, NOT security isolation. Light DOM is valid. Templates and Declarative Shadow DOM support markup and pre-rendering; slots support composition. CSS custom properties and parts provide styling hooks.
- Custom Elements Manifest (CEM): ecosystem metadata, not a browser standard or editorial schema. Can describe attributes, members, events, slots, CSS properties and parts. Type expressions are textual and not necessarily runtime validators. Public members may represent visitor state or internal integration rather than editorial configuration. Never automatically expose all members.
- JSON Schema: existing validation and annotations (title, description, default, enum, bounds, arrays, objects). Defaults are annotations, not automatic population. Prefer a supported subset and explicit default precedence; host-specific widget presentation stays separate.
- ES modules and npm are established loading/distribution conventions, not mandatory authoring dependencies. Scoped custom element registries appear in the living standard; verify browser support before relying on them. Separate iframe documents naturally isolate conflicting tag names and versions.
- No universal entry-point discovery, editorial field selection, host configuration transport, capability declaration or safe execution certification exists for arbitrary components. Static analysis can suggest compatibility; isolated runtime tests can demonstrate behavior, not prove safety.

## Progressive compatibility

Basic: browser-ready HTML entry point, available resources, independent rendering, responsive layout and compliance with host policy. Single HTML file is sufficient. Decision update: single-document HTML is now canonical; the earlier multi-file proposal is retained below only as research for possible future adapters. No mandatory manifest, schema, Custom Element or AI conversion.

Configurable: optional JSON-compatible editorial values, explicit approved schema and documented mapping to attributes/properties or an HTML initialization adapter. Distinguish editorial configuration (persisted per block), visitor state (transient) and host context (theme/permissions/width). Prefer explicit schema, then CEM as discovery input, then static analysis/AI suggestions with author approval. No metadata means publish unchanged. JSON Schema cannot itself define how values are delivered; test safely serialized JSON initialization versus messaging before specifying a contract. Do not interpolate untrusted values into executable source or markup.

Reusable component: autonomous Custom Element with meaningful defaults, independent instance state, documented public interface, reactive updates where supported, optional CEM, slots and CSS hooks. Not a formal certification tier. For example a discount calculator may simply be HTML with two inputs and output; reusable version exposes price and discount attributes. A product comparison may expose products array, currency enum and annualDiscount number as properties, heading/disclaimer slots and accent CSS variable. JSON Schema can validate these values and generate inspector controls; host maps only approved fields. For media, persist portable URLs/assets rather than WP attachment IDs.

Multi-file packages: conventional index.html plus browser-ready resources, optional custom-elements.json, config.schema.json and licence notices. These filenames are candidate conventions, not mandated standards. Preserve provenance and dependency notices. Do not invent a ZIP manifest before investigating existing formats.

## Artifact interoperability

Claude Artifacts, ChatGPT interactive outputs, Gemini Canvas, CodePen and Simon Willison HTML tools are candidates for import. Standalone HTML is the lowest-friction path; framework source may need external compilation; host-bound AI calls, storage, tools and bindings are not automatically portable. Verify actual export types and licences with fixtures; do not assume platform internals or universal interchange.

MCP Apps is a relevant precedent for sandboxed HTML, declared resource policies and JSON-RPC host communication. Study its lifecycle/security conventions; do not require MCP or expose privileged tools to ordinary Experiences. PortableWeb (.pweb) is an emerging ZIP/manifest interchange proposal; investigate before inventing a package format, but verify maturity and do not depend on it. Telex/native WordPress blocks are adjacent, more CMS-coupled approaches. Lit, Stencil, Web Awesome, Storybook and JSON Forms are useful references, not required dependencies.

## Security and design

All imported/generated code is untrusted, including Custom Elements. Never execute in authenticated host DOM or as PHP. Candidate iframe sandbox allow-scripts without allow-same-origin, restrictive CSP, no network/privileged APIs/storage by default. Opaque origin alone does not prevent requests or exfiltration; test self-navigation, credentialed requests, inherited CSP, asset/module loading, forms, popups, workers, storage, message spoofing and resource exhaustion. Separate origin may be necessary. No reliable universal iframe CPU quota. Validate source window, lifecycle, message schema, size/rate and instance identity; null origin is not sufficient authentication. Consider MessageChannel. Limit messages to configuration, theme, readiness, bounded sizing and errors. Never proxy arbitrary authenticated REST or host functions. Treat security failures as release blockers. Native trusted mode is deferred; if revisited it requires developer-level review of immutable source/dependencies and approval invalidation on changes.

CSS inheritance and parts do not cross iframes. Resolve WordPress theme.json/global styles and actual context, pass minimal typography/colour and optional component-defined CSS variable mappings. Do not reconstruct the full theme or invent universal semantic tokens prematurely. Use fluid layouts and bounded ResizeObserver sizing; test keyboard, focus, accessible frame titles, reduced motion and mobile widths. Keep essential editorial explanation/data in the parent document for accessibility and SEO.

## WordPress implications

Keep existing seven feature areas and first vertical slice. F01: distinguish stable Experience, editable revision, approved release and instance config; immutable releases recommended, pinning still deferred. Shared latest-release policy can change historical articles; test schema compatibility and explicit update/rollback before production. F02: one sandbox runtime. F03: generic dynamic block with experienceId and experienceAttributes; optional variations; schema-driven inspector only when useful. F04: minimal theme bridge. F05: raw imports first, investigate interchange adapters. F06: manual/AI authoring without mandatory conversion. F07: teach agents web conventions, not a proprietary SDK. Separate source creation, release approval and insertion/configuration permissions. Cache immutable artifacts, lazy load where appropriate and measure per-frame overhead. No new feature areas required.

## Experiments before committing further

1. Import ten independently authored licensed artifacts (calculators, quizzes, charts, games, storytelling, utilities); record unmodified success, dependencies and adaptation costs.
2. Compare equivalent HTML and Custom Element calculator, quiz and comparison tool with identical behavioral tests; measure authoring/revision effort and reuse benefits.
3. Compare CEM-derived controls against JSON Schema; measure false fields, validation gaps, labels and structured inputs.
4. Test hostile fixtures across Chromium, Firefox and WebKit/mobile; compare srcdoc, dedicated endpoint and separate origin. Security is a release gate.
5. Compare basic styles and CSS variable mapping across different WP themes; measure visual fit and author effort.
6. Round-trip HTML and multi-file packages (and sample .pweb if viable); verify independent rendering, multiple instances/versions, configuration, rollback and published stability.

## References and limitations

- https://html.spec.whatwg.org/multipage/custom-elements.html
- https://dom.spec.whatwg.org/
- https://www.w3.org/TR/css-variables-1/
- https://www.w3.org/TR/css-shadow-parts-1/
- https://github.com/webcomponents/custom-elements-manifest
- https://json-schema.org/
- https://github.com/modelcontextprotocol/ext-apps
- https://www.w3.org/community/portableweb/
- https://datatracker.ietf.org/doc/draft-selvaraj-portableweb-format/
- https://github.com/simonw/tools
- https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/
- https://developer.wordpress.org/themes/global-settings-and-styles/introduction-to-theme-json/
- https://www.w3.org/TR/CSP3/

Comparisons are qualitative, not benchmarks. No browser fixtures or production security policy validated. Exact AI platform export behavior, scoped registry support, PortableWeb maturity and lesser-known artifact projects need fresh verification. Recommendations are not authorization to expand scope or change existing contracts.
