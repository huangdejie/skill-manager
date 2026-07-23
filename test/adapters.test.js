import fs from 'fs';
import path from 'path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, detectTargetPaths } from '../src/adapters/index.js';
import { makeTempDir } from './helpers.js';

test('tool registry is deeply frozen and includes Codex', () => {
  assert.equal(Object.isFrozen(TOOLS), true);
  assert.equal(TOOLS.every(Object.isFrozen), true);
  assert.deepEqual(TOOLS.map(tool => tool.name), ['claude-code', 'opencode', 'codex']);
  assert.deepEqual(TOOLS.at(-1), {
    name: 'codex',
    detect: '.codex',
    skillsDir: '.codex/skills',
  });
});

test('detects Codex as the only tool', () => {
  const projectDir = makeTempDir();
  fs.mkdirSync(path.join(projectDir, '.codex'));

  assert.deepEqual(detectTargetPaths(projectDir, 'code-review'), [{
    tool: 'codex',
    skillDir: path.join(projectDir, '.codex/skills/code-review'),
  }]);
});

test('does not return Codex when .codex is absent', () => {
  const projectDir = makeTempDir();
  fs.mkdirSync(path.join(projectDir, '.claude'));

  assert.deepEqual(detectTargetPaths(projectDir, 'code-review').map(target => target.tool), [
    'claude-code',
  ]);
});

test('detects all three tools in stable order', () => {
  const projectDir = makeTempDir();
  for (const dir of ['.claude', '.opencode', '.codex']) {
    fs.mkdirSync(path.join(projectDir, dir));
  }

  assert.deepEqual(detectTargetPaths(projectDir, 'code-review').map(target => target.tool), [
    'claude-code',
    'opencode',
    'codex',
  ]);
});
