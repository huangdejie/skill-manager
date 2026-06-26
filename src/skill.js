import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const SKILL_FILE = 'SKILL.md';

export function readSkill(dir) {
  const filePath = path.join(dir, SKILL_FILE);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  return { data, content, filePath };
}

export function validateSkill(data) {
  const errors = [];
  if (!data.name) errors.push('缺少必填字段：name');
  if (!data.description) errors.push('缺少必填字段：description');
  return errors;
}

export function writeSkill(dir, { data, content }) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, SKILL_FILE);
  fs.writeFileSync(filePath, matter.stringify(content, data));
}
