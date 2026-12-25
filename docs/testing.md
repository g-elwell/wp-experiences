# Testing

Use PHPUnit for PHP units and WP integration, Jest for JS units, Playwright for browser journeys. Map test names or tags to stable feature behavioural IDs. Keep hostile runtime fixtures separate from licensed compatibility fixtures. Do not bypass checks. Initial quality workflow is provisional until dependency resolution and linting have been verified; generate and commit lockfiles, then use npm ci and locked Composer installs. Add executable tests and CI jobs alongside each feature. No feature is complete merely because lint passes.

## Runtime regression classifications

Keep functional compatibility, required blocking, required error detection and observational diagnostics distinguishable in test names/reports. Required blocking must assert the attempted side effect did not occur, with observer positive controls where applicable. Error detection must check a user-visible local notice and recovery where feasible. Observational resource diagnostics must be explicitly tagged and label guarantees that do not exist (for example `guaranteedBlocked: false`); a passing diagnostic means the observation ran, not that the behaviour was blocked. Run bounded fixtures only in normal CI. See [runtime coverage and residual risks](../tests/browser/README.md#problematic-code-regression-suite).
