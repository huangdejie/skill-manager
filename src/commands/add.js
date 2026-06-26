import fs from 'fs';
import path from 'path';
import { confirm } from '@inquirer/prompts';
import { getConfig } from '../config.js';
import { readSkill } from '../skill.js';
import { detectTargetPaths } from '../adapters/index.js';
import { set, hashFile } from '../lockfile.js';

export default async function add(name, { link = false } = {}) {
  const { library } = getConfig();
  const projectDir = process.cwd();

  const sourceDir = path.join(library, name);
  const skill = readSkill(sourceDir);
  if (!skill) {
    console.error(`skill "${name}" 在中心库中不存在`);
    process.exit(1);
  }

  const targets = detectTargetPaths(projectDir, name);
  if (targets.length === 0) {
    console.error('当前项目未检测到支持的工具目录（.claude/ 或 .opencode/）');
    process.exit(1);
  }

  for (const { tool, skillDir } of targets) {
    if (fs.existsSync(skillDir)) {
      let yes = false;
      try {
        yes = await confirm({ message: `${tool}: "${name}" 已存在，是否覆盖？`, default: false });
      } catch {
        console.log(`跳过 ${tool}`);
        continue;
      }
      if (!yes) {
        console.log(`跳过 ${tool}`);
        continue;
      }
      fs.rmSync(skillDir, { recursive: true });
    }

    if (link) {
      fs.mkdirSync(path.dirname(skillDir), { recursive: true });
      fs.symlinkSync(sourceDir, skillDir);
      console.log(`✓ ${tool}: 软链接已创建`);
    } else {
      fs.mkdirSync(skillDir, { recursive: true });
      fs.copyFileSync(path.join(sourceDir, 'SKILL.md'), path.join(skillDir, 'SKILL.md'));
      console.log(`✓ ${tool}: 已复制`);
    }
  }

  if (link) {
    set(projectDir, name, { link: true });
  } else {
    const hash = hashFile(path.join(sourceDir, 'SKILL.md'));
    set(projectDir, name, { hash, link: false });
  }
}
