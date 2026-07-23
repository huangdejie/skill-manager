import fs from 'fs';
import path from 'path';

export const TOOLS = Object.freeze([
  Object.freeze({ name: 'claude-code', detect: '.claude', skillsDir: '.claude/skills' }),
  Object.freeze({ name: 'opencode', detect: '.opencode', skillsDir: '.opencode/skills' }),
  Object.freeze({ name: 'codex', detect: '.codex', skillsDir: '.codex/skills' }),
]);

export function detectTargetPaths(projectDir, skillName) {
  return TOOLS
    .filter(tool => fs.existsSync(path.join(projectDir, tool.detect)))
    .map(tool => ({
      tool: tool.name,
      skillDir: path.join(projectDir, tool.skillsDir, skillName),
    }));
}

export async function selectTargetPaths(targets, { tool, all } = {}, chooseTarget) {
  if (tool && all) {
    throw new Error('不能同时使用 --tool 和 --all');
  }
  if (targets.length === 0) {
    throw new Error('当前项目未检测到支持的工具目录（.claude/、.opencode/ 或 .codex/）');
  }
  if (tool) {
    const target = targets.find(candidate => candidate.tool === tool);
    if (!target) {
      throw new Error(`工具 "${tool}" 未检测到；当前可用：${targets.map(target => target.tool).join(', ')}`);
    }
    return [target];
  }
  if (all || targets.length === 1) return targets;

  if (!chooseTarget) {
    throw new Error('检测到多个工具，请使用 --tool <tool> 或 --all');
  }

  let selected;
  try {
    selected = await chooseTarget({
      message: '检测到多个工具，请选择目标：',
      choices: [
        ...targets.map(target => ({ name: target.tool, value: target.tool })),
        { name: '全部工具', value: '__all__' },
      ],
    });
  } catch {
    throw new Error('已取消，未修改任何 skill');
  }

  return selected === '__all__'
    ? targets
    : targets.filter(target => target.tool === selected);
}
