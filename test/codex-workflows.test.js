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

test('installs to Claude Code, OpenCode, and Codex with --all', () => {
  const { home, library, project } = setup();
  fs.mkdirSync(path.join(project, '.claude'));
  fs.mkdirSync(path.join(project, '.opencode'));
  writeSkill(path.join(library, 'shared-skill'), 'shared-skill');

  const added = runCli(['add', 'shared-skill', '--all'], { cwd: project, home });
  assert.equal(added.status, 0, added.stderr);
  for (const dir of ['.claude/skills', '.opencode/skills', '.codex/skills']) {
    assert.equal(fs.existsSync(path.join(project, dir, 'shared-skill/SKILL.md')), true);
  }
});

test('targets Codex without changing Claude Code', () => {
  const { home, library, project } = setup();
  fs.mkdirSync(path.join(project, '.claude'));
  writeSkill(path.join(library, 'targeted-skill'), 'targeted-skill');

  const added = runCli(
    ['add', 'targeted-skill', '--tool', 'codex'],
    { cwd: project, home }
  );
  assert.equal(added.status, 0, added.stderr);
  assert.equal(
    fs.existsSync(path.join(project, '.codex/skills/targeted-skill/SKILL.md')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(project, '.claude/skills/targeted-skill/SKILL.md')),
    false
  );

  const lock = JSON.parse(fs.readFileSync(path.join(project, '.skill-lock.json'), 'utf-8'));
  assert.deepEqual(Object.keys(lock['targeted-skill'].targets), ['codex']);
});

test('pull protects and reports each tool independently', () => {
  const { home, library, project } = setup();
  fs.mkdirSync(path.join(project, '.claude'));
  const librarySkill = path.join(library, 'shared-skill');
  const claudeSkill = path.join(project, '.claude/skills/shared-skill');
  const codexSkill = path.join(project, '.codex/skills/shared-skill');
  writeSkill(librarySkill, 'shared-skill', 'Version one');

  const added = runCli(['add', 'shared-skill', '--all'], { cwd: project, home });
  assert.equal(added.status, 0, added.stderr);

  fs.appendFileSync(path.join(codexSkill, 'SKILL.md'), '\nCodex local change\n');
  writeSkill(librarySkill, 'shared-skill', 'Version two');

  const pulled = runCli(['pull', 'shared-skill', '--all'], { cwd: project, home });
  assert.equal(pulled.status, 0, pulled.stderr);
  assert.match(pulled.stdout, /updated  claude-code: shared-skill/);
  assert.match(pulled.stdout, /skipped  codex: shared-skill/);
  assert.match(fs.readFileSync(path.join(claudeSkill, 'SKILL.md'), 'utf-8'), /Version two/);
  assert.match(fs.readFileSync(path.join(codexSkill, 'SKILL.md'), 'utf-8'), /Codex local change/);
});

test('migrates a legacy lock entry when one tool is updated', () => {
  const { home, library, project } = setup();
  fs.mkdirSync(path.join(project, '.claude'));
  const librarySkill = path.join(library, 'legacy-skill');
  writeSkill(librarySkill, 'legacy-skill', 'Version one');

  const added = runCli(['add', 'legacy-skill', '--all'], { cwd: project, home });
  assert.equal(added.status, 0, added.stderr);
  const lockPath = path.join(project, '.skill-lock.json');
  const current = JSON.parse(fs.readFileSync(lockPath, 'utf-8'));
  const legacyEntry = current['legacy-skill'].targets.codex;
  fs.writeFileSync(lockPath, JSON.stringify({ 'legacy-skill': legacyEntry }, null, 2));

  writeSkill(librarySkill, 'legacy-skill', 'Version two');
  const pulled = runCli(
    ['pull', 'legacy-skill', '--tool', 'codex'],
    { cwd: project, home }
  );
  assert.equal(pulled.status, 0, pulled.stderr);

  const migrated = JSON.parse(fs.readFileSync(lockPath, 'utf-8'));
  assert.deepEqual(Object.keys(migrated['legacy-skill'].targets).sort(), [
    'claude-code',
    'codex',
  ]);
});

test('removes a skill from only the selected tool', () => {
  const { home, library, project } = setup();
  fs.mkdirSync(path.join(project, '.claude'));
  writeSkill(path.join(library, 'shared-skill'), 'shared-skill');
  assert.equal(
    runCli(['add', 'shared-skill', '--all'], { cwd: project, home }).status,
    0
  );

  const removed = runCli(
    ['remove', 'shared-skill', '--tool', 'codex'],
    { cwd: project, home }
  );
  assert.equal(removed.status, 0, removed.stderr);
  assert.equal(fs.existsSync(path.join(project, '.codex/skills/shared-skill')), false);
  assert.equal(fs.existsSync(path.join(project, '.claude/skills/shared-skill')), true);

  const lock = JSON.parse(fs.readFileSync(path.join(project, '.skill-lock.json'), 'utf-8'));
  assert.deepEqual(Object.keys(lock['shared-skill'].targets), ['claude-code']);
});

test('reports every supported directory when no tool is detected', () => {
  const { home, library, project } = setup();
  fs.rmSync(path.join(project, '.codex'), { recursive: true });
  writeSkill(path.join(library, 'unavailable-skill'), 'unavailable-skill');

  const added = runCli(['add', 'unavailable-skill'], { cwd: project, home });
  assert.equal(added.status, 1);
  assert.match(added.stderr, /\.claude\/、\.opencode\/ 或 \.codex\//);
});
