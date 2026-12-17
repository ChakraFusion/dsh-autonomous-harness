---
name: autonomous-loops
description: Design bounded autonomous loops (budgets, stop conditions, state) for multi-step unattended work.
license: MIT
metadata:
  origin: affaan-m/everything-claude-code (rewritten for DSH)
---

# Autonomous Loops

In DSH an unattended run is one loop: one local model, one checkout, one task after another, driven by the
approved plan. AGENTS.md defines the loop; this skill holds the design rules behind it. Use it when planning a
long run, or when a run keeps stalling, repeating itself or drifting.

## The loop

For each task of the plan, in order (AGENTS.md, "Closing a task"):

1. Read the run state: plan, progress file, decision log, map (AGENTS.md, "Run state").
2. Write the failing end-to-end test, then implement until it passes.
3. **Cleanup pass** (the improvement passes): a separate re-read of the whole diff as a domain expert, removing
   what the implementer left behind: tests of language or framework behaviour, checks the type system already
   guarantees, defensive handling of impossible states, debug output, commented-out code. Business-logic tests stay.
4. Screen gate (GUI changes), done criteria, full check.
5. Commit; update the progress file and the todo list.

A milestone ends with "Closing a milestone", then the next milestone starts.

## Design rules

1. **Every loop has an exit.** The plan's last task, a task budget (3 different approaches, then abandoned), or a
   `blocked` goal (AGENTS.md, "Autonomy after planning"). A loop without one runs until the context breaks.
2. **State lives on disk, not in context.** The progress file, decision log and map bridge every compaction and
   resume; write them before you need them.
3. **Every retry differs in approach.** Record the error and what you tried in the progress file; the next attempt
   changes the approach (`systematic-debugging`), not the wording.
4. **Cleanup is its own pass.** Let the implementation step be thorough, then remove the slop in the cleanup
   pass; one focused pass beats an implementer burdened with prohibitions.
5. **Order matters.** Each step builds on the files and commits the previous step left; a failed step sends the
   loop back, never forward.

## Verification

- [ ] Every loop the plan starts has an exit condition
- [ ] Progress file, decision log and map are current after every task
- [ ] Each retry of a failed task used a different approach, recorded in the progress file
- [ ] The cleanup pass ran separately from implementation
- [ ] The full check passed before every commit
