# DSH autonomous harness

Rules, presets and skills that turn [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH)
with a **local model** into an agent you plan with once and then leave alone. Everything gets settled in
planning. After you approve the plan, the agent runs it to the end without asking you anything, checks its
own work on the real entry points (including screenshots of GUI screens), and reports back.

> **Status: experimental.** Every rule here comes from a recorded failure (`docs/lessons.md`), and
> `scripts/harness-check.ps1` validates the setup. A complete unattended run of a whole plan has not been
> verified end to end yet. Tested with DSH 0.3.0-rc.2 on Windows 11 and a local llama.cpp server.

## How a run works

1. **Planning, with you.** The agent brainstorms and grills you (`brainstorming`, `grill-me`), then writes a
   plan (`writing-plans`) in `docs/plans/<slug>.md` of your project. It is ready for approval only when it
   holds the **key points** (your binding outcomes, K1…Kn), every **contradiction resolved**, **no open
   questions**, what is **delegated** to the agent (the architecture, the "how"), and the **pre-approved
   actions** (deletions, pushes, …) the run may take.
2. **Approval starts a goal.** The agent calls `create_goal`, so DSH resumes it after every turn end
   (output limit, compaction) until the plan is done.
3. **Each task** is a vertical slice closed in a fixed order: end-to-end test through the real entry point,
   improvement passes, the **screen gate** for GUI changes (capture, look at the image, verdict per expected
   element), the done criteria (wired, no stubs, no unused code), the project's full-check script, a
   commit, then the progress file and todo list.
4. **Each milestone** closes with a whole-project check, an architecture review gate, a re-proven code map,
   a local merge, a milestone report and a harness lesson.
5. **Decisions** never deviate from the key points; within them the agent picks by correctness and best
   practice, never by effort, and logs every choice. An action the plan did not pre-approve is never
   taken: its task is abandoned and the run continues.
6. **Final report**: key-point conflicts first, then what was built, Verified / Not verified / Known gaps,
   abandoned tasks and the decisions to review.

The harness also improves itself: a defect a rule should have caught becomes a lesson, the rule is edited,
and `harness-check` must pass or the edit is reverted. The guardrails themselves cannot be weakened by the
agent.

## What is inside

| Path | What it is |
|---|---|
| `AGENTS.md` | The rules. Both presets load it into their agents (`dsh-agent-instructions`). |
| `docs/testability.md` | What a project needs so an agent can check it without a human (CLI control, state hooks, screenshots, one full-check script). |
| `docs/lessons.md` | The failures several rules come from, and the template for new lessons (only new, generalisable knowledge). |
| `dsh-presets-lead/`, `dsh-presets-work/` | Two agent presets: **Lead** (owns the plan, one implementer per milestone, a fresh verifier) and **Work** (hands-on implementer). |
| `dsh-bundle-webp-to-png/` | Converts images DSH re-encodes to WebP back to PNG/JPEG, because llama.cpp cannot load WebP. |
| `skills/` | The skills the rules route to: superpowers (planning, TDD, debugging, review, verification), architecture and domain modelling, security, UI design and more. Origins and licenses: `NOTICE.md`. |
| `scripts/harness-check.ps1` | Validates the harness: guardrails present, every named skill exists and is clean, preset plugins installed, presets compose, bundles registered with the profile. `-SelfTest` proves each check can fail. |

## Requirements

- DeepSeek Harness desktop app (tested: 0.3.0-rc.2), Windows.
- A local model server DSH talks to, with **vision** if your projects have a GUI (the screen gate reads
  screenshots). The rules assume one local model, so tasks run one after another.
- For GUI projects: DSH's computer-use plugin (`@deepseek-ai/dsh-cua`) enabled in the profile.
- git.

## Install

1. Clone this repository as your DSH workspace (or copy its files into the workspace you use). Prefer
   `git clone`: a downloaded zip marks the scripts as coming from the internet, and PowerShell may refuse them.
2. Run the installer from the clone, giving your model server's URL:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install.ps1 -ModelServerUrl http://127.0.0.1:8080
   ```

   `-ExecutionPolicy Bypass` applies to this one call only; it lets the unsigned script run without changing
   your machine's policy.

   It fills the workspace path and the server URL into `AGENTS.md` and the Lead preset, links
   `~/.dsh/skills` to `skills/` (an existing skills folder is only replaced with `-Force`, and then kept as a
   dated backup), and prints the commands that register the presets and the WebP bundle with your DSH profile.
3. Open DSH Desktop once if you never have (that creates its profile), then quit it fully, also from the
   tray. Run the printed commands: each registers one bundle with the profile. Start DSH, then validate:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\harness-check.ps1
   ```

   It must print `HARNESS-CHECK OK`. Then pick the **Lead** or **Work** preset.
4. Start a project with a plan: describe what you want, and answer the questions until the plan is approved.

## Adapting it

- Edit `AGENTS.md` freely, but keep the guarded headings and phrases (`harness-check` lists them).
- Run `scripts\harness-check.ps1` after every change, and `-SelfTest` after changing the check itself.
- Agent-written changes to the harness go through `docs/lessons.md` and the gate in AGENTS.md,
  "Improving the harness".

## Uninstall

1. Quit DSH fully, also from the tray. Remove the three bundles from your profile (this also takes them out
   of `dsh.profile.bundles`):

   ```powershell
   $dsh = "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd"
   & $dsh plugin --profile desktop remove @local/dsh-preset-lead @local/dsh-preset-work @local/dsh-bundle-webp-to-png
   ```

2. Remove the skills link (this deletes only the link, not the repository's `skills/` folder), and restore
   your earlier skills folder if the installer made a backup:

   ```powershell
   cmd /c rmdir "%USERPROFILE%\.dsh\skills"
   ```

3. Delete the clone.

## License

Original work (rules, docs, scripts, presets): MIT, see `LICENSE`. The skills and the WebP bundle keep their
own licenses: see `NOTICE.md`.
