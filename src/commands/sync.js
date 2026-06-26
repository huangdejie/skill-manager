import fs from 'fs';
import path from 'path';
import { getConfig } from '../config.js';
import { detectTargetPaths } from '../adapters/index.js';
import { get, set, hashFile } from '../lockfile.js';

export default async function sync(name, { force = false } = {}) {
  const { library } = getConfig();
  const projectDir = process.cwd();

  const lockEntries = getLockEntries(projectDir, name);
  if (lockEntries.length === 0) {
    console.log(name ? `skill "${name}" 未在锁文件中找到` : '锁文件为空，没有可同步的 skill');
    return;
  }

  let updated = 0;
  let skipped = 0;

  for (const [skillName, entry] of lockEntries) {
    if (entry.link) {
      console.log(`- ${skillName}: 软链接，跳过`);
      skipped++;
      continue;
    }

    const sourceFile = path.join(library, skillName, 'SKILL.md');
    if (!fs.existsSync(sourceFile)) {
      console.log(`⚠ ${skillName}: 中心库中已不存在，跳过`);
      skipped++;
      continue;
    }

    const targets = detectTargetPaths(projectDir, skillName);
    const hasLocalChange = targets.some(({ skillDir }) => {
      const localFile = path.join(skillDir, 'SKILL.md');
      return fs.existsSync(localFile) && hashFile(localFile) !== entry.hash;
    });

    if (hasLocalChange && !force) {
      console.log(`⚠ skipped  ${skillName} (local modifications, use --force to overwrite)`);
      skipped++;
      continue;
    }

    for (const { skillDir } of targets) {
      if (!fs.existsSync(skillDir)) fs.mkdirSync(skillDir, { recursive: true });
      fs.copyFileSync(sourceFile, path.join(skillDir, 'SKILL.md'));
    }

    const newHash = hashFile(sourceFile);
    set(projectDir, skillName, { hash: newHash, link: false });
    console.log(`✓ updated  ${skillName}`);
    updated++;
  }

  console.log(`\n${updated} updated, ${skipped} skipped`);
}

function getLockEntries(projectDir, name) {
  const lockPath = path.join(projectDir, '.skill-lock.json');
  if (!fs.existsSync(lockPath)) return [];
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf-8'));
  if (name) {
    return lock[name] ? [[name, lock[name]]] : [];
  }
  return Object.entries(lock);
}
