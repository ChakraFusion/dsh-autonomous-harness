# Make every program testable from the outside

Read this when setting up a project and whenever a task adds a screen, dialog, action or command
(AGENTS.md points here). Every program must be fully checkable by an agent without a human clicking.

- **GUI programs are also controllable from the CLI/environment:** a way to start the GUI directly in
  any screen/state (e.g. `--state <name>` or an env var), to trigger every user action headlessly (a CLI
  command or scripted input for each button/flow), and to save a screenshot of the window to a file and
  exit (e.g. `--screenshot out.png`). Every screen and dialog must be reachable this way.
- **Debug points:** a debug/verbose log switch that logs the main state changes, entry-point calls,
  errors and file/network effects to a file the agent can read; and a way to dump the current state
  (e.g. `status --json` / `--dump-state`).
- **Hooks run the real lifecycle:** state and screenshot hooks go through public entry points only, and
  start and shut down exactly like a real launch (clean shutdown, cleanup and destructors run, locks and
  temp files released). Test tooling that skips cleanup is a bug source.
- **One full-check script** in the repo (e.g. `scripts/full-check`) that builds, runs all tests, runs the
  unused-code and stub checks, runs every CLI command end to end on a temporary data directory, and
  captures a screenshot of every GUI screen/state. It prints a summary and exits non-zero on any failure.

If a project lacks any of this, building it is the first task (milestone 0) before features. Every task
that adds a screen, action or command adds its hooks, CLI path and full-check steps in the same task.
