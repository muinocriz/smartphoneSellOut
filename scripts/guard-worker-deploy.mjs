// 防止本地或错误工作区覆盖生产站；此检查不是权限边界。
if (process.argv.includes('--manual') ||
    process.env.WORKERS_CI !== '1' ||
    process.env.WORKERS_CI_BRANCH !== 'master') {
  console.error('主站禁止手动部署：请推送 master，由 Cloudflare Workers Builds 自动发布。MCP 请使用 services/data-mcp 的独立部署命令。');
  process.exit(1);
}
await import('./build-cloudflare.mjs');
