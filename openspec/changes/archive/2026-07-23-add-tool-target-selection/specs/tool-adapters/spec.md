## MODIFIED Requirements

### Requirement: 统一工具注册

系统 SHALL 通过单一共享注册表定义所有受支持工具的规范命令行标识、项目检测目录和 skill 目录，目标检测、目标选择、已安装列表和项目内来源发现 MUST 使用该注册表。

#### Scenario: 各工作流使用相同工具集合

- **WHEN** 一个带有唯一规范标识的工具被加入共享注册表
- **THEN** 目标检测、显式目标选择、已安装 skill 扫描和按名称查找 push 来源均识别该工具，无需在各命令中重复注册

### Requirement: 多工具来源发现

系统 SHALL 从所有已注册工具的 skill 目录中发现 `skill push <name>` 的候选来源。用户指定 `--tool <tool>` 时 MUST 仅使用该工具的候选；未指定时，若多个候选完整目录内容一致则 MUST 自动选取一个，若内容不同则 MUST 向用户展示所有候选工具并使用用户选择的来源。

#### Scenario: 仅 Codex 中存在来源

- **WHEN** `code-review` 仅存在于 `.codex/skills/code-review/`
- **THEN** `skill push code-review` 使用该 Codex 目录作为来源

#### Scenario: 三个工具中的来源内容一致

- **WHEN** Claude Code、OpenCode 和 Codex 中均存在 `code-review` 且完整目录内容一致
- **THEN** `skill push code-review` 不提示来源冲突并使用其中一个候选

#### Scenario: 多个工具中的来源内容不同

- **WHEN** 至少两个工具中的 `code-review` 完整目录内容不同
- **THEN** `skill push code-review` 展示所有候选工具供用户选择，并推送所选目录

#### Scenario: 显式选择 push 来源

- **WHEN** Claude Code 和 Codex 中均存在 `code-review` 且用户执行 `skill push code-review --tool codex`
- **THEN** 系统使用 Codex 候选，不比较或提示其他工具来源
