# Architecture

One WordPress plugin. Non-public revisioned experience CPT; revision-enabled source, schema and settings meta; provenance separate from source. Generic dynamic block with experienceId and experienceAttributes object. Published release shared by instances; candidate preview and restoration; pinning deferred. Custom editor, not Gutenberg. Optional variations for promoted experiences.

M03a stores the current approved release separately from candidate source in non-revisioned `_wpex_release` metadata (durable identity, title, versioned artifact identifier and canonical source snapshot). It is updated only by an explicit permission- and nonce-checked publication action. The versioned packaged calculator must remain byte-stable; the renderer accepts only a recognised snapshot and mounts the packaged artifact, never draft or DOM-supplied source. Release history and pinning are not implemented in this curated increment.

Canonical source is one standalone, browser-ready index.html document with embedded CSS and JavaScript. Store source directly as a string in revision-enabled metadata and as a string within the separate release snapshot. Import and export the document directly. No migration or legacy format support is required during this early development phase. Prefer complete HTML documents. Separate files and build pipelines are not part of the canonical format. No experience build service initially. Framework-agnostic runtime, WordPress first and only supported host. Investigate opaque-origin sandboxed srcdoc, restrictive CSP, validated per-instance messaging, sizing and errors. No privileged APIs or network by default; validate navigation and exfiltration risks before production. Theme bridge provides live resolved tokens and element styles, not forced styling. Attributes are public interface; generated code consumes props. Server abilities for persisted operations; client abilities for unsaved editing and preview. Import adapters normalise source and retain licence/provenance. Raw imports need no AI conversion. AI adaptation is optional. No generated PHP/backend.

## Runtime security boundary

The [V1 security boundary and evidence matrix](runtime-security.md) defines the proposed execution requirements, tested paths and open gaps. The general-purpose execution gate remains closed pending explicit owner acceptance and required test evidence.

## Interoperability boundary

HTML-first remains the baseline: ordinary browser-ready artifacts do not require Custom Element conversion or configuration metadata. Web Components are an optional authoring convention, not a security boundary or a second runtime. Where configuration is needed, investigate existing metadata conventions before introducing new ones. See [Web Components research](../research/web-components.md) for rationale, candidate approaches and validation experiments; its recommendations are not additional feature requirements.
