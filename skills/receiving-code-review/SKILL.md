---
name: receiving-code-review
description: "Handle review or verification findings (user, verifier or reviewer subagent, own review): verify each against the code before changing anything, push back with evidence."
license: MIT
metadata:
  origin: obra/superpowers
---

# Receiving Code Review

> **In DSH:** findings come from the user, from a verifier or reviewer subagent (Lead preset), or from your own
> review. As a subagent you cannot ask mid-task: your final reply is your report. Never edit acceptance tests to
> make a finding go away (AGENTS.md).

**Core principle:** verify before implementing. A finding is a claim about the code, not an order: check it.

## The pattern

1. **Read** every finding before changing anything.
2. **Restate** each one as a concrete technical requirement.
3. **Verify** it against the code: is the problem really there? Read the lines, run the failing test, grep the usage.
4. **Evaluate**: is the fix right for this codebase (existing behaviour, platform, earlier decisions in the spec,
   ADRs or AGENTS.md)?
5. **Implement** the valid ones, one at a time, testing each.
6. **Report** what you did with every finding.

## Unclear findings

If a finding is unclear, do not guess and do not implement the rest first: findings are often related, and a partial
understanding gives a wrong fix. Stop and ask the exact question (as a subagent: end your report with it). In an autonomous run, take the reading
that best serves the plan's key points (AGENTS.md, "Autonomy after planning"), record it in
the decision log and continue.

## When to push back

Push back, with evidence, when a finding:
- breaks existing behaviour or tests;
- rests on missing context (the reviewer did not see the caller, the platform constraint, the spec line);
- asks for something unused (grep it: unused means YAGNI, say so);
- contradicts the spec, the acceptance criteria or a recorded decision.

Pushback is technical: cite the file and line, the test output or the spec. Leave the code unchanged for a finding you
dispute and report the evidence. If it touches architecture or scope, say that it needs a
human decision.

## Order for several findings

1. Blocking: broken behaviour, failing tests, security.
2. Simple: typos, imports, naming.
3. Complex: refactoring, logic.

Test after each fix, then run the relevant suite once more for regressions.

## Reporting

No praise and no thanks. Per finding, one line:
- `fixed: <finding> → <what changed, where>`
- `disputed: <finding> → <evidence>`
- `not reproduced: <finding> → <what you ran or read>`

If you pushed back and later find you were wrong, say so plainly and fix it.

## Red flags

- "You're right" before checking the code.
- Implementing a finding you have not reproduced or understood.
- Silently skipping a finding, or calling one done without a test or a read of the result.
- Weakening a test or an assertion to satisfy a finding.
