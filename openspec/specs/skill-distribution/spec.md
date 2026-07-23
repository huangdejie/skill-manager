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

系统 SHALL 提供 `skill pull [name] [--force] [--tool <tool> | --all]` 命令，将已安装的复制版 skill 从中心库更新到所选工具（中心库 → 本地单向）。不带 `name` 时 MUST 处理锁文件中所有 skill；每个所选工具的软链接安装 MUST 独立跳过。

#### Scenario: 本地无改动时自动更新

- **WHEN** 所选工具的本地 skill 目录指纹与该工具锁记录一致
- **THEN** `skill pull` 用中心库版本更新该工具目录，并更新该工具的指纹

#### Scenario: 单个工具有本地改动时独立跳过

- **WHEN** Codex 的本地目录指纹与其锁记录不一致、Claude Code 的目录未修改，且用户对全部工具执行未带 `--force` 的 `pull`
- **THEN** `pull` 跳过 Codex 并更新 Claude Code，同时分别报告结果

#### Scenario: 中心库中已不存在

- **WHEN** 锁文件中的 skill 在中心库已不存在
- **THEN** `skill pull` 跳过该 skill 的所选目标并给出警告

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

### Requirement: 向所选工具分发 skill

项目级安装、移除和拉取操作 SHALL 仅覆盖用户显式或交互选择的工具；仅检测到一个工具时 SHALL 自动选择它。各工具的复制、软链接、镜像覆盖和本地修改保护语义 MUST 保持一致且相互独立。

#### Scenario: 添加 skill 到 Codex

- **WHEN** 项目同时检测到 Claude Code 和 Codex，用户执行 `skill add code-review --tool codex`
- **THEN** 系统仅将中心库中的完整 skill 复制到 `.codex/skills/code-review/` 并更新 Codex 锁记录

#### Scenario: 软链接 skill 到全部工具

- **WHEN** 项目检测到多个工具，用户执行 `skill add code-review --link --all`
- **THEN** 每个检测到的工具都创建指向中心库 skill 目录的软链接，并分别记录链接安装

#### Scenario: 从单个工具移除 skill

- **WHEN** `code-review` 同时安装在 Claude Code 和 Codex 中，用户执行 `skill remove code-review --tool codex`
- **THEN** 系统仅删除 Codex 中的 skill 和 Codex 锁记录

#### Scenario: 拉取更新单个工具

- **WHEN** Codex 的锁记录为复制安装且本地副本无改动，用户执行 `skill pull code-review --tool codex`
- **THEN** `pull` 以中心库版本镜像更新 Codex，不修改其他工具目录

### Requirement: 按工具记录安装状态

`.skill-lock.json` SHALL 为每个 skill 按规范工具标识分别记录目录指纹或软链接状态。读取旧版单条 `{ hash, link }` 记录时 MUST 将其作为当前检测到工具的兼容状态，并在后续成功写入时迁移为按工具记录的结构。

#### Scenario: 两个工具拥有独立指纹

- **WHEN** 同一 skill 以复制方式安装到 Claude Code 和 Codex
- **THEN** 锁文件在该 skill 的 `targets` 下分别包含 `claude-code` 和 `codex` 状态

#### Scenario: 移除一个工具状态

- **WHEN** 一个 skill 在两个工具中有锁记录且用户仅从 Codex 移除它
- **THEN** 锁文件删除 Codex 状态并保留 Claude Code 状态

#### Scenario: 迁移旧版锁记录

- **WHEN** 锁文件包含旧版 `{ hash, link }` skill 记录且项目检测到 Claude Code 和 Codex
- **THEN** 两个工具在当前操作中都使用旧状态进行保护，首次成功写入后锁记录转换为 `targets` 结构

### Requirement: 列出 Codex 已安装 skill

`skill list --installed` SHALL 扫描 Codex 的项目级 skill 目录，并在同名 skill 同时存在于多个工具时汇总所有工具标识。

#### Scenario: 仅 Codex 安装

- **WHEN** `.codex/skills/code-review/` 包含有效的 `SKILL.md`
- **THEN** `skill list --installed` 列出 `code-review` 且工具列包含 `codex`

#### Scenario: 三个工具均安装同名 skill

- **WHEN** Claude Code、OpenCode 和 Codex 的 skill 目录均包含有效的 `code-review`
- **THEN** `skill list --installed` 仅显示一条 `code-review` 记录，工具列包含三个工具标识
