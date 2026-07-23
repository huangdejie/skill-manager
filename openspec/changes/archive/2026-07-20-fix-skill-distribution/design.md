# Design: fix-skill-distribution

## Context

skill-manager 的分发链路（`push` 本地→中心库、`add`/`sync` 中心库→本地）当前以 `SKILL.md` 单文件为单位：`copyFileSync` 只复制该文件，`lockfile.js` 的 `hashFile()` 只对它计算 sha1。软链接安装（`add --link`）链接整个目录所以不受影响——bug 只存在于"复制"链路。

关键现状：

- `src/commands/push.js:44` — 覆盖中心库前先 `rm -rf` 目标目录，再复制单个 `SKILL.md`
- `src/commands/add.js:48` — 复制安装时只复制 `SKILL.md`
- `src/commands/sync.js:27,36,48` — 存在性检查、改动检测、复制全部只看 `SKILL.md`
- `src/lockfile.js:37` — `hashFile(filePath)` 单文件 sha1

工具仅本机使用（`npm link` 分发），无多用户/迁移负担。

## Goals / Non-Goals

**Goals:**

- 三个复制命令（`push` / `add` / `pull`）搬运完整 skill 目录
- lock 的 hash 能代表整个目录内容，用于改动检测
- `pull --force` 采用镜像语义：本地目录完全以中心库为准
- 复制时排除临时/垃圾文件
- 命令命名方向自明：`push`（本地→中心库）/ `pull`（中心库→本地）

**Non-Goals:**

- 不做旧 `.skill-lock.json` 的迁移逻辑（旧 hash 下次 add/pull 时自然重算）
- 不做双向合并、三路 diff、交互式冲突解决
- 不做"批量 push 本地改动"等新命令
- 排除清单不支持用户自定义（先固定写死）

## Decisions

### D1: 目录指纹算法

在 `lockfile.js` 新增 `hashDir(dirPath)`：

1. 递归收集目录下所有文件（应用排除规则，见 D4）
2. 取相对路径，按字典序排序（保证跨平台确定性）
3. 对每个文件计算内容 sha1，拼接 `相对路径 + "\0" + 文件sha1`
4. 对拼接结果整体计算 sha1，作为目录指纹

**为什么**：纯内容 hash 拼接无法区分"文件改名"与"内容互换"；路径参与计算后两种变化都能捕获。排序消除遍历顺序差异。lock 文件格式不变（仍是 `{ hash, link }` 字符串字段），只是 hash 含义变了。

**替代方案**：存储逐文件 hash 映射（`{ "SKILL.md": "...", "scripts/a.sh": "..." }`）——能定位到具体改动的文件，但 lock 格式膨胀且当前没有展示差异明细的需求，放弃。

### D2: 改动检测 = 目录指纹不等

`pull` 时重新计算本地目录指纹，与 lock 中记录比较：不等即"本地有改动"，跳过并提示 `--force`。新增/删除/修改任何文件都会改变指纹，天然覆盖所有情况。

注意对称性：`sync.js` 现状是"本地改动 → 跳过"；中心库版本是否比 lock 新不做判断（直接覆盖）。保持这个语义，只是 hash 换成目录指纹。

### D3: 镜像覆盖

`pull --force` 与 `pull`（无本地改动时）：

1. `rm -rf` 本地 skill 目录
2. 从中心库完整复制（应用排除规则）
3. 重算目录指纹写入 lock

**为什么是镜像而非叠加**：叠加会残留中心库已删除的文件，用户需手动清理；镜像的"误删本地文件"风险由 D2 的改动检测兜底——有本地改动时必须显式 `--force`，等同于用户确认放弃。`push` 覆盖中心库时沿用现有语义（确认后 `rm -rf` 再复制），两边对称。

### D4: 临时文件排除

固定的排除清单，在复制和 hash 计算时统一应用：

```
.DS_Store  Thumbs.db  .git/  node_modules/  __pycache__/
*.pyc  *.pyo  *.swp  *~
```

实现为一个共享的 `shouldExclude(relativePath)` 辅助函数（放在 `lockfile.js` 或新 `src/copy.js`），`push` / `add` / `pull` / `hashDir` 四处复用，保证"复制的文件集"与"参与 hash 的文件集"严格一致——否则 hash 会包含未复制的文件，或反之。

### D5: sync → pull 直接替换，不留别名

`src/commands/sync.js` 改名 `pull.js`，`src/index.js` 注册 `pull [name] [--force]`，删除 `sync` 注册。个人工具无兼容负担，别名只会留历史包袱。文档（CLAUDE.md、需求.md）同步更新。

### D6: 共享的目录复制辅助

新增 `copyDir(src, dest)`（同样放 `src/copy.js`）：递归复制并应用排除规则。三个命令不再各自写 `copyFileSync`。

## Risks / Trade-offs

- [用户本地新增的文件在 `--force` 后被删] → D2 改动检测强制显式 `--force`，且提示文案明确"将完全以中心库为准"
- [`node_modules` 排除误伤故意携带依赖的 skill] → 接受；这种情况应让作者打包成自包含文件，后续如需再开放配置
- [旧 lock 的单文件 hash 与新目录指纹对比必然不等] → 表现等同"本地有改动"，`pull` 会跳过并要求 `--force` 一次，之后自愈；无真实项目在用，可接受
- [大目录递归 hash 的性能] → skill 目录通常极小（几个文件），sha1 开销可忽略

## Migration Plan

无数据迁移。命令层面：用户（仅本人）改用 `pull` 代替 `sync`。回滚 = revert 本变更的代码提交。
