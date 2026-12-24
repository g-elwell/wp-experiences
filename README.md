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

- Create a draft from self-contained HTML with inline CSS and JavaScript in **Experiences**.
- Save, reopen and edit source in a private WordPress library.
- Preserve imported or edited source as text without executing it in the WordPress admin.
- Insert the bundled discount calculator into an empty source field, preview it interactively before saving, then save, reopen and preview again. Switch between standard and tall preview sizes without resetting the calculator. Editing the example closes and disables preview.

- Publish the saved bundled example explicitly, then insert it into a post with the **Experience** block. The published release is independent of subsequent draft edits.

General-purpose preview and publication remain gated. Authoring and public execution are deliberately separate: arbitrary code execution will not be enabled until the [runtime security gate](docs/demo-milestone.md#security-gate) has been met.

## Try in WordPress Playground

A disposable Playground site can run WordPress Experiences without Docker or a WordPress installation. GitHub Actions packages the plugin and a self-contained Blueprint after the quality checks pass.

**While this repository is private:**

1. Download **wp-experiences.zip** and **playground.zip** from the [latest published build](https://github.com/g-elwell/wp-experiences/tree/playground-build) (available after the first successful main build).
2. Open [WordPress Playground](https://playground.wordpress.net/). In WordPress admin, go to **Plugins → Add New Plugin → Upload Plugin**, upload `wp-experiences.zip` and activate it.
3. Open **Experiences** in the sidebar. Enter a title, select **Insert calculator example**, then **Preview example**. Save the draft and choose **Publish saved example**. Create a post, insert an **Experience** block, select the published calculator, publish the post and view it on the frontend. You can also paste and save your own HTML as inert source.

For the complete preconfigured demo (including an example draft), run the downloaded Blueprint locally with Node.js:

```sh
npx @wp-playground/cli@3.1.72 server --blueprint=./playground.zip
```

Open the URL printed by the CLI and navigate to **Experiences**. Open the seeded **Discount calculator** draft, preview it, publish the saved example and select it from the Experience block in a post. See the [Playground Blueprint guide](https://developer.wordpress.org/playground/blueprints/bundles/) for details.

When the repository is public, the same bundle supports [one-click launch in WordPress Playground](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fwp-experiences%2Fplayground-build%2Fplayground.zip). No credentials or public hosting are needed for the private download workflow.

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

