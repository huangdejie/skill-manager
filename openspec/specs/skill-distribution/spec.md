# skill-distribution Specification

## Purpose

定义 skill 在中心库（library）与项目之间分发与同步的行为：整目录复制、目录指纹、pull 命令、镜像覆盖语义以及临时文件排除规则。

## Requirements

### Requirement: 整目录分发

`push`、`add`、`pull` 三个命令在复制安装时 SHALL 搬运完整的 skill 目录（全部文件与子目录），而非仅 `SKILL.md`。软链接安装（`add --link`）保持链接整个目录的现有行为。

#### Scenario: push 推送含辅助文件的 skill

- **WHEN** 用户在项目中执行 `skill push my-skill`，且 `my-skill/` 目录除 `SKILL.md` 外还包含 `scripts/run.sh` 和 `reference.md`
- **THEN** 中心库 `my-skill/` 目录包含 `SKILL.md`、`scripts/run.sh`、`reference.md` 的完整副本

#### Scenario: add 复制安装含辅助文件的 skill

- **WHEN** 用户执行 `skill add my-skill`（不带 `--link`），且中心库 `my-skill/` 包含子目录与辅助文件
- **THEN** 项目工具目录下的 `my-skill/` 包含中心库全部文件（排除规则适用的文件除外）

#### Scenario: pull 更新含辅助文件的 skill

- **WHEN** 中心库 `my-skill/` 相比本地副本新增或修改了辅助文件，且本地无任何改动
- **THEN** `skill pull` 将本地目录更新为与中心库一致，包括全部辅助文件

### Requirement: 目录指纹

系统 SHALL 以"目录指纹"代表一个 skill 目录的完整内容状态，用于 `.skill-lock.json` 的 `hash` 字段。指纹 MUST 满足：任一文件的内容修改、新增、删除或重命名都会改变指纹；相同文件集产生相同指纹（与遍历顺序无关）。计算指纹时 MUST 应用与复制相同的临时文件排除规则。

#### Scenario: 修改任意文件改变指纹

- **WHEN** skill 目录中任一文件（不限于 `SKILL.md`）被修改
- **THEN** 重新计算的目录指纹与修改前不同

#### Scenario: 新增或删除文件改变指纹

- **WHEN** skill 目录中新增或删除任一文件（即使 `SKILL.md` 未变）
- **THEN** 重新计算的目录指纹与之前不同

#### Scenario: 排除文件不影响指纹

- **WHEN** skill 目录中新增 `.DS_Store` 或其他被排除的临时文件
- **THEN** 目录指纹保持不变

### Requirement: pull 命令

系统 SHALL 提供 `skill pull [name] [--force]` 命令，将已安装的复制版 skill 从中心库更新到最新版本（中心库 → 本地单向）。不带 `name` 时 MUST 处理锁文件中所有 skill；软链接安装的 skill MUST 跳过。

#### Scenario: 本地无改动时自动更新

- **WHEN** 本地 skill 目录指纹与锁文件记录一致
- **THEN** `skill pull` 用中心库版本更新本地目录，并将新指纹写入锁文件

#### Scenario: 本地有改动时跳过

- **WHEN** 本地 skill 目录指纹与锁文件记录不一致，且未指定 `--force`
- **THEN** `skill pull` 跳过该 skill，并提示存在本地改动、可使用 `--force` 覆盖

#### Scenario: 中心库中已不存在

- **WHEN** 锁文件中的 skill 在中心库已不存在
- **THEN** `skill pull` 跳过该 skill 并给出警告

### Requirement: 镜像覆盖语义

`pull` 执行更新时（无论是否 `--force`）SHALL 采用镜像语义：先删除本地 skill 目录，再从中心库完整复制，使本地内容与中心库严格一致（排除规则适用的文件除外）。`push` 覆盖中心库已有 skill 时 MUST 保持同样的镜像语义（确认后先删再复制）。

#### Scenario: force 覆盖放弃本地改动

- **WHEN** 本地 skill 有改动，用户执行 `skill pull <name> --force`
- **THEN** 本地目录被完全替换为中心库版本，包括删除中心库不存在的本地文件

#### Scenario: 中心库删除的文件同步删除

- **WHEN** 中心库新版本中删除了某文件，本地无改动，用户执行 `skill pull`
- **THEN** 更新后本地目录中该文件不存在

### Requirement: 临时文件排除

复制（`push` / `add` / `pull`）与目录指纹计算 SHALL 统一排除以下文件：`.DS_Store`、`Thumbs.db`、`.git/`、`node_modules/`、`__pycache__/`、`*.pyc`、`*.pyo`、`*.swp`、`*~`。排除规则 MUST 在复制与指纹计算两处保持一致。

#### Scenario: 复制时跳过临时文件

- **WHEN** 源 skill 目录包含 `.DS_Store` 和 `node_modules/`
- **THEN** 复制后的目标目录不包含这些文件

### Requirement: sync 命令移除

`skill sync` 命令 SHALL 被移除并由 `skill pull` 替代，MUST NOT 保留 `sync` 作为别名。

#### Scenario: 执行已移除的 sync 命令

- **WHEN** 用户执行 `skill sync`
- **THEN** CLI 提示未知命令，并在帮助信息中仅列出 `pull`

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
