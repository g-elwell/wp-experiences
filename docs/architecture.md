# Architecture

One WordPress plugin. Non-public revisioned experience CPT; revision-enabled source, schema and settings meta; provenance separate from source. Generic dynamic block with experienceId and experienceAttributes object. Published release shared by instances; candidate preview and restoration; pinning deferred. Custom editor, not Gutenberg. Optional variations for promoted experiences.

Browser-ready index.html, style.css, script.js (inline single HTML accepted); filename-to-content map extensible later. No experience build service initially. Framework-agnostic runtime, WordPress first and only supported host. Investigate opaque-origin sandboxed srcdoc, restrictive CSP, validated per-instance messaging, sizing and errors. No privileged APIs or network by default; validate navigation and exfiltration risks before production. Theme bridge provides live resolved tokens and element styles, not forced styling. Attributes are public interface; generated code consumes props. Server abilities for persisted operations; client abilities for unsaved editing and preview. Import adapters normalise source and retain licence/provenance. Raw imports need no AI conversion. AI adaptation is optional. No generated PHP/backend.

## Interoperability boundary

HTML-first remains the baseline: ordinary browser-ready artifacts do not require Custom Element conversion or configuration metadata. Web Components are an optional authoring convention, not a security boundary or a second runtime. Where configuration is needed, investigate existing metadata conventions before introducing new ones. See [Web Components research](../research/web-components.md) for rationale, candidate approaches and validation experiments; its recommendations are not additional feature requirements.
