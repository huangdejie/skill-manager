import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const LOCK_FILE = '.skill-lock.json';

function getLockPath(projectDir) {
  return path.join(projectDir, LOCK_FILE);
}

function readLock(projectDir) {
  const lockPath = getLockPath(projectDir);
  if (!fs.existsSync(lockPath)) return {};
  return JSON.parse(fs.readFileSync(lockPath, 'utf-8'));
}

function writeLock(projectDir, data) {
  fs.writeFileSync(getLockPath(projectDir), JSON.stringify(data, null, 2));
}

export function get(projectDir, name) {
  return readLock(projectDir)[name] ?? null;
}

export function set(projectDir, name, entry) {
  const lock = readLock(projectDir);
  lock[name] = entry;
  writeLock(projectDir, lock);
}

export function remove(projectDir, name) {
  const lock = readLock(projectDir);
  delete lock[name];
  writeLock(projectDir, lock);
}

export function hashFile(filePath) {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('sha1').update(content).digest('hex');
}
