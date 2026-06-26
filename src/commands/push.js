import fs from 'fs';
import path from 'path';
import { confirm, input, select } from '@inquirer/prompts';
import { getConfig } from '../config.js';
import { readSkill, validateSkill, writeSkill } from '../skill.js';

const TOOL_DIRS = ['.claude/skills', '.opencode/skills'];

export default async function push(nameOrPath) {
  const projectDir = process.cwd();
  const sourceDir = await resolveSource(nameOrPath, projectDir);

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

  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(path.join(sourceDir, 'SKILL.md'), path.join(destDir, 'SKILL.md'));
  console.log(`✓ "${skill.data.name}" 已推入中心库`);
}

async function resolveSource(nameOrPath, projectDir) {
  if (nameOrPath.startsWith('.') || nameOrPath.startsWith('/')) {
    const resolved = path.resolve(nameOrPath);
    return fs.existsSync(resolved) ? resolved : null;
  }

  const candidates = TOOL_DIRS
    .map(d => path.join(projectDir, d, nameOrPath))
    .filter(d => fs.existsSync(d));

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  const [a, b] = candidates;
  const contentA = fs.readFileSync(path.join(a, 'SKILL.md'), 'utf-8');
  const contentB = fs.readFileSync(path.join(b, 'SKILL.md'), 'utf-8');
  if (contentA === contentB) return a;

  // 内容不同，让用户选择
  let chosen;
  try {
    chosen = await select({
      message: `两个工具目录中的 "${nameOrPath}" 内容不同，使用哪个？`,
      choices: TOOL_DIRS.map((d, i) => ({ name: d, value: candidates[i] })),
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
