import fs from 'fs';
import { select } from '@inquirer/prompts';
import { detectTargetPaths, selectTargetPaths } from '../adapters/index.js';
import { removeTarget } from '../lockfile.js';

export default async function removeSkill(name, { tool, all = false } = {}) {
  const projectDir = process.cwd();
  const detectedTargets = detectTargetPaths(projectDir, name);
  let targets;
  try {
    targets = await selectTargetPaths(detectedTargets, { tool, all }, select);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  const detectedTools = detectedTargets.map(target => target.tool);

  let removed = false;
  for (const { tool, skillDir } of targets) {
    if (!fs.existsSync(skillDir)) continue;
    fs.rmSync(skillDir, { recursive: true });
    console.log(`✓ ${tool}: 已移除`);
    removeTarget(projectDir, name, tool, detectedTools);
    removed = true;
  }

  if (!removed) {
    console.error(`skill "${name}" 在当前项目中未找到`);
    process.exit(1);
  }

}
