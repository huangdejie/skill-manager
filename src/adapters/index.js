import fs from 'fs';
import path from 'path';

export const TOOLS = Object.freeze([
  Object.freeze({ name: 'claude-code', detect: '.claude', skillsDir: '.claude/skills' }),
  Object.freeze({ name: 'opencode', detect: '.opencode', skillsDir: '.opencode/skills' }),
  Object.freeze({ name: 'codex', detect: '.codex', skillsDir: '.codex/skills' }),
]);

export function detectTargetPaths(projectDir, skillName) {
  return TOOLS
    .filter(tool => fs.existsSync(path.join(projectDir, tool.detect)))
    .map(tool => ({
      tool: tool.name,
      skillDir: path.join(projectDir, tool.skillsDir, skillName),
    }));
}
