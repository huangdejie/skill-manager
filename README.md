# Skill Manager

本地 CLI 工具，统一管理 AI agent skill（提示词/指令文件），按需加载到各项目中。

## 背景

使用 Claude Code、OpenCode、Codex 等 AI 工具时，每个项目都需要维护一套 skill 文件。Skill Manager 提供一个中心库，让你一次管理、按需分发。

## 安装

### 方式一：从 GitHub 直接安装（推荐）

```bash
npm install -g https://github.com/huangdejie/skill-manager.git
```

安装完成后，`skill` 命令即可全局使用。

### 方式二：开发模式安装

```bash
git clone https://github.com/huangdejie/skill-manager.git
cd skill-manager
npm install
npm link
```

此方式适合需要修改代码或频繁调试的开发场景。

### 卸载

```bash
npm uninstall -g skill-manager
```

## 快速开始

**1. 指定中心库路径（首次使用）**

```bash
skill init --library ~/Documents/skills
```

**2. 查看中心库所有 skill**

```bash
skill list
```

**3. 将 skill 添加到当前项目**

```bash
skill add schema-query
```

**4. 更新到中心库最新版本**

```bash
skill pull
```

---

## 命令一览

### 初始化

```bash
skill init --library <path>   # 设置中心库路径，重复运行可修改
```

### 查看

```bash
skill list                    # 列出中心库所有 skill
skill list --tag database     # 按标签筛选
skill list --installed        # 列出当前项目已安装的 skill
skill info <name>             # 查看某个 skill 的详情
```

### 项目操作

```bash
skill add <name>              # 复制 skill 到当前项目
skill add <name> --link       # 以软链接方式安装（始终跟随中心库最新版本）
skill remove <name>           # 从当前项目移除 skill
skill pull                    # 更新所有已安装 skill 到中心库最新版本
skill pull <name>             # 只更新指定 skill
skill pull --force            # 强制覆盖（含本地有改动的）
```

### 库管理

```bash
skill push <name>             # 将项目内的 skill 推入中心库
skill push ./path/to/skill    # 从指定路径推入
skill delete <name>           # 从中心库删除 skill
```

---

## Skill 格式

每个 skill 是一个目录，必须有 `SKILL.md`（元数据写在 frontmatter 里），可附带脚本、模板等其他文件，`add` / `push` / `pull` 都会完整复制整个目录：

```
my-skill/
├── SKILL.md
├── scripts/
│   └── run.sh
└── templates/
    └── example.md
```

复制时自动排除临时文件：`.DS_Store`、`Thumbs.db`、`.git/`、`node_modules/`、`__pycache__/`、`*.pyc`、`*.pyo`、`*.swp`、`*~`。

```markdown
---
name: my-skill          # 必填
description: 说明文字    # 必填
tags: [tag1, tag2]      # 可选
---

Skill 正文内容（prompt/指令）...
```

---

## 支持的工具

`skill add` 时自动检测当前项目中存在哪些工具目录，无需手动指定：

| 工具 | 检测目录 | 安装路径 |
|------|---------|---------|
| Claude Code | `.claude/` | `.claude/skills/<name>/` |
| OpenCode | `.opencode/` | `.opencode/skills/<name>/` |
| Codex | `.codex/` | `.codex/skills/<name>/` |

这里管理的是项目级 skill；只有项目根目录中存在对应工具目录时，才会向该工具分发。多个工具同时存在时，skill 会同时安装到所有检测到的路径。例如 `.claude/`、`.opencode/` 和 `.codex/` 都存在时，将同时安装三份。

---

## 复制 vs 软链接

| | 复制（默认）| 软链接（`--link`）|
|--|------------|-----------------|
| 安装方式 | `skill add <name>` | `skill add <name> --link` |
| 中心库更新后 | 需要 `skill pull` | 自动生效 |
| 项目可独立分享 | ✓ | ✗（依赖本机库路径）|

---

## 冲突处理

**skill pull 检测本地改动：**

安装时会在项目根目录生成 `.skill-lock.json`，记录每个 skill 的内容哈希。pull 时对比哈希判断是否有本地改动：

```
✓ updated  code-review
⚠ skipped  schema-query (local modifications, use --force to overwrite)
```

软链接安装的 skill 始终跟随中心库，pull 时自动跳过；中心库中已删除的 skill 也会跳过并提示。

**skill add / push / delete 遇到已存在内容时，均会提示确认后再执行。**

---

## 推荐中心库位置

中心库是普通目录，建议放在 Obsidian 笔记或 iCloud 中，方便直接用编辑器管理 skill 内容：

```bash
skill init --library ~/Documents/obsidian/skills
```

---

## 迁移已有 skill

将现有项目里的 skill 批量推入中心库：

```bash
cd ~/code/some-project
skill push grill-me
skill push code-review
```
