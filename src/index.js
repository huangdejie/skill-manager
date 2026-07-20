#!/usr/bin/env node

import { program } from 'commander';

program
  .name('skill')
  .description('统一管理 AI agent skill 的本地 CLI 工具')
  .version('1.0.0');

program
  .command('init')
  .description('初始化中心库路径')
  .option('--library <path>', '中心库路径')
  .action(async (options) => {
    const { default: init } = await import('./commands/init.js');
    await init(options);
  });

program
  .command('list')
  .description('列出 skill')
  .option('--tag <tag>', '按标签筛选')
  .option('--installed', '列出当前项目已安装的 skill')
  .action(async (options) => {
    const { default: list } = await import('./commands/list.js');
    await list(options);
  });

program
  .command('info <name>')
  .description('查看某个 skill 的详情')
  .action(async (name) => {
    const { default: info } = await import('./commands/info.js');
    await info(name);
  });

program
  .command('add <name>')
  .description('将 skill 添加到当前项目')
  .option('--link', '以软链接方式安装')
  .action(async (name, options) => {
    const { default: add } = await import('./commands/add.js');
    await add(name, options);
  });

program
  .command('remove <name>')
  .description('从当前项目移除 skill')
  .action(async (name) => {
    const { default: remove } = await import('./commands/remove.js');
    await remove(name);
  });

program
  .command('pull [name]')
  .description('将项目内 skill 更新到中心库最新版本（中心库 → 本地）')
  .option('--force', '强制覆盖本地改动')
  .action(async (name, options) => {
    const { default: pull } = await import('./commands/pull.js');
    await pull(name, options);
  });

program
  .command('push <nameOrPath>')
  .description('将本地 skill 推入中心库')
  .action(async (nameOrPath) => {
    const { default: push } = await import('./commands/push.js');
    await push(nameOrPath);
  });

program
  .command('delete <name>')
  .description('从中心库删除 skill')
  .action(async (name) => {
    const { default: del } = await import('./commands/delete.js');
    await del(name);
  });

program.parse();
