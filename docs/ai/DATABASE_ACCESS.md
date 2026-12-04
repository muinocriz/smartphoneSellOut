# AI 客户端读取正式销量数据

三个客户端共用现有 Cloudflare 公开 API 和独立的 MCP Worker（services/data-mcp）。不新增 D1、不绑定数据库、不访问管理员 API、不执行 SQL。服务仅转发固定主站的公开业务数据；无需凭据。公开访问可能产生 Worker 请求费用，必要时在 Cloudflare 配置限流。不要将内部数据加入匿名接口。

## 部署（一次）

在已授权 Cloudflare 的终端运行：

```sh
git pull --autostash && \
npm --prefix services/data-mcp install && \
npm --prefix services/data-mcp run deploy
```

从仓库根目录执行上述命令，前一步失败即停止。若尚未登录，先执行 `npm --prefix services/data-mcp exec -- wrangler login`；登录不等于部署。脚本显式指定独立配置与 Worker 名称，不运行主站部署命令。仅查询数据时无需执行这些命令。

以 Wrangler 输出的实际 URL 加 /mcp 为连接地址。若账号使用既有 zirconium 子域名，预计为 https://smartphonesellout-data-mcp.zirconium.workers.dev/mcp 。首次安装生成的依赖锁文件应由维护者核对后提交。独立 Worker 不使用主站构建或 D1 迁移。

## 客户端

- ChatGPT：在账号支持自定义 MCP 的前提下，通过设置中的插件/应用管理创建远程 MCP，填写实际地址，认证选无认证（仅公开数据），在项目对话中启用该工具。账号权限或项目界面不支持时无法在该对话直接连接。
- Antigravity：在 MCP 管理中打开 mcp_config.json，将以下条目合并到现有 mcpServers，保留其他配置。

```json
{"mcpServers":{"smartphone-sales":{"serverUrl":"https://smartphonesellout-data-mcp.zirconium.workers.dev/mcp"}}}
```

- Codex 云端：在对应环境允许出站 HTTPS 到 smartphonesellout.zirconium.workers.dev，优先通过已有 GET API 读取；若界面明确支持远程 MCP，再添加同一 MCP 地址。CLI/IDE 的 config.toml 不代表云端任务支持该配置。

```sh
curl --fail --silent --show-error https://smartphonesellout.zirconium.workers.dev/api/snapshot -o /tmp/sales-snapshot.json
```

## 数据规则

优先使用 /api/snapshot 获取同一时点的四份表、版本及发布时间；单表 /api/models、/api/tracking、/api/rankings、/api/market-share 返回 data 数组。MCP 提供 get_data_status 与 query_sales_data，后者按实际字段精确筛选，最多每页 100 行，依据 next_offset 分页；不同请求可能跨发布版本。大规模跨表分析直接使用同一快照。累计值与周增量不可混用，保留 operator 与十进制文本，缺失不等于零，榜单估算不等于实际销量。读取失败应报告，不静默回退仓库 CSV；严禁调用管理员或同步接口。

部署及客户端连接由维护者验收，未执行测试。
