import fs from 'fs';
import path from 'path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSource } from '../src/commands/push.js';
import { makeTempDir, writeSkill } from './helpers.js';

test('resolves a skill found only in Codex', async () => {
  const projectDir = makeTempDir();
  const codexDir = path.join(projectDir, '.codex/skills/code-review');
  writeSkill(codexDir, 'code-review');

  assert.equal(await resolveSource('code-review', projectDir), codexDir);
});

test('automatically resolves three identical tool sources', async () => {
  const projectDir = makeTempDir();
  const dirs = ['.claude/skills', '.opencode/skills', '.codex/skills'];
  for (const dir of dirs) writeSkill(path.join(projectDir, dir, 'code-review'), 'code-review');

  let prompted = false;
  const result = await resolveSource('code-review', projectDir, async () => {
    prompted = true;
  });

  assert.equal(result, path.join(projectDir, dirs[0], 'code-review'));
  assert.equal(prompted, false);
});

test('offers every differing tool source and returns the selected source', async () => {
  const projectDir = makeTempDir();
  const dirs = ['.claude/skills', '.opencode/skills', '.codex/skills'];
  dirs.forEach((dir, index) => {
    const skillDir = path.join(projectDir, dir, 'code-review');
    writeSkill(skillDir, 'code-review');
    fs.writeFileSync(path.join(skillDir, 'extra.txt'), String(index));
  });

  const codexDir = path.join(projectDir, dirs[2], 'code-review');
  const result = await resolveSource('code-review', projectDir, async question => {
    assert.deepEqual(question.choices.map(choice => choice.name), dirs);
    assert.deepEqual(question.choices.map(choice => choice.value), dirs.map(dir =>
      path.join(projectDir, dir, 'code-review')
    ));
    return codexDir;
  });

  assert.equal(result, codexDir);
});

test('uses an explicitly selected tool source', async () => {
  const projectDir = makeTempDir();
  const claudeDir = path.join(projectDir, '.claude/skills/code-review');
  const codexDir = path.join(projectDir, '.codex/skills/code-review');
  writeSkill(claudeDir, 'code-review', 'Claude version');
  writeSkill(codexDir, 'code-review', 'Codex version');

  let prompted = false;
  const result = await resolveSource('code-review', projectDir, async () => {
    prompted = true;
  }, 'codex');

  assert.equal(result, codexDir);
  assert.equal(prompted, false);
});
