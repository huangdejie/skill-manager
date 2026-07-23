## Why

当前 CLI 仅识别 Claude Code 和 OpenCode 的项目级 skill 目录，使用 Codex 的项目无法通过同一套 `add`、`remove`、`pull`、`push` 和 `list --installed` 工作流管理 `.codex/skills`。补齐 Codex 适配可以让“统一管理 AI agent skill”的产品定位覆盖仓库当前实际使用的第三种工具。

## What Changes

- 将 Codex 注册为受支持工具，以 `.codex/` 作为项目检测目录、`.codex/skills/<name>/` 作为 skill 安装目录。
- 让添加、移除、拉取和已安装列表等基于目标检测的操作同时覆盖 Codex。
- 让 `skill push <name>` 能从 Codex skill 目录发现源 skill，并在多个工具中存在不同版本时正确提供来源选择。
- 更新用户文档中的支持矩阵、自动检测与多工具安装说明。
- 为工具注册、检测和多来源解析补充自动化测试，覆盖 Codex 单独存在及与其他工具共存的情况。

## Capabilities

### New Capabilities

- `tool-adapters`: 定义受支持 AI 工具的统一注册、项目检测、安装目标和项目内 skill 来源发现行为，包括 Codex。

### Modified Capabilities

- `skill-distribution`: 扩展项目与中心库之间的分发及同步要求，使复制、链接、拉取和推送工作流覆盖检测到的 Codex skill 目录。

## Impact

- 受影响代码：`src/adapters/index.js`、`src/commands/list.js`、`src/commands/push.js`，以及消费目标检测结果的 `add`、`remove`、`pull` 流程。
- 受影响文档：`README.md` 的支持工具和行为说明。
- 测试：新增 Node.js 自动化测试及相应 `npm test` 配置；不引入运行时依赖。
- 兼容性：现有 Claude Code 和 OpenCode 行为保持不变，无破坏性变更。
