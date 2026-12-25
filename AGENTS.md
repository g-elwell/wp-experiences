# Agent instructions

Build a native WordPress plugin for portable sandboxed frontend experiences. Start with docs/feature-map.md and read relevant feature contracts and docs/conventions.md. Consult docs/architecture.md for boundaries and research/ only when relevant. Research is not a requirement.

Use WordPress APIs and strict quality gates. Keep UI, abilities and services separate. Never weaken tests or security restrictions. Treat generated/imported code as untrusted; never execute as PHP or in host DOM. Preserve licences and provenance. Map tests to contract IDs, update status only with evidence, report unrun checks. Use focused PRs and concise pinned status summaries. No auto-merge without explicit policy.

During early development, prefer the simplest current data model; backwards compatibility and migrations are not required unless explicitly requested.

First milestone: import HTML, save, preview and insert into a post (F01, F02, F03, F05, F06). No external hosting or experience build service unless evidence justifies it.
