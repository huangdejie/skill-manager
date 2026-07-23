# fix-skill-distribution

## Why

当前 skill 在中心库与项目之间分发时（`push` / `add` / `sync`），只搬运 `SKILL.md` 单个文件，skill 目录里的其他文件（脚本、参考文档、模板等）全部丢失。同时 `sync` 命令名暗示双向同步，与其实际的"中心库 → 本地"单向语义不符，容易误用。

## What Changes

- **整目录分发**：`push` / `add` / `sync` 均改为完整复制 skill 目录，而非仅 `SKILL.md`
- **目录指纹**：lock 文件中的 hash 从"SKILL.md 单文件 hash"改为"目录指纹"（递归所有文件的相对路径 + 内容计算）
- **改名 sync → pull**（**BREAKING**）：删除 `sync` 命令，新增 `pull` 命令，语义不变（中心库 → 本地），不留别名
- **镜像覆盖语义**：`pull --force` 时先删除本地 skill 目录，再从中心库完整复制（与 `push` 覆盖中心库的现有语义一致）
- **本地改动检测扩宽**：本地目录与中心库存在任何文件差异（修改/新增/删除）即视为"本地有改动"，`pull` 跳过并提示
- **临时文件排除**：分发复制时排除 `.DS_Store`、`Thumbs.db`、`.git/`、`node_modules/`、`__pycache__/`、`*.pyc`、`*.pyo`、`*.swp`、`*~`

## Capabilities

### New Capabilities

- `skill-distribution`: skill 在中心库与项目之间的分发行为——整目录复制、目录指纹、push/add/pull 三个命令的同步语义、改动检测与覆盖规则、临时文件排除

### Modified Capabilities

（无——`openspec/specs/` 当前为空，无既有 spec 需要修改）

## Impact

- **代码**：`src/commands/push.js`、`src/commands/add.js`、`src/commands/sync.js`（改名 `pull.js`）、`src/lockfile.js`（新增目录 hash）、`src/index.js`（命令注册）
- **CLI 接口**：`sync` 命令移除，`pull` 命令新增（BREAKING）
- **数据**：`.skill-lock.json` 中 hash 字段的算法变更，不做迁移（无真实使用负担，旧 hash 会在下次 add/pull 时自然重算）
- **文档**：`CLAUDE.md`、`specs/01-需求调研/skill-manager需求.md` 中的命令说明
