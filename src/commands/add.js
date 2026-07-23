import fs from 'fs';
import path from 'path';
import { confirm, select } from '@inquirer/prompts';
import { getConfig } from '../config.js';
import { readSkill } from '../skill.js';
import { detectTargetPaths, selectTargetPaths } from '../adapters/index.js';
import { setTarget, hashDir } from '../lockfile.js';
import { copyDir } from '../copy.js';

export default async function add(name, { link = false, tool, all = false } = {}) {
  const { library } = getConfig();
  const projectDir = process.cwd();

  const sourceDir = path.join(library, name);
  const skill = readSkill(sourceDir);
  if (!skill) {
    console.error(`skill "${name}" 在中心库中不存在`);
    process.exit(1);
  }

  const detectedTargets = detectTargetPaths(projectDir, name);
  let targets;
  try {
    targets = await selectTargetPaths(detectedTargets, { tool, all }, select);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  const detectedTools = detectedTargets.map(target => target.tool);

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
      copyDir(sourceDir, skillDir);
      console.log(`✓ ${tool}: 已复制`);
    }

    const entry = link
      ? { link: true }
      : { hash: hashDir(sourceDir), link: false };
    setTarget(projectDir, name, tool, entry, detectedTools);
  }
}
