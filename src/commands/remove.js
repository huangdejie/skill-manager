import fs from 'fs';
import { detectTargetPaths } from '../adapters/index.js';
import { remove } from '../lockfile.js';

export default async function removeSkill(name) {
  const projectDir = process.cwd();
  const targets = detectTargetPaths(projectDir, name);

  let removed = false;
  for (const { tool, skillDir } of targets) {
    if (!fs.existsSync(skillDir)) continue;
    fs.rmSync(skillDir, { recursive: true });
    console.log(`✓ ${tool}: 已移除`);
    removed = true;
  }

  if (!removed) {
    console.error(`skill "${name}" 在当前项目中未找到`);
    process.exit(1);
  }

  remove(projectDir, name);
}
