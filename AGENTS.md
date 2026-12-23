# Agent instructions

Build a native WordPress plugin for portable, sandboxed frontend experiences. Start every task with `docs/feature-map.md`, then read only the relevant feature contract and engineering conventions. Consult architecture and decision records when changing boundaries; consult `research/` only when relevant. Research is not a requirement.

Use WordPress APIs, WPCS, PHPStan, WordPress ESLint and Stylelint. Keep UI, abilities and shared services separate. Never weaken checks or sandbox restrictions to pass tests. Treat imported/generated code as untrusted; never execute it as PHP or in the host DOM. Preserve licence notices and provenance. Keep changes focused, map tests to behavioural contract IDs, update feature status only with evidence, and report failed or unrun checks. Use PRs with concise pinned status summaries linking to evidence. Do not auto-merge without explicit repository policy.

First milestone: storage, isolated runtime, raw import, minimal editor, generic block, compatibility tests. No external hosting or build service for experiences unless evidence justifies it.
