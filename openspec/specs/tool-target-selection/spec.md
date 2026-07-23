# tool-target-selection Specification

## Purpose

定义多工具项目中项目级命令的显式、全选与交互式目标选择行为，统一 `add`、`pull`、`remove` 和 `push` 的目标解析规则，避免命令在未确认时修改多个工具目录，并保证非交互环境能够通过明确参数安全执行。

## Requirements

### Requirement: Explicit project tool selection

Project-level `add`, `pull`, and `remove` commands SHALL accept `--tool <tool>` to operate on exactly one detected tool and `--all` to operate on all detected tools. The options MUST be mutually exclusive, and an invalid or undetected tool MUST fail before changing project skill files.

#### Scenario: Select Codex explicitly

- **WHEN** Claude Code and Codex are detected and the user runs `skill add code-review --tool codex`
- **THEN** the skill is installed only in `.codex/skills/code-review/`

#### Scenario: Select all tools explicitly

- **WHEN** Claude Code and Codex are detected and the user runs `skill pull code-review --all`
- **THEN** the command evaluates and updates both tool installations independently

#### Scenario: Conflicting selection options

- **WHEN** the user supplies both `--tool codex` and `--all`
- **THEN** the command fails without changing any skill directory

#### Scenario: Undetected selected tool

- **WHEN** only Codex is detected and the user supplies `--tool claude-code`
- **THEN** the command fails and reports the detected tool identifiers

### Requirement: Implicit and interactive project tool selection

When no selection option is supplied, a project-level command SHALL automatically select the sole detected tool. If multiple tools are detected, it MUST prompt the user to select one tool or all tools before making changes. If the prompt cannot complete, the command MUST stop without changing skill directories.

#### Scenario: Sole tool is automatic

- **WHEN** only Codex is detected and the user runs `skill add code-review`
- **THEN** Codex is selected without a target-selection prompt

#### Scenario: Multiple tools prompt

- **WHEN** Claude Code and Codex are detected and the user runs `skill remove code-review`
- **THEN** the command prompts for Claude Code, Codex, or all detected tools

#### Scenario: Selection prompt cancelled

- **WHEN** multiple tools are detected and the target-selection prompt is cancelled
- **THEN** the command stops without modifying any tool installation

### Requirement: Explicit push source

`skill push <name>` SHALL accept `--tool <tool>` to select the source from exactly one registered and detected tool. An explicit filesystem path MUST continue to identify its source directly.

#### Scenario: Push from Codex explicitly

- **WHEN** the same skill exists in Claude Code and Codex and the user runs `skill push code-review --tool codex`
- **THEN** the source is `.codex/skills/code-review/` without a source-selection prompt

#### Scenario: Explicit path bypasses tool selection

- **WHEN** the user runs `skill push .codex/skills/code-review`
- **THEN** that directory is used directly as the source
