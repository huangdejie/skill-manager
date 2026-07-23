## ADDED Requirements

### Requirement: 向检测到的工具分发 skill

项目级安装、移除和拉取操作 SHALL 覆盖共享工具注册表中当前项目检测到的全部工具，包括 Codex；各工具的复制、软链接、镜像覆盖和本地修改保护语义 MUST 保持一致。

#### Scenario: 添加 skill 到 Codex

- **WHEN** 项目根目录存在 `.codex/`，用户执行 `skill add code-review`
- **THEN** 系统将中心库中的完整 skill 复制到 `.codex/skills/code-review/` 并更新锁文件

#### Scenario: 软链接 skill 到 Codex

- **WHEN** 项目根目录存在 `.codex/`，用户执行 `skill add code-review --link`
- **THEN** `.codex/skills/code-review` 是指向中心库 skill 目录的软链接，锁文件将其记录为链接安装

#### Scenario: 多工具项目同时安装

- **WHEN** 项目根目录同时存在 `.claude/`、`.opencode/` 和 `.codex/`
- **THEN** `skill add code-review` 将 skill 安装到三个工具各自的 skill 目录

#### Scenario: 从 Codex 移除 skill

- **WHEN** `code-review` 已安装在 `.codex/skills/code-review/`，用户执行 `skill remove code-review`
- **THEN** 系统删除 Codex 中的该 skill，并按现有规则更新锁文件

#### Scenario: 拉取更新 Codex skill

- **WHEN** 锁文件记录了复制安装的 `code-review`，项目检测到 Codex，且 Codex 本地副本无改动
- **THEN** `skill pull code-review` 以中心库版本镜像更新 `.codex/skills/code-review/`

### Requirement: 列出 Codex 已安装 skill

`skill list --installed` SHALL 扫描 Codex 的项目级 skill 目录，并在同名 skill 同时存在于多个工具时汇总所有工具标识。

#### Scenario: 仅 Codex 安装

- **WHEN** `.codex/skills/code-review/` 包含有效的 `SKILL.md`
- **THEN** `skill list --installed` 列出 `code-review` 且工具列包含 `codex`

#### Scenario: 三个工具均安装同名 skill

- **WHEN** Claude Code、OpenCode 和 Codex 的 skill 目录均包含有效的 `code-review`
- **THEN** `skill list --installed` 仅显示一条 `code-review` 记录，工具列包含三个工具标识
