import fs from 'fs';
import path from 'path';

const EXCLUDED_NAMES = new Set([
  '.DS_Store',
  'Thumbs.db',
  '.git',
  'node_modules',
  '__pycache__',
]);

const EXCLUDED_SUFFIXES = ['.pyc', '.pyo', '.swp', '~'];

export function shouldExclude(relativePath) {
  const segments = relativePath.split(path.sep);
  for (const seg of segments) {
    if (EXCLUDED_NAMES.has(seg)) return true;
  }
  const base = segments[segments.length - 1];
  return EXCLUDED_SUFFIXES.some(suffix => base.endsWith(suffix));
}

export function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    const relativePath = path.relative(src, srcPath);
    if (shouldExclude(relativePath)) continue;
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
