import fs from 'fs';
import path from 'path';
import { select } from '@inquirer/prompts';
import { getConfig } from '../config.js';
import { detectTargetPaths, selectTargetPaths } from '../adapters/index.js';
import { getTarget, listNames, setTarget, hashDir } from '../lockfile.js';
import { copyDir } from '../copy.js';

export default async function pull(name, { force = false, tool, all = false } = {}) {
  const { library } = getConfig();
  const projectDir = process.cwd();

  const skillNames = getSkillNames(projectDir, name);
  if (skillNames.length === 0) {
    console.log(name ? `skill "${name}" 未在锁文件中找到` : '锁文件为空，没有可同步的 skill');
    return;
  }

  const detectedTargets = detectTargetPaths(projectDir, '');
  let selectedTargets;
  try {
    selectedTargets = await selectTargetPaths(detectedTargets, { tool, all }, select);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  const selectedTools = new Set(selectedTargets.map(target => target.tool));
  const detectedTools = detectedTargets.map(target => target.tool);

  let updated = 0;
  let skipped = 0;

  for (const skillName of skillNames) {
    const sourceDir = path.join(library, skillName);
    if (!fs.existsSync(path.join(sourceDir, 'SKILL.md'))) {
      console.log(`⚠ ${skillName}: 中心库中已不存在，跳过`);
      skipped += selectedTargets.length;
      continue;
    }

    const targets = detectTargetPaths(projectDir, skillName)
      .filter(target => selectedTools.has(target.tool));

    for (const { tool: targetTool, skillDir } of targets) {
      const entry = getTarget(projectDir, skillName, targetTool);
      if (!entry) {
        console.log(`- ${targetTool}: ${skillName} 未在锁文件中记录，跳过`);
        skipped++;
        continue;
      }
      if (entry.link) {
        console.log(`- ${targetTool}: ${skillName} 是软链接，跳过`);
        skipped++;
        continue;
      }
      const hasLocalChange = fs.existsSync(skillDir) && hashDir(skillDir) !== entry.hash;
      if (hasLocalChange && !force) {
        console.log(`⚠ skipped  ${targetTool}: ${skillName} (local modifications, use --force to overwrite)`);
        skipped++;
        continue;
      }
      if (fs.existsSync(skillDir)) fs.rmSync(skillDir, { recursive: true });
      copyDir(sourceDir, skillDir);
      setTarget(
        projectDir,
        skillName,
        targetTool,
        { hash: hashDir(sourceDir), link: false },
        detectedTools
      );
      console.log(`✓ updated  ${targetTool}: ${skillName}`);
      updated++;
    }
  }

  console.log(`\n${updated} updated, ${skipped} skipped`);
}

function getSkillNames(projectDir, name) {
  const names = listNames(projectDir);
  if (name) return names.includes(name) ? [name] : [];
  return names;
}
