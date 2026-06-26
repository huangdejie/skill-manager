import path from 'path';
import { getConfig } from '../config.js';
import { readSkill } from '../skill.js';

export default async function info(name) {
  const { library } = getConfig();
  const skillDir = path.join(library, name);
  const skill = readSkill(skillDir);

  if (!skill) {
    console.error(`skill "${name}" 不存在`);
    process.exit(1);
  }

  const { data, content } = skill;
  console.log(`name:        ${data.name || '-'}`);
  console.log(`description: ${data.description || '-'}`);
  console.log(`tags:        ${data.tags ? [].concat(data.tags).join(', ') : '-'}`);
  console.log('');
  console.log(content.trim());
}
