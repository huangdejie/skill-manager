import fs from 'fs';
import path from 'path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeTempDir, runCli, writeSkill } from './helpers.js';

function setup() {
  const root = makeTempDir();
  const home = path.join(root, 'home');
  const library = path.join(root, 'library');
  const project = path.join(root, 'project');
  fs.mkdirSync(home);
  fs.mkdirSync(library);
  fs.mkdirSync(path.join(project, '.codex'), { recursive: true });
  const initialized = runCli(['init', '--library', library], { cwd: project, home });
  assert.equal(initialized.status, 0, initialized.stderr);
  return { home, library, project };
}

test('copies, pulls, and removes a Codex skill', () => {
  const { home, library, project } = setup();
  const librarySkill = path.join(library, 'code-review');
  const installedSkill = path.join(project, '.codex/skills/code-review');
  writeSkill(librarySkill, 'code-review', 'Version one');

  const added = runCli(['add', 'code-review'], { cwd: project, home });
  assert.equal(added.status, 0, added.stderr);
  assert.match(added.stdout, /codex: 已复制/);
  assert.equal(fs.existsSync(path.join(installedSkill, 'SKILL.md')), true);

  writeSkill(librarySkill, 'code-review', 'Version two');
  const pulled = runCli(['pull', 'code-review'], { cwd: project, home });
  assert.equal(pulled.status, 0, pulled.stderr);
  assert.match(fs.readFileSync(path.join(installedSkill, 'SKILL.md'), 'utf-8'), /Version two/);

  const removed = runCli(['remove', 'code-review'], { cwd: project, home });
  assert.equal(removed.status, 0, removed.stderr);
  assert.match(removed.stdout, /codex: 已移除/);
  assert.equal(fs.existsSync(installedSkill), false);
});

test('creates a Codex skill symlink', () => {
  const { home, library, project } = setup();
  const librarySkill = path.join(library, 'linked-skill');
  const installedSkill = path.join(project, '.codex/skills/linked-skill');
  writeSkill(librarySkill, 'linked-skill');

  const added = runCli(['add', 'linked-skill', '--link'], { cwd: project, home });
  assert.equal(added.status, 0, added.stderr);
  assert.equal(fs.lstatSync(installedSkill).isSymbolicLink(), true);
  assert.equal(fs.realpathSync(installedSkill), fs.realpathSync(librarySkill));
});

test('installs to Claude Code, OpenCode, and Codex together', () => {
  const { home, library, project } = setup();
  fs.mkdirSync(path.join(project, '.claude'));
  fs.mkdirSync(path.join(project, '.opencode'));
  writeSkill(path.join(library, 'shared-skill'), 'shared-skill');

  const added = runCli(['add', 'shared-skill'], { cwd: project, home });
  assert.equal(added.status, 0, added.stderr);
  for (const dir of ['.claude/skills', '.opencode/skills', '.codex/skills']) {
    assert.equal(fs.existsSync(path.join(project, dir, 'shared-skill/SKILL.md')), true);
  }
});

test('reports every supported directory when no tool is detected', () => {
  const { home, library, project } = setup();
  fs.rmSync(path.join(project, '.codex'), { recursive: true });
  writeSkill(path.join(library, 'unavailable-skill'), 'unavailable-skill');

  const added = runCli(['add', 'unavailable-skill'], { cwd: project, home });
  assert.equal(added.status, 1);
  assert.match(added.stderr, /\.claude\/、\.opencode\/ 或 \.codex\//);
});
