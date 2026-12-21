---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
license: MIT
metadata:
  origin: obra/superpowers
---

# Writing Plans

## Overview

Write comprehensive implementation plans assuming the engineer has zero context for our codebase and questionable taste. Document everything they need to know: which files to touch for each task, code, testing, docs they might need to check, how to test it. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Small tasks, each through its own gates.

Assume they are a skilled developer, but know almost nothing about our toolset or problem domain. Assume they don't know good test design very well.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Save plans to:** `docs/plans/<slug>.md` in the project (committed with the first task)
- (User preferences for plan location override this default)

## Scope Check

If the spec covers multiple independent subsystems, it should have been broken into sub-project specs during brainstorming. If it wasn't, suggest breaking this into separate plans — one per subsystem. Each plan should produce working, testable software on its own.

## File Structure

Before defining tasks, map out which files will be created or modified and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- You reason best about code you can hold in context at once, and your edits are more reliable when files are focused. Prefer smaller, focused files over large ones that do too much.
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If the codebase uses large files, don't unilaterally restructure - but if a file you're modifying has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

## Task Right-Sizing

A task is the smallest unit that carries its own test cycle and is worth a
fresh reviewer's gate. When drawing task boundaries: fold setup,
configuration, scaffolding, and documentation steps into the task whose
deliverable needs them; split only where a reviewer could meaningfully
reject one task while approving its neighbor. Each task ends with an
independently testable deliverable.

## Bite-Sized Task Granularity

**Each step is one action (2-5 minutes):**
- "Write the failing test" - step
- "Run it to make sure it fails" - step
- "Implement the minimal code to make the test pass" - step
- "Run the tests and make sure they pass" - step
- "Run the full-check script, then commit" - step (AGENTS.md: commit after every task whose full check is green)

## Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For implementers:** execute this plan with the executing-plans skill, task by task. Each task is a vertical slice (AGENTS.md). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the spec/design doc this plan implements — the plan
argues from the spec, so the spec travels with it; executors read both]

## Key Points

[K1, K2, … : the user's binding outcomes and constraints, in the user's words, one line each. After
approval nothing deviates from them (AGENTS.md, "Autonomy after planning").]

## Key-Point Checks

| Key point | Measurable claim | Boundary values | CHECK / EXPECT | Tasks |
|---|---|---|---|---|
| K1 | [what can be measured when K1 holds] | [largest size, real data, the failure case] | [command and the text only success prints] | [Task N] |

[One row per key point. Small or synthetic inputs alone do not prove a key point about size, real data
or failure. A task closes only when the checks of the key points it serves pass.]

## Contradictions Resolved

[Each contradiction found between key points, between key points and the code or environment, or between
tasks, with the user's resolution. "None found" only after the sweep was done.]

## Delegated to the Agent

[What is not a key point and is decided during the run by best practice: architecture, structure, the "how".]

## Pre-approved Actions

[Each destructive or outward action the run may take (delete, push, publish, spend, credentials), with its
scope. An action not listed here is never taken during the run.]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits,
naming and copy rules, platform requirements — one line each, with exact
values copied verbatim from the spec. Every task's requirements implicitly
include this section.]

---
```

## Task Structure

````markdown
### Task N: [Component Name]

**Serves:** [K-IDs from Key Points]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Test: `tests/exact/path/to/test.py`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter
  and return types. A task's implementer sees only their own task; this
  block is how they learn the names and types neighboring tasks use.]

**Contact points:** [existing code this task depends on and connects to: callers, callees,
inputs/outputs, state it changes. Found by reading the code.]

**Entry:** [where the user reaches it (command, button/screen, route) and which existing code
calls the new code]

**Acceptance:** [the exact user-level check. Step 1's test drives this through the real entry point.
Runnable checks are written as:
  CHECK: <command>
  EXPECT: <exact text in its output that only success produces>
A check passes only on exit 0 AND a matching EXPECT. Measure expected numbers independently; never
copy a figure from the spec into EXPECT as its own proof. A task that changes anything a GUI shows
also gets, per affected screen or state:
  SCREEN: <screen/state, reached through the screenshot hook>
  SHOWS: <each element the user must see: text, control, value, layout>
decided by the screen gate (AGENTS.md). Use a manual check only when no command can decide it.]

**Tooling:** [CLI control, screenshot state and full-check steps for each screen, action or command
this task adds]

- [ ] **Step 1: Write the failing end-to-end test (drives the real entry point)**

```python
def test_total_counts_quantity():
    assert run_cli(["total", "cart.json"]).stdout == "total: 23.50\n"
```

- [ ] **Step 2: Run test to verify it fails for the intended reason**

Run: `pytest tests/path/test.py::test_total_counts_quantity -v`
Expected: FAIL on the assertion (a compile or import error from a wrong API name is not the RED this step needs)

- [ ] **Step 3: Write the complete implementation**

The whole behaviour the task describes, through the real code path. A body that only returns what the
test expects is a stub (AGENTS.md, "When work counts as done"); the mutation gate fails it.

```python
def total(items):
    return sum(item.price * item.qty for item in items)
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Improvement passes**

Re-read the task's work as a domain expert, hunt defects, fix them; repeat until a whole pass finds nothing.

- [ ] **Step 6: Run the full check**

Run: `scripts/full-check` (includes the unused-code, mutation and end-to-end coverage gates)
Expected: exit 0

- [ ] **Step 7: Fresh verifier, then commit**

A fresh subagent gets the Acceptance, the key points served with their checks, the diff and how to run the
program, briefed to prove the task does NOT work (AGENTS.md, closing a task). Findings send the task back.
Then: `git commit -m "Task N: [Component Name]"`

- [ ] **Step 8: Done record**

In the progress file, one line per claim with the command run in this close and its decisive output.
````

## No Placeholders

Every step must contain the actual content an engineer needs. These are **plan failures** — never write them:
- "TBD", "TODO", "implement later", "fill in details"
- "Add appropriate error handling" / "add validation" / "handle edge cases"
- "Write tests for the above" (without actual test code)
- "Similar to Task N" (repeat the code — the engineer may be reading tasks out of order)
- Steps that describe what to do without showing how (code blocks required for code steps)
- References to types, functions, or methods not defined in any task

## Self-Review

After writing the complete plan, look at the spec with fresh eyes and check the plan against it. This is a checklist you run yourself — not a subagent dispatch.

**1. Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? List any gaps.

**2. Placeholder scan:** Search your plan for red flags — any of the patterns from the "No Placeholders" section above. Fix them.

**3. Type consistency:** Do the types, method signatures, and property names you used in later tasks match what you defined in earlier tasks? A function called `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.

**4. AGENTS.md fields:** Does every task have Contact points, Entry, Acceptance (as `CHECK:`/`EXPECT:` where
runnable) and Tooling? Does every check for absence (no stubs, no unused code) name the known bad case it
was seen to catch? Do milestone gates
include the wiring/unused-code check and the full project check?

**5. Key points:** Does every key point have tasks that deliver it, and does every task name the key points
it serves? A task serving none is out of scope: drop it or raise it with the user. Does every key point
have a row in Key-Point Checks with boundary values and a CHECK that would fail if the key point did not
hold?

**6. Run-proof:** Read the plan as the agent running it alone. List every point where it would have to ask,
guess at the user's intent or take an action the plan does not pre-approve. Each one is an open question:
put it to the user now. The plan is ready only when this list is empty.

If you find issues, fix them inline. No need to re-review — just fix and move on. If you find a spec requirement with no task, add the task.

## Execution Handoff

After saving the plan, report its path and ask the user to review it, Key Points and Pre-approved Actions first.
Once they approve, start the goal (AGENTS.md, "Autonomy after planning") and execute it with the
executing-plans skill.
