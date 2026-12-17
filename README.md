# DSH autonomous harness

Rules and skills that turn [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH)
with a **local model** into an agent you plan with once and then leave alone. Everything gets settled in
planning. After you approve the plan, the agent runs it to the end without asking you anything, checks its
own work on the real entry points (including screenshots of GUI screens), and reports back.

> **Status: experimental.** Every rule here comes from a recorded failure (`docs/lessons.md`), and
> `scripts/harness-check.ps1` validates the setup. A complete unattended run of a whole plan has not been
> verified end to end yet. Tested with DSH 0.3.0-rc.2 and rc.3 on Windows 11 and a local llama.cpp server.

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
   a local merge and a milestone report; a harness lesson only when it taught something new.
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
| `rules/AGENTS.md` | The rules. The installer renders them to `~/.dsh/AGENTS.md`, which DSH loads for **every** project, whatever folder you open. A project's own `AGENTS.md` adds to them. |
| `docs/testability.md` | What a project needs so an agent can check it without a human (CLI control, state hooks, screenshots, one full-check script). |
| `docs/lessons.md` | The failures several rules come from, and the template for new lessons (only new, generalisable knowledge). |
| `dsh-bundle-webp-to-png/` | Converts images DSH re-encodes to WebP back to PNG/JPEG, because llama.cpp cannot load WebP. |
| `skills/` | The skills the rules route to: superpowers (planning, TDD, debugging, review, verification), architecture and domain modelling, security, UI design and more. Linked as `~/.dsh/skills`. Origins and licenses: `NOTICE.md`. |
| `install.ps1` | Sets everything up; see Install. |
| `scripts/grant-folder.ps1` | Gives your account full control of a project folder outside your user folder, which DSH's sandbox needs. |
| `scripts/sync-rules.ps1` | Writes the rules to `~/.dsh/AGENTS.md` again after you (or the agent) edited `rules/AGENTS.md`. |
| `scripts/harness-check.ps1` | Validates the harness: guardrails present, the installed rules up to date, every named skill exists and is clean, the WebP bundle registered. `-SelfTest` proves each check can fail. |

## Requirements

- Windows and the DeepSeek Harness desktop app (tested: 0.3.0-rc.2 and rc.3).
- A local model server with an OpenAI-compatible API, such as llama.cpp's `llama-server`, with **vision** if your
  projects have a GUI (the screen gate reads screenshots). The rules assume one local model, so tasks run one
  after another. On a small GPU, the first turn (about 17k tokens of rules and tools) takes a while; a larger
  batch size (`-ub`) speeds up prompt processing.
- For GUI projects: DSH's computer-use plugin (`@deepseek-ai/dsh-cua`) enabled in the profile.
- git.

## Install

1. Open DSH Desktop once (that creates its profile), then quit it fully, also from the tray.
2. Start your model server.
3. Clone this repository to a **short path**, for example `C:\dsh`. On Windows, a folder path longer than
   about 160 characters makes `git clone` fail with "Filename too long" (unless you first run
   `git config --global core.longpaths true`). Use `git clone`, not a downloaded zip: PowerShell may refuse
   scripts from a zip.

   ```powershell
   git clone https://github.com/ChakraFusion/dsh-autonomous-harness C:\dsh
   ```

4. Run the installer:

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\dsh\install.ps1
   ```

   `-ExecutionPolicy Bypass` applies to this one call only. The installer:
   - refuses to run while DSH is running;
   - gives your account full control of the clone (DSH's sandbox needs it on some drives);
   - finds your model server on 127.0.0.1 (ports 8080, 8000, 1234, 11434, 5000; or pass
     `-ModelServerUrl http://host:port`) and, unless DSH already knows it, adds it the way DSH's own model
     settings do: the server, the model it serves (with image input if it has vision), DSH's default model
     and a key reference (`LLAMACPP_API_KEY`, value `not-needed`) in `~/.dsh/.credentials.yaml`. Each
     changed file is backed up first;
   - writes the rules to `~/.dsh/AGENTS.md` and links `~/.dsh/skills` to the clone's `skills/` (an existing
     file or folder there is only replaced with `-Force`, and then kept as a dated backup);
   - registers the WebP bundle and runs `scripts\harness-check.ps1`, which must print `HARNESS-CHECK OK`.

   It never changes files in the clone: machine values go to `harness.local.json`, which git ignores.
5. A project folder outside your user folder (for example on a second drive) first needs full control for your
   account, or DSH's sandbox fails on the first command there:

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\dsh\scripts\grant-folder.ps1 E:\my-project
   ```

   Folders under your user folder (`%USERPROFILE%`) need nothing.
6. Start DSH and open **any** project folder (or an empty one): in the sidebar, click the folder-plus icon
   next to **Workspaces** ("Add workspace") and choose the folder. Check that the rules loaded: ask the agent
   to quote the first heading of its AGENTS.md. It must answer **"Harness rules"**.
7. Describe what you want, and answer the questions until the plan is approved. Every request to build, change or
   fix something starts with a plan, however small; say "skip planning" if you want it done directly. DSH's
   standard mode is all you need.

## Adapting it

- Edit `rules/AGENTS.md`, then run `scripts\sync-rules.ps1` (DSH may stay open) and `scripts\harness-check.ps1`.
  Keep the guarded headings and phrases (`harness-check` lists them).
- Run `scripts\harness-check.ps1 -SelfTest` after changing the check itself.
- Agent-written changes to the harness go through `docs/lessons.md` and the gate in the rules, "Improving the
  harness".

## Uninstall

Quit DSH fully, also from the tray, then:

```powershell
$dsh = "$env:LOCALAPPDATA\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd"
& $dsh plugin --profile desktop remove @local/dsh-bundle-webp-to-png
Remove-Item "$HOME\.dsh\AGENTS.md"
cmd /c rmdir "%USERPROFILE%\.dsh\skills"
```

Keep this order, and never move or delete `~/.dsh` with a tool that follows links (such as `robocopy /MOVE`)
while the harness is installed: it would empty the clone's folders through the links. `rmdir` deletes only
the link, not the clone's `skills/`. Restore an earlier `AGENTS.md` or skills folder from
its `.bak-*` backup if the installer made one. The model server entry and its key reference stay in DSH (remove them
in DSH's model settings if you want). Then delete the clone.

## License

Original work (rules, docs, scripts): MIT, see `LICENSE`. The skills and the WebP bundle keep their own
licenses: see `NOTICE.md`.
