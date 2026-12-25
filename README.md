<h1 align="center">WordPress Experiences</h1>

<p align="center"><strong>Bring bespoke interactive content to WordPress.</strong></p>
<p align="center">Create calculators, quizzes, interactive graphics and other custom web experiences without building a new WordPress block for each idea.</p>

<p align="center">
  <a href="#try-in-wordpress-playground"><img alt="Try in WordPress Playground" src="https://img.shields.io/badge/Try%20in-WordPress%20Playground-3858E9?logo=wordpress&logoColor=white&style=for-the-badge" /></a>
</p>

<p align="center">
  <a href="#what-is-an-experience">What is an Experience?</a> · <a href="#current-development-preview">Development preview</a> · <a href="#development">Development</a>
</p>

[![Quality](https://github.com/g-elwell/wp-experiences/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/g-elwell/wp-experiences/actions/workflows/quality.yml)

> **Early development preview.** Draft authoring, interactive preview, explicit publication and Gutenberg embedding of the bundled calculator are available. General-purpose execution remains disabled. Do not install on production sites.

## What is an Experience?

An Experience is a small, self-contained web application designed to live alongside editorial content. Think:

- **Calculators and comparison tools** that help readers make decisions.
- **Quizzes and interactive explainers** that let readers explore a subject.
- **Data visualisations and interactive storytelling** tailored to a particular article.

Today these often require a developer to create, deploy and maintain a bespoke integration. WordPress Experiences aims to make that workflow accessible to editors: bring an existing HTML experience, or create one with the tools of your choice, manage it in WordPress, then insert it into content when ready.

The project is WordPress-first as a product and web-first as an architecture. Experiences are built on HTML, CSS and JavaScript, not a proprietary application format. Reuse, configuration and sharing are progressive capabilities, not requirements for every Experience. AI-assisted authoring is welcome, but no AI service is required.

## Current development preview

The first slice is intentionally small:

- Create a draft by importing or pasting a single standalone HTML document with embedded CSS and JavaScript in **Experiences**. Download the current editor source as index.html. Existing fragments are accepted; separate CSS/JS files are not a supported new source format.
- Save, reopen and edit source in a private WordPress library.
- Preserve imported or edited source as text without executing it in the WordPress admin.
- Insert the bundled discount calculator into an empty source field, preview it interactively before saving, then save, reopen and preview again. Switch between standard and tall preview sizes without resetting the calculator. Editing the example closes and disables preview.

- Publish the saved bundled example explicitly, then insert it into a post with the **Experience** block. The published release is independent of subsequent draft edits.

General-purpose preview and publication remain gated. Authoring and public execution are deliberately separate: arbitrary code execution will not be enabled until the [runtime security gate](docs/demo-milestone.md#security-gate) has been met.

## Try in WordPress Playground

A disposable Playground site can run WordPress Experiences without Docker or a WordPress installation. GitHub Actions packages the plugin and a self-contained Blueprint after the quality checks pass.

**One-click demo:** [Launch WordPress Experiences in WordPress Playground](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fwp-playground-demos%2Fexperiences%2Fplayground.zip).

The private source repository builds and smoke-tests the self-contained Blueprint. A validated `playground.zip` is published to the `experiences` branch of the shared public [Playground artefact store](https://github.com/g-elwell/wp-playground-demos/tree/experiences), leaving its default branch generic. The URL works once the public artefact has been published.

**Initial deployment setup (one-time):**

1. Generate a dedicated Ed25519 SSH key pair for this destination. Do not reuse a personal SSH key.
2. On `g-elwell/wp-playground-demos`, add the **public** key under **Settings → Deploy keys**, enabling **Allow write access**.
3. On this **private** repository, add the **private** key as the Actions secret `PLAYGROUND_DEMOS_DEPLOY_KEY` under **Settings → Secrets and variables → Actions**.
4. Re-run the **Quality** workflow on `main` via **Actions → Quality → Run workflow**. When its tests pass, it publishes the validated bundle to the public `experiences` branch.

The public branch contains the built Blueprint and a source-commit identifier, but no private-repository code history or contributor instructions. **The plugin runtime source inside the downloadable bundle is public**; the rest of the private repository is not copied. There is no reliable way to keep the demo itself undiscoverable once it is publicly downloadable.

If the secret is not configured, existing internal `playground-build` publication still works and public publication is skipped with a workflow notice. To test locally, download `playground.zip` from the private [internal build branch](https://github.com/g-elwell/wp-experiences/tree/playground-build) and run:

```sh
npx @wp-playground/cli@3.1.72 server --blueprint=./playground.zip
```

The bundled demo seeds a **Discount calculator** draft. Open **Experiences**, preview and publish the saved example, then add an **Experience** block to a post and select it to see the published frontend interaction. Arbitrary authored source remains non-executable.

## Development

Use Node.js 24, npm, PHP 8.3, Composer and Docker for the development/test environment used by CI.

```sh
npm ci
npm run build
npx wp-env start
npx wp-env run cli wp plugin activate wp-experiences
```

Visit the local WordPress admin and open **Experiences**. Run `composer install`, `composer lint`, `composer analyse`, `npm run lint:js` and `npm run lint:css` for static checks. See [testing](docs/testing.md) for integration and browser coverage.

To build your own Playground package without a GitHub Actions run:

```sh
npm ci
npm run build
python3 playground/build-bundle.py
npx @wp-playground/cli@3.1.72 server --blueprint=./dist/playground.zip
```

[Delivery plan](docs/demo-milestone.md) · [Feature map](docs/feature-map.md) · [Architecture](docs/architecture.md) · [Agent instructions](AGENTS.md)

