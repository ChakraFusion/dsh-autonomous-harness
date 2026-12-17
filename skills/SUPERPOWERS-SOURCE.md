Superpowers skills vendored from github.com/obra/superpowers @ d884ae04 (v6.3.0, MIT, see SUPERPOWERS-LICENSE).
The OpenCode plugin is not used: its per-session bootstrap cost ~1.1k tokens on every request.
Local modification (2026-09-27): cross-skill references `superpowers:<name>` were rewritten to the bare skill
name, because OpenCode loads skills by bare name.
Also adapted to the harness pipeline: `writing-plans` (plans in `.opencode/plans/`, no execution choice — the lead
drives execution) and `brainstorming` (designs in `.opencode/plans/`, not committed, hand-off to `specifier`).
Also: `test-driven-development` ends with a pointer to the harness's `references/testing-patterns.md`.
Removed (agents cannot run them here): brainstorming's browser visual companion (visual questions go to
`designer`) and writing-skills' `render-graphs.js`.
`writing-plans` has no per-task commit step (only `lead` commits, via run-state).
`writing-skills` notes that the evaluator (not the evolver) runs subagent pressure scenarios.
2026-10-04 (harness sync audit, D17): `brainstorming`, `systematic-debugging` and `test-driven-development` carry an
"In this harness" block (no human partner in unattended runs; role split qa/developer); the orphaned reviewer
prompt templates of `brainstorming` and `writing-plans` were removed. Archived to
`docs/ai/evolution/archive/skills/` because no harness agent may load them and they contradict harness rules
(parallel or worktree-based execution, per-task commits, merges): `dispatching-parallel-agents`, `executing-plans`,
`finishing-a-development-branch`, `requesting-code-review`, `subagent-driven-development`,
`using-git-worktrees`, `using-superpowers` (and addyosmani's `using-agent-skills`).
2026-10-05: `receiving-code-review` restored from the archive, rewritten for the harness (findings arrive via `lead`;
unclear → `VERDICT: stuck`; disputes go back with evidence, never by editing qa's tests; GitHub-thread and
human-partner parts removed). Loaded by `developer` and `debugger`.

## DSH adaptation (2026-12-08)
Copied verbatim from ~/.config/opencode/skills into ~/.dsh/skills (DSH user skill root,
hot-watched). Harness-specific wording kept as-is: the "In this harness" blocks refer to the
opencode-harness pipeline roles (lead/qa/developer); in DeepSeek Harness those map to the Lead and
Work agent presets plus subagents. OpenCode commands (plan/review/loop/mission) are not migrated;
DSH covers planning via plan mode, goals via goal tools, loops via the Ralph bundle.

## DSH alignment (2026-12-15)
Backup of the previous state: `~/.dsh/skills.bak-2026-12-15`.
- Restored from the opencode archive (same v6.3.0 source) and adapted to DSH: `executing-plans`,
  `requesting-code-review`, `finishing-a-development-branch`, `using-git-worktrees`, `using-superpowers`
  (its per-platform `references/` dropped). `subagent-driven-development` and `dispatching-parallel-agents`
  stay archived: DSH runs one local model, subagents run serially.
- Every "In this harness" block (opencode roles lead/qa/developer/specifier/designer, run-state, VERDICT,
  Gates, `.opencode/plans`) rewritten as an "In DSH" block that defers to the workspace AGENTS.md:
  plans and designs in the project's `docs/plans/`, the agent writes its own failing end-to-end test,
  commit after every task whose full check is green.

## DSH alignment (2026-12-17)
- Removed `desktop-control` (DSH's own `cua` plugin replaces it) and `open-design` (no workbench configured).
- Copied `codebase-design` and `domain-modeling` from ~/.agents/skills (needed by `improve-codebase-architecture`),
  with "In DSH" notes; `improve-codebase-architecture` gained a milestone-gate mode that runs without the user.
- Reference checklists moved from ~/.config/opencode/references into each skill's `references/` folder.
- `autonomous-loops` rewritten for the DSH loop; `verification-loop` reduced to a pointer to the full check.
- No skill depends on ~/.config/opencode any more.
- Removed `ui-radar` (unused, no license); `brainstorming` points to `ui-design` for visual examples.
- Added `license` and `metadata.origin` to every adapted superpowers and mattpocock skill (`executing-plans`,
  `finishing-a-development-branch`, `requesting-code-review`, `using-git-worktrees`, `using-superpowers`,
  `codebase-design`, `domain-modeling`), so NOTICE.md lists every origin.
- `brainstorming`: after plan approval, design questions are decided by the plan's key points, never waited on.
