## Why

Projects can enable multiple supported AI tools at once, but project-level commands currently operate on every detected tool and share one lock entry per skill. This makes it difficult to target one tool safely and causes a local change in one tool to block updates for all tools.

## What Changes

- Add `--tool <tool>` and `--all` target-selection options to project-level `add`, `pull`, and `remove` commands.
- Add `--tool <tool>` source selection to `push`.
- Automatically use the only detected target; when several targets exist and no option is supplied, prompt interactively instead of silently operating on all of them.
- Fail with actionable guidance when target selection is required but the prompt is unavailable.
- Track installation state independently for each tool in `.skill-lock.json`.
- Transparently migrate legacy single-entry lock data when it is read in a multi-tool project.
- Update installed-skill output and documentation to make per-tool behavior explicit.

## Capabilities

### New Capabilities

- `tool-target-selection`: Explicit and interactive selection of one or all detected tools for project-level commands.

### Modified Capabilities

- `tool-adapters`: Add canonical command-line identifiers and selection behavior to the shared tool registry.
- `skill-distribution`: Track and synchronize each tool installation independently instead of sharing one state entry per skill.

## Impact

This affects command registration, adapter target resolution, `add`, `pull`, `push`, and `remove`, plus the `.skill-lock.json` schema. Existing lock files remain supported through automatic migration. README command examples and automated command tests will be updated.
