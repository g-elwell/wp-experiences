# WP Experiences

Portable, configurable, sandboxed frontend applications for WordPress. Development foundation only; not production-ready.

Start with [feature map](docs/feature-map.md), [architecture](docs/architecture.md) and [agent instructions](AGENTS.md).

## Draft authoring demo (M02, partial)

1. Run `npm ci`, `npm run build` and `npx wp-env start`.
2. Activate WP Experiences if needed: `npx wp-env run cli wp plugin activate wp-experiences`.
3. Sign in to the local WordPress admin and choose **Experiences**.
4. Enter a title and use **Insert calculator example** with an empty source field.
5. Choose **Preview example** and interact with the calculator without saving.
6. Save the draft, reopen it from Recent drafts and preview again. You can also paste or edit self-contained HTML and save it as text.

The preview works only with the exact, repository-owned calculator example. Editing the example closes and disables preview; imported or generated HTML can still be saved as text. Arbitrary source execution and publication remain disabled until their respective requirements are verified. Multi-file editing remains deferred.

The Quality workflow runs draft service and browser checks against the test WordPress environment. The runtime browser harness exercises the same containing-frame module as the editor against controlled fixtures.
