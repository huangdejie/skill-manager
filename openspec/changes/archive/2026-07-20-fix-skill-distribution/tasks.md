# Tasks: fix-skill-distribution

## 1. 共享辅助层

- [x] 1.1 新建 `src/copy.js`：实现 `shouldExclude(relativePath)` 和 `copyDir(src, dest)`（递归复制，应用排除规则）：实现 `shouldExclude(relativePath)`（排除清单：`.DS_Store`、`Thumbs.db`、`.git/`、`node_modules/`、`__pycache__/`、`*.pyc`、`*.pyo`、`*.swp`、`*~`）和 `copyDir(src, dest)`（递归复制，应用排除规则）
- [x] 1.2 `src/lockfile.js` 新增 `hashDir(dirPath)`

## 2. push 整目录化

- [x] 2.1 `src/commands/push.js`：覆盖确认后改为 `copyDir(sourceDir, destDir)` 替代仅复制 `SKILL.md`；注意 `ensureFrontmatter` 回写 `SKILL.md` 后再复制

## 3. add 整目录化

- [x] 3.1 `src/commands/add.js`：复制安装分支改为 `copyDir(sourceDir, skillDir)`；lock 写入改用 `hashDir(sourceDir)`

## 4. sync → pull

- [x] 4.1 `src/commands/sync.js` 改名 `src/commands/pull.js`，命令函数更名
- [x] 4.2 `pull.js` 改动检测：`hashDir(skillDir)` 与 lock 中 hash 比较（本地目录不存在视为无改动）
- [x] 4.3 `pull.js` 镜像覆盖：更新时先 `rm -rf` 本地 skill 目录，再 `copyDir(library/name, skillDir)`，lock 写入新 `hashDir` 指纹
- [x] 4.4 `src/index.js`：注册 `pull [name] [--force]`，移除 `sync` 注册；更新 help 文案

## 5. 文档

- [x] 5.1 `CLAUDE.md`：命令列表 sync→pull，`.skill-lock.json` 说明中 hash 改为目录指纹
- [x] 5.2 `specs/01-需求调研/skill-manager需求.md`：sync 相关段落改为 pull，补充整目录分发与排除规则说明
- [x] 5.3 `specs/03-skill推送不完整/01-requirements.md` 标记为已解决（或删除，由本次 change 取代）

## 6. 验证

- [x] 6.1 手工端到端验证：构造含子目录/辅助文件的 skill，走完 `push` → `add` → 中心库修改 → `pull` 全流程，确认辅助文件完整流转
- [x] 6.2 验证改动检测：本地新增/修改/删除文件后 `pull` 跳过；`pull --force` 镜像覆盖（本地多余文件被删除）
- [x] 6.3 验证排除规则：源目录放入 `.DS_Store` / `node_modules/`，确认不复制、不影响指纹
- [x] 6.4 验证 `skill sync` 提示未知命令，`skill pull --help` 正常
