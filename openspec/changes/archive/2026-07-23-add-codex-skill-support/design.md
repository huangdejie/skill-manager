## Context

项目目前在三个位置分别维护工具信息：`src/adapters/index.js` 用于安装目标检测，`src/commands/list.js` 用于扫描已安装 skill，`src/commands/push.js` 用于查找可推送来源。三份清单都只包含 Claude Code 与 OpenCode。直接在每处增加 Codex 虽然可工作，但会继续保留工具支持范围容易漂移的问题；同时 `push` 的多来源冲突逻辑只按两个候选实现，加入第三个工具后不能可靠选择来源。

Codex 的仓库级 skill 约定与现有模型兼容：项目存在 `.codex/` 时，可将一个完整 skill 目录放在 `.codex/skills/<name>/`，其中入口仍为 `SKILL.md`。因此无需修改中心库结构、skill 格式或锁文件格式。

## Goals / Non-Goals

**Goals:**

- 将 Codex 纳入所有项目级 skill 管理工作流。
- 用一个共享工具注册表驱动目标检测、已安装扫描和 push 来源解析。
- 让任意数量的工具来源发生内容冲突时都能正确展示并选择。
- 保持 Claude Code、OpenCode、中心库及锁文件的现有行为兼容。
- 用自动化测试覆盖工具注册与关键跨工具场景。

**Non-Goals:**

- 不管理用户级 Codex skill 目录或 Codex 内置系统 skill。
- 不转换不同工具的 skill 内容或 frontmatter。
- 不增加命令行参数来手动选择目标工具。
- 不改变“仅当项目中已存在对应工具检测目录时才安装”的规则。

## Decisions

1. **建立并导出单一工具注册表。** 在适配器模块中定义包含 `name`、`detect`、`skillsDir` 的注册表，并让目标检测、已安装列表与 push 来源查找共享它。相比在三个模块中分别追加常量，这能确保新增工具天然覆盖全部工作流。注册表保持确定性顺序，使输出和交互选项稳定。

2. **Codex 使用仓库级 `.codex` 检测。** 注册项采用 `name: 'codex'`、`detect: '.codex'`、`skillsDir: '.codex/skills'`。这与现有 Claude Code/OpenCode 的按项目显式启用策略一致，也避免仅因 CLI 在机器上安装就修改无关项目。

3. **将 push 来源解析泛化为候选对象列表。** 每个候选同时携带工具元数据和绝对目录。只有一个候选时直接使用；多个候选的完整目录内容一致时使用第一个；内容不同时，将所有候选作为交互选项，而不是解构固定的两个路径。内容一致性应使用现有目录指纹能力，确保辅助文件差异也会触发选择，而不只比较 `SKILL.md`。

4. **测试采用 Node.js 内置测试运行器。** 新增 `test/*.test.js` 并将 `npm test` 接到 `node --test`，避免引入额外开发依赖。共享适配器逻辑做直接单元测试，命令行为使用隔离临时目录进行 smoke/integration 测试。

5. **文档明确项目级范围。** README 支持矩阵新增 Codex，并说明多个被检测工具共存时会同步安装到全部对应路径，避免用户将其误解为全局 Codex skill 管理。

## Risks / Trade-offs

- **[现有模块导入共享注册表后形成意外可变状态]** → 导出冻结的注册表，命令只读取并映射，不在运行时修改。
- **[多个工具中同名 skill 的辅助文件不同但 `SKILL.md` 相同]** → push 使用完整目录指纹比较，并为每个不同来源提供选择。
- **[自动检测会将 skill 安装到用户暂时不想使用的工具]** → 保持现有“检测到的所有工具同时安装”语义；手动目标选择不在本次范围。
- **[新增 Codex 目标改变已有锁文件对应的物理副本数量]** → 锁文件仍按 skill 记录；后续 `add`/`pull` 会依据当前检测到的工具集合操作，不需要迁移。

## Migration Plan

无需数据迁移。发布后，已有项目在存在 `.codex/` 时可重新执行 `skill add <name>`，或对锁文件中的复制版执行 `skill pull`，从而创建 Codex 副本。回滚只需恢复旧版本 CLI；已写入 `.codex/skills` 的目录仍是普通 skill，不会损坏项目。

## Open Questions

无。用户级 Codex skill 管理与显式目标选择可作为后续独立能力评估。
