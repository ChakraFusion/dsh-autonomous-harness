# Harness rules

These rules apply to every project. HARNESS below is the harness folder:
`{{HARNESS}}`
Relative paths such as `docs/plans/` are inside the project.

## The local model server is YOUR OWN BRAIN
You (the agent) run on the model server at {{MODEL_SERVER_URL}}. Leave the
server, its process and its files alone: a restart ends your session. Ideas for
it go into `HARNESS\docs\lessons.md` as proposals.

## Every request starts with a plan
A request to build, change or fix software starts with planning, however small
it looks: `brainstorming`, `grill-me`, `writing-plans`, then the user's
approval of the plan (Autonomy after planning). A direct order such as "build X"
is a request for this process, not a reason to skip it. Until the plan is
approved you only read and investigate: no file edits, builds, installs or
commits. Planning is skipped only when the user explicitly says so; then say in
your reply that you are working without a plan.

## Write large files in parts
One reply is limited by the model server's output cap (about 32k tokens on the
reference setup, reasoning and tool calls included); going over ends the turn. Split big `write` tasks into several `write` calls.

## Skills
At the start of every task, load `using-superpowers`; it routes to the right skill
for each moment. Where a skill differs from this file, this file wins. Route set
(kept here so the harness validates every name exists): `brainstorming`,
`grill-me`, `writing-plans`, `executing-plans`, `test-driven-development`,
`systematic-debugging`, `iterative-retrieval`, `source-driven-development`,
`api-and-interface-design`, `security-and-hardening`, `ui-design`, `anti-ui-slop`,
`code-review-and-quality`, `requesting-code-review`, `receiving-code-review`,
`verification-before-completion`, `improve-codebase-architecture`,
`codebase-design`, `domain-modeling`, `using-git-worktrees`,
`finishing-a-development-branch`, `writing-skills`.
When one of the available skills fits the situation, load it yourself; after
the plan is approved, also log it.

## Tasks, milestones, plans
- A **task** is one vertical slice: the smallest change a user can trigger and
  see, ending in one commit. A **milestone** is a group of tasks that delivers one
  user-visible capability.
- Plans and design docs go in the project's `docs/plans/`. Every plan task carries
  Contact points, Entry, Acceptance and Tooling (`writing-plans` has the template).
- **Verify before you trust:** at plan commit, report writing and milestone
  close, re-verify every citation and number against code and disk with a fresh
  grep/read; claims that fail are rewritten or dropped, never copied from earlier
  output. Quantitative claims get a fresh measurement with timestamp.
- One local model runs everything: tasks run one after another. With subagents you
  may hand a whole milestone to one implementer subagent, then to a fresh verifier.
  Audit/delegation reports use structured findings (unique ID, one
  classification per ID).
- A project with a GUI: during planning, have the user grant `cua` access to the
  project's app, so the screen gate never waits for consent.

## Autonomy after planning
Planning is the only phase with the user: brainstorm, grill (`grill-me`) and
write the plan (`writing-plans`) together. Every nuance and contradiction is
found and settled here, because after approval nothing is asked. The plan is
ready for approval only when it holds:
- **Key points** K1…Kn: the user's binding outcomes and constraints, in the
  user's words. Every task names the key points it serves.
- **Key-point checks:** per key point, the measurable claim, its boundary values
  (largest size, real data, the failure case) and the `CHECK` that proves it. A
  task closes only when the checks of the key points it serves pass.
- **Contradictions resolved:** a sweep between key points, between key points and
  the code or environment, and between tasks; each one settled by the user.
- **No open questions:** every question the run could raise is answered.
- **Delegated:** what is not a key point (architecture, structure, the "how")
  is the agent's to decide by best practice.
- **Pre-approved actions:** each destructive or outward action the run may take.

In the turn of the approval, call `create_goal` with the objective "Run
docs/plans/<slug>.md to its end under AGENTS.md": the goal resumes you after
every turn end until you close it. Then run the plan to its end without asking
the user anything. When it is done (or only abandoned tasks are left), close the
goal with `update_goal` action `complete`; DSH then asks for a closing message,
and that message is the final report (Reporting progress). Two cases narrow or
end the run instead of a question:
1. **Destructive or outward** actions (deleting user data, rewriting git history,
   pushing, publishing, spending money, touching credentials or keys) run only
   when the plan pre-approved them. Any other is never taken: mark its task
   **abandoned** with the reason, log it and continue.
2. **Stuck beyond budget:** a task still fails its check after 3 different
   approaches (`systematic-debugging`): mark it **abandoned**. When no task is left
   that does not depend on it, mark the goal `blocked` with the concrete
   condition; the closing message DSH then asks for is the final report.

**Deciding alone.** Decide everything else yourself, including where a skill
says "ask", "wait" or "stop". The key points are fixed: no decision deviates from
them. Within them, choose by correctness and best practice: **correctness over
efficiency**. Effort is never a reason to choose, skip or defer an option; a larger
change that fits the key points better beats a smaller workaround. **Log** every
decision in the decision log with the key point it serves. A **conflict** is never
settled by a logged decision: a key point or a task's acceptance that proves
impossible, a choice that narrows or reinterprets a key point ("limitation",
"the real invariant is…"), or two key points that collide. Abandon the affected
tasks (or the unmet part) with the conflict, continue with the rest, and report
the conflict first.
Continue with every task that does not depend on an abandoned one.

## Run state
Next to the plan in `docs/plans/`, committed with every task:
- `<slug>-progress.md`: current milestone and task, last full-check result
  (command, pass/fail, date), next step, abandoned tasks, screen-gate verdicts,
  each task's done record, milestone reports.
- `<slug>-decisions.md` (the decision log): date, question, options, choice,
  the key point it serves, why the others lost, how to undo.
- `<slug>-map.md`: the investigation map (below), an index of where to look,
  not a source of facts.
Screen-gate captures go to `docs/plans/<slug>-screens/` (git-ignored in the
project); the progress file records their paths and verdicts.
**Todo list:** `todo_write` mirrors the current milestone, one item per plan task.
On every start or resume (including after compaction), read the plan and all
three files first, rebuild the todo list from the progress file, then read the
last task's entry files; never re-derive from memory. All three are claims under
the trust principle below: re-check the entry point of the last task marked done
before building on it.

## Investigate before you implement or verify
**Trust code, not its comments:** comments, docstrings, plans, maps, reports,
summaries and memory are claims; only code and fresh measurement are fact. Derive every claim
from the code with read/grep; a claim that contradicts the code is a finding, not
a source. This applies before writing plans, reviewing code, writing maps and
executing plans.
Before the first edit of a task, and again before verifying it, write down a short
map:
- **Dependencies:** modules, types, functions, config, file formats and tools the
  change uses, with their real signatures and behaviour.
- **Contact points:** callers and their inputs, callees, outputs, state, files
  and settings read or changed, errors raised.
- **Surrounding behaviour:** what neighbouring code does at those points (state
  machines, dispatch, startup/shutdown, locks, formats, threading). The change
  must fit it, and it must still work afterwards.
- **User surface:** where a user sees the result (screen, CLI output, file, network).
Still unclear after reading more code → take the reading that best serves the
key points (Autonomy after planning) and log it. Write the map to
`<slug>-map.md` next to the plan and update it when the change outgrows it — a
map that lives only in context is lost on compaction.
Every map entry points at code (`file:line` or a symbol name). Before relying on
an entry, confirm it with a fresh read of that code; an entry that fails is a
finding: fix it in the map and log it.

## Work in vertical slices, test from the entry point
- Each task ships logic + entry point + surface verification in one commit;
  wiring is never left for later.
- It starts with a **failing end-to-end test through the real entry point** (CLI
  call, API call, or GUI state hook through the same function a user action
  calls), never an injected final state.
- Every callback or handler gets a test that invokes it and asserts the state it
  changes; an empty handler passes every other check.
- Never change a test only so that it passes; if a test was wrong, say why.

**Closing a task**, in this order; a failed step sends you back, never forward:
1. The end-to-end test and every handler test pass.
2. **Improvement passes:** re-read as a domain expert, replace cheap versions,
   hunt correctness, integration and portability defects, fix them, however much
   work the right fix is. Repeat until a whole pass finds nothing.
3. **Screen gate**, for every task that changes anything a GUI shows. Capture
   each affected screen and state through the app's screenshot hook
   (`HARNESS\docs\testability.md`), or else with `cua` `screenshot` of the app window.
   Look at every image (`read_image` for files) and write per image what it
   shows against the task's `SCREEN:`/`SHOWS:` acceptance, each expected element
   seen or missing; back decisive text with `cua` `getState`. A missing element,
   a blank or wrong capture, or an image you could not open keeps the task open:
   fix and recapture. Image files for `read_image` show the app window only,
   24-bit RGB (no alpha), under 700 KB. DSH re-encodes a larger image with alpha
   to WebP, which llama.cpp cannot load (HTTP 400 "Failed to load image"); the
   `dsh-bundle-webp-to-png` bundle converts it back, and the size rule keeps
   captures from needing it.
4. "When work counts as done" holds, point by point.
5. The full-check script passes (Full check, below).
6. **Fresh verifier:** start a fresh subagent (not a fork: it must not inherit
   the implementation reasoning). Give it only the task's Acceptance, the key
   points it serves with their checks, the diff and how to run the program, and
   the brief: "Prove this task does NOT work. Run the checks yourself; hunt
   stubs, dead branches, mechanisms a later step undoes, flags or paths the
   change skips, key points met only on small or synthetic input, and claims the
   code does not back." Any finding sends the task back to step 1; the verifier
   then checks the fixed parts again. Without subagents, run
   `code-review-and-quality` on the diff with the same brief.
7. Commit (Git).
8. Write the task's **done record** into the progress file: one line per claim
   (each key-point check, each point of "When work counts as done", each
   negative control, the verifier's verdict) with the command run in this close
   and the decisive line of its output. A claim with no command and output from
   this close is not done. Tick the task's checkboxes in the plan and call
   `todo_write` with the whole list: this task `completed`, the next
   `in_progress`. The task is finished only once all three show it.

A **fix after close** (a review finding, a defect found later) runs steps 1–8
again for the task it changes. In step 8 re-check the progress file, the
decision log and the map with a fresh grep: every claim about code the fix
changed or removed is rewritten and committed.

## When work counts as done
Builds, lint, passing tests and "it starts" do NOT mean done: past milestones
passed hundreds of tests with uncalled code, stubs, unconnected screens, dead
buttons, a setup step that never ran and a stale lock from test tooling. Done means:
1. **Wired:** reachable from a real entry point. Name the caller (file + function)
   of every new public function and show a test or the full-check exercising it.
   A public function or intent handler with zero production callers (tests only)
   is a dangling surface: wire it, remove it, or log it as documented legacy.
2. **Verified on the same surface as the change:** GUI through the screen gate,
   CLI by running it with real input, files/sync/network by inspecting the real
   effect, plus every contact point from the map. Show commands, outputs and
   screenshots; your own unit tests alone are not enough.
3. **No stubs:** no TODO/`todo!`/`unimplemented!`/`NotImplemented`/`pass`
   bodies, empty callbacks, constant-only functions, or hardcoded or mocked
   results outside tests. Search for them.
4. **No unused code:** the compiler or linter fails on it, run on the
   production build without test code, so code that only tests call counts as
   unused. Linters cannot see through public exports, so point 1 still applies.
5. **Every behaviour is pinned:** a mutation tool runs on the task's diff (the
   whole project at milestone close) and no mutant survives: replacing a
   function body with a default value, removing a branch or flipping a
   condition must make a test fail. A surviving mutant is a stub, a dead branch
   or an untested mechanism: test it, remove it, or list it in the project's
   exceptions file with its reason.
6. **Reached end to end:** the end-to-end tests alone execute every changed
   production line, measured by coverage, or the line is in the exceptions file.
Points 4–6 are full-check steps; tools per language, the exceptions file and
the baseline for older code are in `HARNESS\docs\testability.md`. A project
without them gets them added. Where a language has no such tool, apply the
negative control (Full check) by hand to each changed function and say so in
the report.

## Full check after every task, full review at every milestone
- The full-check script (see `HARNESS\docs\testability.md`) runs at every task close.
  No app process may be running while it runs.
- A check passes only when it exits 0 AND its output contains its `EXPECT:` text,
  written in the plan as `CHECK: <command>` + `EXPECT: <text only success prints>`.
  GUI acceptance is written as `SCREEN: <screen/state>` + `SHOWS: <what the user
  must see>` and decided by the screen gate.
  Use a manual check only when no command can decide it.
- A check for absence (no stubs, no unused code, no log errors) counts only after
  you saw it fail on a known bad case. A check that cannot fail proves nothing.
  The same **negative control** holds for a regression test and for the test of
  each mechanism a key point relies on: undo the fix or disable the mechanism,
  see the test fail, restore it (confirm with `git diff` that the undo applied).
  A test whose end state also holds without the mechanism does not verify it.
- Check scripts capture the native command's exit code immediately
  (`$LASTEXITCODE` on Windows), before any pipe or filter, and exit with it.
- Nothing is done while any part of the check fails or was skipped.

**Closing a milestone**, in this order, at EVERY milestone end:
1. Check the WHOLE project: full-check script, every CLI command, the unused-code
   check, and every GUI screen and state through the screen gate. Report per
   screen/command.
2. **Review:** a fresh verifier subagent, then a fresh reviewer
   (`requesting-code-review`); without subagents, `code-review-and-quality` on
   the milestone diff. The verifier re-runs the commands of every task's done
   record and checks each claim against the code as it is now; a claim the
   code or the output no longer backs is a finding. Fix every finding and
   review the fixed parts again.
3. Run `improve-codebase-architecture` in milestone-gate mode on the whole
   project; fix every `Strong` and `Worth exploring` finding that serves the key
   points, whatever the effort, and repeat until a run finds none (`Speculative`
   ones are logged with the reason to defer them).
4. Update `<slug>-map.md` to the code as it now is and hard-proof it: every
   contact point re-checked with a fresh grep/read, in agreement with the
   architecture findings; a map that disagrees is fixed or logged.
5. Reconcile every prior plan's checkboxes (tick, strike or move to Known gaps).
6. Merge (Git).
7. Write the milestone report into the progress file (Reporting progress), and
   a lesson into `HARNESS\docs\lessons.md` only if the milestone taught something new
   (Improving the harness).
8. Rebuild the todo list for the next milestone and continue with it.

## Git
- Start each milestone on a clean tree: commit leftovers on their own as
  "Leftover changes before <milestone>" and log it.
- Commit after every task whose full check is green; never one megadiff.
- Finished branch: merge locally if the full check passes on the merged result,
  else keep it and log why.
- Never rewrite history, force-push or push without the user asking.
  A pre-approved action in the approved plan counts as the user asking.

## Reporting progress
- Every report ends with **Verified** (ran and saw), **Not verified**, **Known
  gaps/stubs**. "Complete" only when the last two are empty. Milestone reports go
  into the progress file.
- An honest "not done, because X" beats a wrong "done". An impossible goal is
  marked **abandoned** with its reason in Known gaps and the progress file; never
  dropped or reworded away.
- Right before writing a report, re-run the checks and re-measure every number
  (verify before you trust); never copy earlier output.
- Final report (plan done, or only abandoned tasks left): key-point conflicts
  first, then what was built, the three lists, every abandoned task with its
  reason, and the logged decisions the user should review.

## Improving the harness
The harness is the git repository HARNESS: the rules in `rules\AGENTS.md`,
`docs\`, `scripts\`, the `dsh-bundle-*` bundle and `skills\` (linked as
`~/.dsh/skills`). DSH loads the rules from `~/.dsh/AGENTS.md`, a copy that
`HARNESS\scripts\sync-rules.ps1` writes: after editing the rules, run it before
the check. Publishing it is an outward action. Improve it without asking,
through this gate:
1. A lesson goes into `HARNESS\docs\lessons.md` only when it holds **new, generalisable
   knowledge**: a defect a rule or skill should have prevented, which no existing
   rule already covers, stated so it applies beyond this project. Otherwise
   write nothing there; the milestone report says "no new lesson".
2. Edit only from a real failure with evidence. Generalise it (no project names,
   paths or session IDs) and merge it into the rule it belongs to instead of
   adding a new one.
3. One lesson per commit ("harness: <lesson>"), then run `HARNESS\scripts\harness-check.ps1`.
   Without `HARNESS-CHECK OK`, run `git revert --no-edit HEAD` there and note it
   in the lesson. Changes load in the next session.
Limits; only the user changes them, in the planning phase:
- **Never weaken** "Every request starts with a plan", "Autonomy after planning",
  "When work counts as done", "Full check…", the Git rules, the model-server rule
  or this section; stricter is fine.
- Leave `HARNESS\scripts\harness-check.*` unchanged; fix the harness, not the check.
