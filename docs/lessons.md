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
