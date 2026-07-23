import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { shouldExclude } from './copy.js';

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

export function getTarget(projectDir, name, tool) {
  const entry = get(projectDir, name);
  if (!entry) return null;
  return entry.targets ? entry.targets[tool] ?? null : entry;
}

export function listNames(projectDir) {
  return Object.keys(readLock(projectDir));
}

export function setTarget(projectDir, name, tool, entry, detectedTools = [tool]) {
  const lock = readLock(projectDir);
  const existing = lock[name];
  const targets = existing?.targets
    ? { ...existing.targets }
    : Object.fromEntries(detectedTools.map(targetTool => [targetTool, existing]).filter(([, value]) => value));
  targets[tool] = entry;
  lock[name] = { targets };
  writeLock(projectDir, lock);
}

export function removeTarget(projectDir, name, tool, detectedTools = [tool]) {
  const lock = readLock(projectDir);
  const existing = lock[name];
  if (!existing) return;
  const targets = existing.targets
    ? { ...existing.targets }
    : Object.fromEntries(detectedTools.map(targetTool => [targetTool, existing]));
  delete targets[tool];
  if (Object.keys(targets).length === 0) {
    delete lock[name];
  } else {
    lock[name] = { targets };
  }
  writeLock(projectDir, lock);
}

function hashContent(content) {
  return crypto.createHash('sha1').update(content).digest('hex');
}

function collectFiles(dirPath, base = dirPath) {
  const files = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    const relativePath = path.relative(base, fullPath);
    if (shouldExclude(relativePath)) continue;
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath, base));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

export function hashDir(dirPath) {
  const hash = crypto.createHash('sha1');
  const files = collectFiles(dirPath)
    .map(f => path.relative(dirPath, f).split(path.sep).join('/'))
    .sort();
  for (const rel of files) {
    const content = fs.readFileSync(path.join(dirPath, rel));
    hash.update(rel);
    hash.update('\0');
    hash.update(hashContent(content));
    hash.update('\0');
  }
  return hash.digest('hex');
}
