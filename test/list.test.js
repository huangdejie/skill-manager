import path from 'path';
import test from 'node:test';
import assert from 'node:assert/strict';
import list from '../src/commands/list.js';
import { makeTempDir, writeSkill } from './helpers.js';

async function captureInstalledList(projectDir) {
  const originalCwd = process.cwd();
  const originalLog = console.log;
  const output = [];
  process.chdir(projectDir);
  console.log = (...args) => output.push(args.join(' '));
  try {
    await list({ installed: true });
  } finally {
    console.log = originalLog;
    process.chdir(originalCwd);
  }
  return output.join('\n');
}

test('lists a skill installed only for Codex', async () => {
  const projectDir = makeTempDir();
  writeSkill(path.join(projectDir, '.codex/skills/code-review'), 'code-review');

  const output = await captureInstalledList(projectDir);
  assert.match(output, /code-review/);
  assert.match(output, /codex/);
});

test('aggregates the same skill across all registered tools', async () => {
  const projectDir = makeTempDir();
  for (const skillsDir of ['.claude/skills', '.opencode/skills', '.codex/skills']) {
    writeSkill(path.join(projectDir, skillsDir, 'code-review'), 'code-review');
  }

  const output = await captureInstalledList(projectDir);
  assert.equal(output.match(/code-review/g)?.length, 1);
  assert.match(output, /claude-code, opencode, codex/);
});
