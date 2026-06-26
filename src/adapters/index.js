import fs from 'fs';
import path from 'path';

const TOOLS = [
  { name: 'claude-code', detect: '.claude', skillsDir: '.claude/skills' },
  { name: 'opencode',    detect: '.opencode', skillsDir: '.opencode/skills' },
];

export function detectTargetPaths(projectDir, skillName) {
  return TOOLS
    .filter(tool => fs.existsSync(path.join(projectDir, tool.detect)))
    .map(tool => ({
      tool: tool.name,
      skillDir: path.join(projectDir, tool.skillsDir, skillName),
    }));
}
