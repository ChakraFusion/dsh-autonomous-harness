---
name: verification-loop
description: Run build, typecheck, lint, tests and a security scan in order; report results per phase.
license: MIT
metadata:
  origin: affaan-m/everything-claude-code (reduced to a pointer for DSH)
---

# Verification Loop

In DSH the verification loop is the project's **full-check script** (`HARNESS\docs\testability.md`, see AGENTS.md): it
builds, runs every test, the unused-code and stub checks, every CLI command end to end and every GUI screen, and
exits non-zero on any failure. Its pass bar is AGENTS.md, "Full check after every task, full review at every
milestone" (exit 0 AND the `EXPECT:` text); there is no separate coverage or phase bar.

- Before a completion claim: load `verification-before-completion`.
- A phase the project's full-check lacks (build, type check, lint, tests, security scan, unused code): add it to
  the script as its own task, and watch it fail on a known bad case first.
- Report per phase: command, exit code, the `EXPECT:` line seen or missing.
