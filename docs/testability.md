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

## Gates against dead and partly implemented code

AGENTS.md ("When work counts as done", points 4–6) requires three gates in the full-check script. The
rules name the gate; the project picks the tool for its language.

| Gate | What fails it | Runs on |
|---|---|---|
| Unused code | a function, type, branch or import the shipped program never uses | production build, test code excluded |
| Mutation | a mutant no test kills: a body replaced by a default value, a branch removed, a condition flipped | the task's diff; the whole project at milestone close |
| End-to-end coverage | a changed production line the end-to-end tests alone never execute | the task's diff |

Example tools (check each one's current documentation before adopting it):

| Language | Mutation | Unused code | Coverage |
|---|---|---|---|
| Rust | cargo-mutants (`--in-diff`, `--test-tool=nextest`) | clippy on the binary targets, `-D dead_code` | cargo-llvm-cov |
| TypeScript/JS | StrykerJS (`--incremental`) | `noUnusedLocals`/`noUnusedParameters`, knip | c8, istanbul |
| Python | mutmut | vulture | coverage.py |
| Java/Kotlin | PIT | IDE inspections, detekt | JaCoCo |
| C#/.NET | Stryker.NET | analyzers IDE0051/IDE0052 as errors | coverlet |
| Go | gremlins, go-mutesting | staticcheck, deadcode | `go test -cover` |
| C/C++ | Mull | `-Wunused`, clang-tidy | gcov, llvm-cov |

Rules for every project:
- **Seen failing first.** Before a gate counts, plant a known bad case and watch it fail: a constant-only
  stub for the mutation gate, an uncalled function for the unused-code gate, a branch the end-to-end
  tests skip for coverage. Record the run in the progress file.
- **Missing tool fails loudly.** The full check checks that each gate's tool is installed and stops with
  an error if not; a skipped gate is a failed gate.
- **Exceptions file** (`quality-exceptions.md` in the project root): one entry per surviving mutant,
  unused item or uncovered line that is correct as it is (a mutant that changes nothing observable,
  code reached only through reflection, registration or a framework hook, GUI drawing code that the
  screen gate covers). Each entry names the code and the reason. The milestone reviewer checks every
  reason; "hard to test" is not one.
- **Baseline for older code** (`quality-baseline.*`): when a gate is added to an existing project, the
  current findings go into a baseline file. Changed code is always gated in full; the baseline may only
  shrink, and a milestone that does not shrink it says why.
- **Time:** the mutation gate runs on the task's diff at task close and on the whole project at milestone
  close; slow suites use the tool's diff or incremental mode, never a skipped gate.
- **No tool for the language:** apply the negative control by hand to each changed function (replace its
  body with a default value, see a test fail, restore it) and list the functions in the progress file.
