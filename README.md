# WP Experiences

Portable, configurable, sandboxed frontend applications for WordPress. Development foundation only; not production-ready.

Start with [feature map](docs/feature-map.md), [architecture](docs/architecture.md) and [agent instructions](AGENTS.md).

## Draft authoring demo (M02, partial)

1. Run `npm ci` and `npx wp-env start`.
2. Activate WP Experiences if needed: `npx wp-env run cli wp plugin activate wp-experiences`.
3. Sign in to the local WordPress admin and choose **Experiences**.
4. Enter a title and paste self-contained HTML (inline CSS and JS are accepted).
5. Save the draft, reopen it from Recent drafts and edit its source.

The editor stores source as text only. It deliberately does not run arbitrary source or publish experiences. Multi-file editing and the interactive preview remain blocked pending their respective implementation and runtime security validation.

The Quality workflow runs draft service and browser checks against the test WordPress environment. The runtime harness is a separate test-only experiment.
