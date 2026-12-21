# Harness lessons

A lesson records **new, generalisable knowledge**: a defect a rule or skill should have prevented, which no
existing rule covered, stated so it applies beyond the project it came from (AGENTS.md, "Improving the
harness"). No project names, paths or session IDs. Newest first.

Format:
## <date> <short title>
- **What happened:**
- **Root cause:**
- **Rule or skill that would have prevented it:**
- **Evidence:** what was observed and measured, self-contained
- **Status:** open | applied (AGENTS.md section or skill) | proposal for the planning phase

## 2026-12-21 Progress reports stated results that no output backed
- **What happened:** A progress file reported a forensic mechanism as delivered ("normalized via the system
  call"), a parser behaviour and a decision count. None of it was backed by a command run at close: the
  mechanism had no effect, and after it was removed the statement stayed for two more commits.
- **Root cause:** Task results were written as prose. Nothing tied a claim to the command and output that
  proved it, so a claim could outlive or never have had its evidence.
- **Rule or skill that would have prevented it:** A done record per task: one line per claim with the command
  run in that close and its decisive output; no output, not done. The milestone verifier re-runs every record's
  commands against the current code.
- **Evidence:** the progress file's claim compared with the code and with the review that found the mechanism
  had no effect.
- **Status:** applied (AGENTS.md, closing a task step 8; "Run state"; closing a milestone step 2)

## 2026-12-21 Defects passed every self-check and were found only by an independent reviewer
- **What happened:** In one run, tasks closed with green tests, improvement passes and a green full check, yet
  later work found four violations of a key point in one task, and a milestone reviewer found a mechanism with
  no effect and a dry-run flag that changed data in another. The independent review ran only at the milestone,
  after six tasks had been built on top.
- **Root cause:** Every check before the commit was run and judged by the agent that wrote the code, with its
  implementation reasoning in context. The adversarial reader came too late.
- **Rule or skill that would have prevented it:** A fresh verifier subagent at every task close, before the
  commit, given only the acceptance, key points, diff and run instructions, briefed to prove the task does not
  work; its findings send the task back.
- **Evidence:** the milestone reviewer's findings and the later task's admissions in the run log, checked
  against the code.
- **Status:** applied (AGENTS.md, "Work in vertical slices", closing a task, step 6)

## 2026-12-21 Rules alone did not stop dead and partly implemented code
- **What happened:** Over months of autonomous runs, code that did nothing or only part of its job kept passing
  every check: a key-point mechanism overwritten by the next write, a flag ignored on a new path, padding that
  missed its key point at every realistic size, constant-only functions. The rules already forbade stubs and
  required wiring and verification; the agent judged its own work and passed it. Only an independent reviewer
  caught some of it. The plan template itself showed a constant return as the "minimal implementation".
- **Root cause:** The done criteria were judged by the agent that wrote the code. Nothing mechanical measured
  whether each piece of code was used by the shipped program, whether a test failed without it, or whether a
  key point held at its boundaries.
- **Rule or skill that would have prevented it:** Three full-check gates with an exit code: unused code on the
  production build, mutation testing on the diff (whole project at milestones), end-to-end coverage of changed
  lines; plus key-point checks with boundary values in the plan, and a plan template whose example is a real
  implementation.
- **Evidence:** reviewer findings and the agent's own admissions in one run's logs, checked against its code;
  the plan template's step 3 example.
- **Status:** applied (AGENTS.md, "When work counts as done" points 4–6 and "Autonomy after planning";
  docs/testability.md; writing-plans)

## 2026-12-21 A fix after review left the progress file describing deleted code
- **What happened:** A review found a feature that had no effect; the fix deleted it and corrected the decision
  log. The progress file still reported the deleted feature as delivered, together with other claims the fix had
  made stale (a parser behaviour, the number of logged decisions).
- **Root cause:** The closing steps ran once per task. A fix committed after the task had closed was treated as a
  small follow-up, and nothing sent it back through the run-state update.
- **Rule or skill that would have prevented it:** A fix after close runs the task's closing steps again, and
  re-checks the progress file, decision log and map with a fresh grep for claims about changed or removed code.
- **Evidence:** the progress file still naming the removed feature one commit after its removal.
- **Status:** applied (AGENTS.md, "Work in vertical slices", closing a task)

## 2026-12-21 Plan checkboxes stayed unticked for finished tasks
- **What happened:** At a milestone gate the verifier found the plan's step checkboxes unticked for five of eight
  committed tasks, so the plan disagreed with the progress file and the commits.
- **Root cause:** Closing a task updated the progress file and the todo list, but nothing named the plan's own
  checkboxes; the milestone reconciliation was the first step that looked at them.
- **Rule or skill that would have prevented it:** Ticking the task's plan checkboxes is part of the last closing
  step, together with the progress file and the todo list.
- **Evidence:** the verifier's finding listing the unticked tasks; all were ticked afterwards.
- **Status:** applied (AGENTS.md, "Work in vertical slices", closing step 7)

## 2026-12-21 Tests passed without the mechanism they were meant to prove
- **What happened:** A key-point mechanism (setting file timestamps on newly used host files) was implemented,
  logged as done and covered by a passing test. A later review showed the very next write reset the timestamps,
  so the mechanism did nothing. The test built its end state directly and never ran the mechanism's path.
  Separately, a regression test "passed on the buggy code", but the revert had never applied (a stash of an
  untracked file), so the negative check proved nothing.
- **Root cause:** The rule "a check that cannot fail proves nothing" was applied only to absence checks. Feature
  and regression tests were trusted because they passed.
- **Rule or skill that would have prevented it:** A negative control for every regression test and every
  key-point mechanism: undo or disable it, see the test fail, confirm the undo applied, restore.
- **Evidence:** the reviewer's report naming the overwriting write; the agent's own note that the earlier stash
  "didn't apply" and the test "passes on buggy code".
- **Status:** applied (AGENTS.md, "Full check after every task, full review at every milestone")

## 2026-12-21 Unmet acceptance and narrowed key points were settled as logged decisions
- **What happened:** In an autonomous run a reviewer found that a torn data region would be recovered as an
  empty store and reported as success, against the task's own acceptance "no silent loss". The agent logged it
  as a "plan-level limitation" and closed the task. In the same task a key point ("timestamps normalized to
  sibling files") was redefined by a decision ("the real invariant is the full rewrite"), which delivers less.
- **Root cause:** Only an impossible key point or two colliding key points counted as a conflict. An unmet
  acceptance criterion or a narrowing reinterpretation fit "deciding alone" and stayed in the decision log,
  where the user never sees it.
- **Rule or skill that would have prevented it:** Any of these is a conflict that abandons the unmet part and
  is reported first: an impossible key point or acceptance, a choice that narrows or reinterprets a key point,
  two colliding key points.
- **Evidence:** the decision log entries for both, read against the plan's acceptance text and key point.
- **Status:** applied (AGENTS.md, "Autonomy after planning", "Deciding alone")

## 2026-12-16 Trust code, not comments; hard-proof the map at each milestone
- **What happened:** An audit of one codebase checked 165 claims in comments and docs against the code: 15 were
  false (among them security properties stated as intent but never implemented, such as padding said to hide
  message sizes that did not exist), 19 stale, 17 overstated and 4 unverifiable. Plans, maps and reviews built
  from those comments inherited the errors.
- **Root cause:** Comments, docstrings and earlier reports were treated as facts instead of claims to check.
- **Rule or skill that would have prevented it:** Derive every claim from the code with read/grep before writing
  plans, reviewing, writing maps or executing; a comment that contradicts the code is a finding. At every
  milestone end, update the map to the code as it is and re-check every contact point before the merge.
- **Evidence:** the audit's counts above; each false claim was confirmed by reading the code it described.
- **Status:** applied (AGENTS.md, "Investigate before you implement or verify"; "Closing a milestone")

## 2026-12-16 One model means serial subagents; delegated reports need a structure
- **What happened:** A report claimed five audit groups ran in parallel; with subagent capacity 1 they ran one
  after another. One sub-report counted the same finding twice under two classifications.
- **Root cause:** The dispatch assumed concurrency the runtime did not have, and subagent output had no
  structured format.
- **Rule or skill that would have prevented it:** With one local model, tasks and subagents run one after another
  and the plan says so. Audit and delegation reports use structured findings: a unique ID and one
  classification per ID.
- **Evidence:** the run's agent list showed one active subagent at a time; the duplicate appeared under two IDs.
- **Status:** applied (AGENTS.md, "Tasks, milestones, plans")

## 2026-12-16 Zero-caller public functions are dangling surfaces
- **What happened:** Milestones passed hundreds of tests while shipping unreachable screens, an intent that was
  never sent, a discarded result and a purge function with no production caller. A post-mortem found 12 such
  wiring defects.
- **Root cause:** "Wired, name the caller" had no mechanical check, and dead-code linters cannot see through
  public exports.
- **Rule or skill that would have prevented it:** A public function or intent handler whose only callers are
  tests is a dangling surface: wire it, remove it, or log it as documented legacy.
- **Evidence:** each of the 12 defects had passing tests and no caller outside tests.
- **Status:** applied (AGENTS.md, "When work counts as done", point 1)

## 2026-12-16 Check scripts isolate exit codes; no app running during the full check
- **What happened:** A stub scan reported false failures because `$LASTEXITCODE` still held the code of an earlier
  failed test run, and four CLI test failures came from a running GUI process holding the executable's file
  lock.
- **Root cause:** The scripts did not capture the exit code of the command they checked, and the environment was
  not cleaned before the check.
- **Rule or skill that would have prevented it:** Capture the native command's exit code immediately, before any
  pipe or filter, and exit with it. No app process may run while the full check runs.
- **Evidence:** the false failures disappeared once the exit code was captured directly; the CLI tests passed
  with the GUI closed.
- **Status:** applied (AGENTS.md, "Full check after every task, full review at every milestone")

## 2026-12-16 Investigation maps live on disk and are re-read after compaction
- **What happened:** The agent re-derived the same map of a GUI eight times in forty minutes, because each
  compaction erased the earlier reads.
- **Root cause:** The map existed only in context.
- **Rule or skill that would have prevented it:** Write the investigation map to `<slug>-map.md` next to the
  plan; after a compaction or resume, read the map and the last task's entry files before acting.
- **Evidence:** eight near-identical restatements of one map within one session.
- **Status:** applied (AGENTS.md, "Run state"; "Investigate before you implement or verify")

## 2026-12-16 Verify plan citations and numbers before committing a plan
- **What happened:** Plans written from earlier audit reports carried false claims: a task described as a fix
  that was really a wiring gap, a citation of a file that did not exist, stale line numbers. Audit figures were
  out of date within hours.
- **Root cause:** The plans were built from reports without checking each claim against the code and disk.
- **Rule or skill that would have prevented it:** Check every `file:line` citation with a fresh grep/read before
  committing a plan, and rewrite claims that fail. Re-measure every number, with a timestamp. Reconcile earlier
  plans' checkboxes at milestone close.
- **Evidence:** a grounding pass over the plans found and corrected each of these claims.
- **Status:** applied (AGENTS.md, "Tasks, milestones, plans")
