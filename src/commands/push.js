import fs from 'fs';
import path from 'path';
import { confirm, input, select } from '@inquirer/prompts';
import { getConfig } from '../config.js';
import { readSkill, validateSkill, writeSkill } from '../skill.js';
import { copyDir } from '../copy.js';
import { TOOLS } from '../adapters/index.js';
import { hashDir } from '../lockfile.js';

export default async function push(nameOrPath, { tool } = {}) {
  const projectDir = process.cwd();
  let sourceDir;
  try {
    sourceDir = await resolveSource(nameOrPath, projectDir, select, tool);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  if (!sourceDir) {
    console.error(`找不到 skill "${nameOrPath}"`);
    process.exit(1);
  }

  let skill = readSkill(sourceDir);
  if (!skill) {
    console.error(`"${sourceDir}" 中没有找到 SKILL.md`);
    process.exit(1);
  }

  skill = await ensureFrontmatter(skill, sourceDir);

  const { library } = getConfig();
  const destDir = path.join(library, skill.data.name);

  if (fs.existsSync(destDir)) {
    let yes;
    try {
      yes = await confirm({ message: `中心库已有 "${skill.data.name}"，是否覆盖？`, default: false });
    } catch {
      yes = false;
    }
    if (!yes) {
      console.log('已取消');
      return;
    }
    fs.rmSync(destDir, { recursive: true });
  }

  copyDir(sourceDir, destDir);
  console.log(`✓ "${skill.data.name}" 已推入中心库`);
}

export async function resolveSource(nameOrPath, projectDir, chooseSource = select, toolName) {
  if (nameOrPath.startsWith('.') || nameOrPath.startsWith('/')) {
    const resolved = path.resolve(nameOrPath);
    return fs.existsSync(resolved) ? resolved : null;
  }

  if (toolName && !TOOLS.some(tool => tool.name === toolName)) {
    throw new Error(`不支持的工具 "${toolName}"；可用：${TOOLS.map(tool => tool.name).join(', ')}`);
  }

  const candidates = TOOLS
    .filter(tool => !toolName || tool.name === toolName)
    .map(tool => ({
      tool,
      sourceDir: path.join(projectDir, tool.skillsDir, nameOrPath),
    }))
    .filter(candidate => fs.existsSync(candidate.sourceDir));

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0].sourceDir;

  const firstHash = hashDir(candidates[0].sourceDir);
  if (candidates.every(candidate => hashDir(candidate.sourceDir) === firstHash)) {
    return candidates[0].sourceDir;
  }

  // 内容不同，让用户选择
  let chosen;
  try {
    chosen = await chooseSource({
      message: `多个工具目录中的 "${nameOrPath}" 内容不同，使用哪个？`,
      choices: candidates.map(candidate => ({
        name: candidate.tool.skillsDir,
        value: candidate.sourceDir,
      })),
    });
  } catch {
    return null;
  }
  return chosen;
}

async function ensureFrontmatter(skill, sourceDir) {
  const errors = validateSkill(skill.data);
  if (errors.length === 0) return skill;

  console.log('SKILL.md 缺少必填字段，请填写：');

  if (!skill.data.name) {
    try {
      skill.data.name = await input({ message: 'name:' });
    } catch {
      console.error('已取消');
      process.exit(1);
    }
  }

  if (!skill.data.description) {
    try {
      skill.data.description = await input({ message: 'description:' });
    } catch {
      console.error('已取消');
      process.exit(1);
    }
  }

  writeSkill(sourceDir, skill);
  return skill;
}
