import fs from 'fs';
import path from 'path';
import { confirm } from '@inquirer/prompts';
import { getConfig } from '../config.js';
import { readSkill } from '../skill.js';

export default async function del(name) {
  const { library } = getConfig();
  const skillDir = path.join(library, name);

  if (!fs.existsSync(skillDir)) {
    console.error(`skill "${name}" 在中心库中不存在`);
    process.exit(1);
  }

  const skill = readSkill(skillDir);
  const description = skill?.data?.description ?? '-';

  console.log(`name:        ${name}`);
  console.log(`description: ${description}`);

  let yes = false;
  try {
    yes = await confirm({ message: '确认从中心库删除？', default: false });
  } catch {
    yes = false;
  }

  if (!yes) {
    console.log('已取消');
    return;
  }

  fs.rmSync(skillDir, { recursive: true });
  console.log(`✓ "${name}" 已从中心库删除`);
}
