## MODIFIED Requirements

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
