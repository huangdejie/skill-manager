import fs from 'fs';
import path from 'path';
import { setConfig, readConfig } from '../config.js';

export default async function init({ library }) {
  if (!library) {
    console.error('请指定中心库路径：skill init --library <path>');
    process.exit(1);
  }

  const resolved = path.resolve(library);

  if (!fs.existsSync(resolved)) {
    console.error(`路径不存在：${resolved}`);
    process.exit(1);
  }

  const existing = readConfig();
  if (existing) {
    console.log(`当前已有配置：${existing.library}`);
  }

  setConfig({ library: resolved });
  console.log(`✓ 中心库已设置为：${resolved}`);
}
