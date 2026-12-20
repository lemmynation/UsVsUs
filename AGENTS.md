<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Mandatory security workflow for all developers and agents

These rules apply to Codex, GPT Astra, Claude, Antigravity and future agents.

1. Before work, read this file, [the index](docs/security/README.md), [baseline](docs/security/SECURITY-BASELINE.md), [register](docs/security/VULNERABILITY-REGISTER.md), relevant [decisions](docs/security/SECURITY-DECISIONS.md) and [regression tests](docs/security/SECURITY-TEST-REGISTRY.md). Check existing implementation and Git history for completed work. Compare the diff to the verified release and identify affected controls and trust boundaries.
2. During work, preserve controls and secure defaults. Document new decisions. Reassess affected fixes and add regression coverage for security-sensitive changes. Protect private evidence and credentials. Use isolated synthetic data. Follow the protected PR and deployment process. Obtain separate approval before any production database change.
3. Before completion, review the diff and security impact, run relevant functional and security tests, check for recurrence, update affected docs and the register, and record the change with commit and PR references in the [changelog](docs/security/SECURITY-CHANGELOG.md). Verify [release gates](docs/security/SECURITY-RELEASE-CHECKLIST.md). Undocumented security changes or blocking regressions leave the task incomplete.

Reuse evidence for unchanged components. Never infer safety for changed code from a past audit, repeat completed work without cause, discard verified architecture for convenience or skip checks to save tokens. Follow the [reassessment triggers](docs/security/SECURITY-MAINTENANCE.md). Future payment work must begin with the [payment handover](docs/security/PAYMONGO-SECURITY-REQUIREMENTS.md). Keep gateway and premium sales disabled.
