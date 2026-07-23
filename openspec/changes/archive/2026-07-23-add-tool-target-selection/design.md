## Context

The shared tool registry detects Claude Code, OpenCode, and Codex. `add`, `pull`, and `remove` currently expand that detection into every target, while `.skill-lock.json` stores only one `{ hash, link }` entry per skill. `push` is the only command that resolves ambiguity, and it does so only when candidate contents differ.

The CLI must remain scriptable, avoid silently mutating multiple installations, and continue reading lock files written by version 1.0.0.

## Goals / Non-Goals

**Goals:**

- Give every project-mutating command a consistent way to select one detected tool or all detected tools.
- Keep the convenient zero-option path when exactly one tool is detected.
- Isolate hashes and link state per tool so one installation cannot block another.
- Read and migrate legacy lock entries without a manual migration command.
- Keep explicit filesystem paths for `push` working unchanged.

**Non-Goals:**

- Supporting user-global tool skill directories.
- Synchronizing changes directly between tool directories.
- Installing a skill into a tool whose detection directory is absent.
- Changing the center-library configuration format.

## Decisions

### Centralize target selection in the adapter module

The adapter registry will expose canonical IDs and a resolver that accepts detected targets plus `{ tool, all }`. A supplied `--tool` selects exactly one detected target, `--all` selects all targets, and mutually exclusive options are rejected. With no option, one detected target is returned automatically; multiple targets invoke an injected interactive selector that includes each tool and an “all” choice.

Centralizing this avoids slightly different selection rules in each command. Fixed priority was rejected because it makes destructive behavior depend on registry ordering.

### Use canonical tool IDs on the command line

The accepted values are `claude-code`, `opencode`, and `codex`, matching lock-file keys and existing output. Invalid or currently undetected tools produce an error listing detected values.

### Store lock state under per-tool targets

New entries use:

```json
{
  "skill-name": {
    "targets": {
      "claude-code": { "hash": "...", "link": false },
      "codex": { "hash": "...", "link": false }
    }
  }
}
```

Lockfile helpers will get, set, and remove a specific tool entry. Removing the last target removes the skill entry.

Legacy `{ hash, link }` entries are interpreted as state for every detected installation involved in the current operation. The first successful per-tool write expands the legacy state to target entries for all detected tools, then updates the selected target. This preserves local-modification protection during migration.

### Pull evaluates and reports each selected target independently

For each locked skill and selected tool, `pull` checks link state, existence, and local directory hash separately. A modification in Codex therefore cannot block Claude Code. Summary counts represent target updates and skips, and messages include the tool ID.

### Push uses the same explicit selector but does not write lock state

`push <name> --tool <id>` restricts source discovery to the selected tool. `--all` is not offered because a push has exactly one source. Without `--tool`, identical candidates remain safe to auto-select; differing candidates retain the interactive source prompt. An explicit path continues to bypass tool discovery.

## Risks / Trade-offs

- **Breaking default for multi-tool `add`, `pull`, and `remove`** → Interactive selection makes the behavior visible; non-interactive cancellation fails without mutation and documents `--tool`/`--all`.
- **Legacy lock state cannot prove which tools were originally installed** → Expand it only across currently detected tools, matching the old command behavior.
- **Interactive prompting complicates tests** → Keep selection in a pure/injectable adapter helper and test command behavior primarily with explicit flags.
- **Partial success across `--all` targets remains possible** → Update each target's lock state only after its filesystem operation succeeds.
