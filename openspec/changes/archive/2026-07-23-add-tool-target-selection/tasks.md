## 1. Target resolution

- [x] 1.1 Extend the shared tool adapter registry with reusable explicit and interactive target resolution
- [x] 1.2 Register `--tool` and `--all` options on applicable CLI commands

## 2. Per-tool state and workflows

- [x] 2.1 Refactor lockfile helpers to read legacy entries and manage per-tool target state
- [x] 2.2 Update `add` and `remove` to operate only on resolved targets and maintain their lock entries
- [x] 2.3 Update `pull` to evaluate, update, and report each selected target independently
- [x] 2.4 Update `push` to honor an explicit tool source while retaining path and conflict-selection behavior

## 3. Verification and documentation

- [x] 3.1 Add automated coverage for target resolution, per-tool commands, independent pull protection, and legacy lock migration
- [x] 3.2 Document multi-tool selection, command options, and lock behavior in README
- [x] 3.3 Run the automated test suite and validate the OpenSpec change
