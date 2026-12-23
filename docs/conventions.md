# Engineering conventions

Use WPCS PHPCS, PHPCompatibilityWP, PHPStan with WordPress extension (target level 8, validate), WordPress ESLint/Stylelint, wp-scripts, wp-env, PHPUnit, Jest and Playwright. Commit lockfiles. Use capabilities, REST permission callbacks, nonces, escaping, validation, i18n and native block registration. No blanket ignores or baselines hiding new errors. CI must run checks before merge. Keep behavioural tests traceable to feature IDs. Tool versions and minimum WP/PHP versions require validation before release.
