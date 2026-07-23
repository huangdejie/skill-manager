# tool-adapters Specification

## Purpose

定义受支持 AI 工具的统一注册、项目检测、skill 目标路径和项目内 push 来源发现行为，确保安装、列表与推送工作流基于同一工具集合，并能一致地扩展新工具。

## Requirements

### Requirement: 统一工具注册

系统 SHALL 通过单一共享注册表定义所有受支持工具的标识、项目检测目录和 skill 目录，目标检测、已安装列表和项目内来源发现 MUST 使用该注册表。

#### Scenario: 各工作流使用相同工具集合

- **WHEN** 一个工具被加入共享注册表
- **THEN** 目标检测、已安装 skill 扫描和按名称查找 push 来源均识别该工具，无需在各命令中重复注册

### Requirement: Codex 项目检测与目标路径

系统 SHALL 将 Codex 注册为受支持工具；当项目根目录存在 `.codex/` 时 MUST 检测到工具 `codex`，其 skill 目标路径 MUST 为 `.codex/skills/<name>/`。

#### Scenario: 检测 Codex 项目

- **WHEN** 当前项目根目录存在 `.codex/` 且待处理 skill 名为 `code-review`
- **THEN** 目标检测结果包含工具 `codex` 和路径 `.codex/skills/code-review/`

#### Scenario: 未启用 Codex 的项目

- **WHEN** 当前项目根目录不存在 `.codex/`
- **THEN** 目标检测结果不包含 Codex 目标

### Requirement: 多工具来源发现

系统 SHALL 从所有已注册工具的 skill 目录中发现 `skill push <name>` 的候选来源。存在多个候选时，若完整目录内容一致则 MUST 自动选取一个；若完整目录内容不同则 MUST 向用户展示所有候选工具并使用用户选择的来源。

#### Scenario: 仅 Codex 中存在来源

- **WHEN** `code-review` 仅存在于 `.codex/skills/code-review/`
- **THEN** `skill push code-review` 使用该 Codex 目录作为来源

#### Scenario: 三个工具中的来源内容一致

- **WHEN** Claude Code、OpenCode 和 Codex 中均存在 `code-review` 且完整目录内容一致
- **THEN** `skill push code-review` 不提示来源冲突并使用其中一个候选

#### Scenario: 多个工具中的来源内容不同

- **WHEN** 至少两个工具中的 `code-review` 完整目录内容不同
- **THEN** `skill push code-review` 展示所有候选工具供用户选择，并推送所选目录
