import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(repoDir, 'src/index.js');

export function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'skill-manager-test-'));
}

export function writeSkill(dir, name, body = 'Instructions') {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: Test skill\n---\n\n${body}\n`);
}

export function runCli(args, { cwd, home }) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    env: { ...process.env, HOME: home },
    encoding: 'utf-8',
  });
}
