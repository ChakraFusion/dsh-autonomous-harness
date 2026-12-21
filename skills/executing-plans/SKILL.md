---
name: executing-plans
description: Use when you have a written implementation plan to execute, task by task with review checkpoints
license: MIT
metadata:
  origin: obra/superpowers (adapted for DSH)
---

# Executing Plans

## Overview

Load plan, review critically, execute all tasks, report when complete.

**Announce at start:** "I'm using the executing-plans skill to implement this plan."

> **In DSH:** one local model runs every agent, so execute the plan here, task by task; never split a milestone
> across subagents. The Lead preset may hand a whole milestone to ONE implementer subagent, which then follows this
> skill. AGENTS.md wins where it differs from this skill.

## The Process

### Step 1: Load and Review Plan
1. Make sure the work tree is clean (AGENTS.md, Git). Use using-git-worktrees only when the user wants the work isolated on its own branch
2. Read plan file
3. Review critically - identify any questions or concerns about the plan
4. If concerns: before approval, raise them with the user; after approval, decide them by the plan's key points and log it (AGENTS.md, "Autonomy after planning")
5. If no concerns: call `todo_write` with one item per task of the current milestone and proceed

### Step 2: Execute Tasks

For each task:
1. Mark it `in_progress` (`todo_write`)
2. Follow each step exactly (plan has bite-sized steps)
3. Run verifications as specified; if the task changes anything a GUI shows, pass the screen gate
   (AGENTS.md): capture, open each image with `read_image`, verdict per `SHOWS:` element
4. Run the full-check script
5. Hand the task to a fresh verifier (AGENTS.md, closing a task, step 6); any finding sends the task back
6. Commit the task (AGENTS.md, Git)
7. At once: write the task's done record into the progress file (each claim with its command and output from
   this close), tick the task's plan checkboxes and call `todo_write` with the whole list, this task
   `completed`, the next `in_progress`. Never start the next task before this call.

At the end of each milestone, run the whole-project check, write the milestone report into the progress file
(AGENTS.md), rebuild the todo list for the next milestone and continue with it.

### Step 3: Complete Development

After all tasks complete and verified:
- Announce: "I'm using the finishing-a-development-branch skill to complete this work."
- **REQUIRED SUB-SKILL:** Use finishing-a-development-branch
- Follow that skill to verify tests, present options, execute choice

## When to Stop and Ask for Help

> **In DSH, after the plan is approved:** "stop and ask" below means: decide, record it in the decision log and
> continue; never ask the user (AGENTS.md, "Autonomy after planning"). An action the plan did not pre-approve, or a task
> stuck beyond budget, is marked abandoned and you continue with the tasks that do not depend on it.

**STOP executing immediately when:**
- Hit a blocker (missing dependency, test fails, instruction unclear)
- Plan has critical gaps preventing starting
- You don't understand an instruction
- Verification fails repeatedly

**Ask for clarification rather than guessing.**

## When to Revisit Earlier Steps

**Return to Review (Step 1) when:**
- Partner updates the plan based on your feedback
- Fundamental approach needs rethinking

**Don't force through blockers** - stop and ask.

## Remember
- Review plan critically first
- Follow plan steps exactly
- Don't skip verifications
- Reference skills when plan says to
- Stop when blocked, don't guess
- Never start implementation on main/master branch without explicit user consent
