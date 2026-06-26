import fs from 'fs';
import path from 'path';
import { getConfig } from '../config.js';
import { readSkill } from '../skill.js';

const TOOLS = [
  { name: 'claude-code', skillsDir: '.claude/skills' },
  { name: 'opencode',    skillsDir: '.opencode/skills' },
];

function formatTags(tags) {
  if (!tags || tags.length === 0) return '-';
  return (Array.isArray(tags) ? tags : [tags]).join(', ');
}

const TERM_WIDTH = process.stdout.columns || 120;
const DESC_MAX = Math.max(20, TERM_WIDTH - 60);

function truncate(str, max) {
  return str.length > max ? str.slice(0, max - 1) + '…' : str;
}

function printTable(rows, columns) {
  const widths = columns.map(col => {
    const natural = Math.max(col.label.length, ...rows.map(r => String(r[col.key] ?? '').length));
    return col.key === 'description' ? Math.min(natural, DESC_MAX) : natural;
  });
  const header = columns.map((col, i) => col.label.padEnd(widths[i])).join('  ');
  const divider = widths.map(w => '-'.repeat(w)).join('  ');
  console.log(header);
  console.log(divider);
  rows.forEach(row => {
    console.log(columns.map((col, i) => {
      const val = String(row[col.key] ?? '');
      const cell = col.key === 'description' ? truncate(val, widths[i]) : val;
      return cell.padEnd(widths[i]);
    }).join('  '));
  });
}

export default async function list({ tag, installed }) {
  if (installed) {
    return listInstalled(tag);
  }
  return listLibrary(tag);
}

function listLibrary(tag) {
  const { library } = getConfig();

  if (!fs.existsSync(library)) {
    console.error(`中心库路径不存在：${library}`);
    process.exit(1);
  }

  const dirs = fs.readdirSync(library, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => ({ name: e.name, dir: path.join(library, e.name) }));

  let rows = dirs.flatMap(({ name, dir }) => {
    const skill = readSkill(dir);
    if (!skill) return [];
    return [{ name: skill.data.name || name, description: skill.data.description || '-', tags: formatTags(skill.data.tags) }];
  });

  if (tag) {
    rows = rows.filter(r => r.tags.split(', ').includes(tag));
  }

  if (rows.length === 0) {
    console.log(tag ? `没有找到标签为 "${tag}" 的 skill` : '中心库为空');
    return;
  }

  printTable(rows, [
    { key: 'name',        label: 'NAME' },
    { key: 'description', label: 'DESCRIPTION' },
    { key: 'tags',        label: 'TAGS' },
  ]);
}

function listInstalled(tag) {
  const projectDir = process.cwd();
  const seen = new Set();
  const rows = [];

  for (const tool of TOOLS) {
    const skillsDir = path.join(projectDir, tool.skillsDir);
    if (!fs.existsSync(skillsDir)) continue;

    fs.readdirSync(skillsDir, { withFileTypes: true })
      .filter(e => e.isDirectory() || e.isSymbolicLink())
      .forEach(e => {
        const skill = readSkill(path.join(skillsDir, e.name));
        if (!skill) return;
        const name = skill.data.name || e.name;
        if (seen.has(name)) {
          const existing = rows.find(r => r.name === name);
          if (existing) existing.tool += `, ${tool.name}`;
          return;
        }
        seen.add(name);
        rows.push({
          name,
          description: skill.data.description || '-',
          tags: formatTags(skill.data.tags),
          tool: tool.name,
        });
      });
  }

  const filtered = tag
    ? rows.filter(r => r.tags.split(', ').includes(tag))
    : rows;

  if (filtered.length === 0) {
    console.log(tag ? `没有找到标签为 "${tag}" 的已安装 skill` : '当前项目没有已安装的 skill');
    return;
  }

  printTable(filtered, [
    { key: 'name',        label: 'NAME' },
    { key: 'description', label: 'DESCRIPTION' },
    { key: 'tags',        label: 'TAGS' },
    { key: 'tool',        label: 'TOOL' },
  ]);
}
