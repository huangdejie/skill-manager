## 1. 统一工具适配

- [x] 1.1 在适配器模块建立只读共享工具注册表，保留 Claude Code、OpenCode 配置并新增 Codex 的 `.codex` 检测目录与 `.codex/skills` 路径
- [x] 1.2 让目标路径检测使用共享注册表，并为单工具、Codex 未启用及三个工具共存场景添加单元测试

## 2. 接入所有命令工作流

- [x] 2.1 重构 `list --installed` 使用共享注册表，验证 Codex skill 能被列出且跨三个工具的同名 skill 正确聚合
- [x] 2.2 重构 `push <name>` 使用共享注册表发现任意数量的来源，以完整目录指纹判断一致性，并在内容不同时展示全部候选
- [x] 2.3 添加命令级测试，验证 Codex 的复制安装、软链接安装、移除和 pull 镜像更新行为
- [x] 2.4 添加 push 测试，覆盖仅 Codex 来源、三个相同来源和多个不同来源的选择行为

## 3. 测试与文档

- [x] 3.1 配置 Node.js 内置测试运行器，使 `npm test` 执行 `test/*.test.js` 自动化测试
- [x] 3.2 更新 README 支持矩阵和自动检测说明，记录 Codex 项目级路径及多工具同时安装行为
- [x] 3.3 运行 `npm test`、`skill --help` 和隔离临时项目 smoke test，确认成功与失败路径且不影响 Claude Code/OpenCode
