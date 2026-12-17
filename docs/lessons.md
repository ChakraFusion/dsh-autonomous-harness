# Harness lessons

One entry per lesson (see AGENTS.md, "Improving the harness"). Newest first.

Format:
## <date> <short title>
- **What happened:**
- **Root cause:**
- **Rule or skill that would have prevented it:**
- **Evidence:** (commands, output, commit)
- **Status:** open | applied in <commit> | proposal for the planning phase

## 2026-12-16 Trust code, not comments; hard-proof the map at each milestone
- **What happened:** A comment-vs-reality audit of one codebase found 165 documented claims: 15 FALSE (including security claims stated as intent but not implemented, e.g. "padded so sizes leak nothing" with no padding existing), 19 STALE, 17 OVERSTATED, 4 unverifiable. Plans, maps and reviews built from such comments inherited the lies.
- **Root cause:** Comments, docstrings and prior reports were treated as sources of truth instead of claims to verify against code.
- **Rule or skill that would have prevented it:** Trust the code, not its comments: derive every claim from code with read/grep before writing plans, reviewing code, writing maps or executing plans; a comment contradicting code is a finding. At every milestone end, update the map to the code as it is and hard-proof it (fresh grep/read per contact point; must agree with the architecture review's findings) before the merge.
- **Evidence:** Comment-reality audit (165 claims, FALSE/STALE/OVERSTATED taxonomy) in the audited project; session-2f4e6fbd seq 22453.
- **Status:** applied in this commit

## 2026-12-16 Architecture review gate at every milestone end
- **What happened:** User request 2026-12-16: a full code-architecture review skill run with iteration until no relevant findings remain, as a gate at each milestone.
- **Root cause:** Behavioral checks (tests, full-check) do not catch architectural drift: shallow modules, duplicated seams, dead structure that tests still pass around.
- **Rule or skill that would have prevented it:** At EVERY milestone end run the improve-codebase-architecture skill as a gate and iterate until it reports no relevant findings; then proceed to the merge.
- **Evidence:** User request in session-388e9d44 (2026-12-16): 'full code architecture review skill run + iteration until no more relevant findings as gate at each milestone'.
- **Status:** applied in this commit

## 2026-12-16 Check subagent capacity before promising parallelism; audit reports are structured
- **What happened:** A report claimed 5 parallel audit groups that actually ran sequentially (subagent capacity is 1), and one sub-report was internally inconsistent (same finding double-counted under two classifications).
- **Root cause:** Dispatch assumed concurrency the runtime does not have, and subagent output had no structured contract.
- **Rule or skill that would have prevented it:** Check capacity (list_agents) before promising parallel subagents; at capacity 1 run serially and say so in the plan. Audit/delegation reports use structured findings: unique ID, one classification per ID.
- **Evidence:** session-2f4e6fbd seq 25820 (serial dispatch), seq 26026 (double-counted finding).
- **Status:** applied in this commit; capacity part superseded 2026-12-17 (commit d579e87) by "one local model:
  tasks run one after another" (AGENTS.md, "Tasks, milestones, plans"). The structured-findings rule stays.

## 2026-12-16 Zero-caller public APIs and intents are dangling surfaces
- **What happened:** Milestones passed hundreds of tests while shipping unreachable screens, a never-pushed intent, a discarded result, and a purge function with zero production callers.
- **Root cause:** Done-rule 1 (wired, name the caller) had no mechanical check; public exports hide from dead-code linters.
- **Rule or skill that would have prevented it:** A public function or intent handler with zero production callers (tests only) is a dangling surface: wire it, remove it, or log it as documented legacy. The stub/unused gate should flag zero-caller public surfaces.
- **Evidence:** project commits 9ad3276..be28fe4 (12 wiring defects); post-mortem findings G1-G12.
- **Status:** applied in this commit

## 2026-12-16 Check scripts isolate exit codes; no app running during full-check
- **What happened:** A stub-scan reported false FAILs because $LASTEXITCODE carried over from an earlier failed test run, and 4 cli_test failures were environmental (a running GUI process held the executable lock).
- **Root cause:** Check scripts did not isolate the exit code of the command being checked, and the environment was not sanitized before checking.
- **Rule or skill that would have prevented it:** Check scripts capture the native command's exit code immediately, before any pipe or filter, and exit with it. No app process may be running while the full-check runs.
- **Evidence:** session-2f4e6fbd seq 25108 ($LASTEXITCODE carryover), seq 25115 (exe lock).
- **Status:** applied in this commit

## 2026-12-16 Investigation maps live on disk, re-read after compaction
- **What happened:** The same GUI map was re-derived 8 times in 40 minutes because compaction masked the earlier reads, so context kept being rebuilt from scratch.
- **Root cause:** The investigation map lived only in context; compaction erased it and the agent re-derived instead of persisting.
- **Rule or skill that would have prevented it:** Write the investigation map to <slug>-map.md next to the plan; after any compaction or resume, re-read the map and the last task's entry files before acting.
- **Evidence:** session-2f4e6fbd seq 20203-20544 (8 restatements of one map).
- **Status:** applied in this commit

## 2026-12-16 Verify plan citations and measurements before commit
- **What happened:** Plans written from secondary audit reports carried false claims (a task mis-described as a fix that was really a wiring gap, a citation to a non-existent file, stale line numbers) and quantitative audit numbers went stale within hours.
- **Root cause:** Plans were built from reports without re-verifying every claim against code and disk.
- **Rule or skill that would have prevented it:** Verify every file:line citation in a plan with one grep/read each before committing; rewrite claims that fail. Re-measure every number with a timestamp. Reconcile prior plans' checkboxes at milestone close.
- **Evidence:** project grounding pass commits a6731e1..00611f3; session-2f4e6fbd seq 26555/26744/26808/26894.
- **Status:** applied in this commit
