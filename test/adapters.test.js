import fs from 'fs';
import path from 'path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, detectTargetPaths, selectTargetPaths } from '../src/adapters/index.js';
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

test('selects one explicit target or all targets', async () => {
  const targets = [
    { tool: 'claude-code', skillDir: '/project/.claude/skills/code-review' },
    { tool: 'codex', skillDir: '/project/.codex/skills/code-review' },
  ];

  assert.deepEqual(await selectTargetPaths(targets, { tool: 'codex' }), [targets[1]]);
  assert.deepEqual(await selectTargetPaths(targets, { all: true }), targets);
});

test('prompts when multiple targets are detected without an option', async () => {
  const targets = [
    { tool: 'claude-code', skillDir: '/project/.claude/skills/code-review' },
    { tool: 'codex', skillDir: '/project/.codex/skills/code-review' },
  ];

  const selected = await selectTargetPaths(targets, {}, async question => {
    assert.deepEqual(question.choices.map(choice => choice.value), [
      'claude-code',
      'codex',
      '__all__',
    ]);
    return 'codex';
  });

  assert.deepEqual(selected, [targets[1]]);
});

test('rejects conflicting or undetected target options', async () => {
  const targets = [{ tool: 'codex', skillDir: '/project/.codex/skills/code-review' }];

  await assert.rejects(
    selectTargetPaths(targets, { tool: 'codex', all: true }),
    /不能同时使用/
  );
  await assert.rejects(
    selectTargetPaths(targets, { tool: 'claude-code' }),
    /当前可用：codex/
  );
});
