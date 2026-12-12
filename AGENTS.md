# 手机销量数据可视化 · Agent 工作约定

仓库 `muinocriz/smartphoneSellOut`。新会话从任务中的模块名、界面文案、数据文件或故障现象进入。

## Git 同步规则
- 每个新会话首次修改任何文件前，必须先在终端执行 `git pull --autostash` 同步远程最新代码（纯只读提问或同一会话内连续改动无需重复执行）。
- 如果拉取时出现冲突，立即停止修改并向我汇报冲突文件，不要强行覆盖。

## 模块命名

对话中可用模块序号或模块全名。编写文档、备注和代码时，凡需指代模块，一律使用模块全名。新增代码标识符用对应的完整英文名称，避免把模块序号写进代码，便于后续调整编号。对话中的序号按下表理解。

| 编号简称 | 模块全名 | 页面 |
| --- | --- | --- |
| 模块 1 | 销量增量追踪模块 | `sales-increment.html` |
| 模块 2 | 销量数据处理模块 | `sales-data-editor.html` |
| 模块 3 | 热销机型与榜单研究模块 | `sales-estimator.html` |

历史记录中的旧版销量追踪模块（宽表）和已下线的市场份额模块是两个已停用的独立页面。

## 最短读取路径

1. 禁止整目录通读 `docs/ai/`。先用 `rg` 搜索 [代码索引](docs/ai/CODE_MAP.md) 命中对应模块小节与入口行，只读列出的入口、函数及直接调用点；仅处理近期回归或接手未完工作时再查 [开发状态](docs/ai/STATE.md)。
2. 涉及跨页状态、数据来源、运行或部署，只读 [架构](docs/ai/ARCHITECTURE.md) 对应 `##` 小节；涉及统计口径或设计取舍，只查 [决策](docs/ai/DECISIONS.md) 对应条目。业务细节按链接定位维护指南的小节。
3. 三个大单文件（`sales-data-editor.html`、`research/controller.js`、`js/sales-increment.js`）顶部均有 `// === Section Map ===` 分区地图；阅读前先执行 `rg -n '=== ' <file>` 查分区行号，再用 `StartLine`/`EndLine` 局部读取，禁止盲目整文件通读。
4. 用状态页的基线和本次路径限制历史范围（`.rgignore` 已默认屏蔽构建产物、完整 CSV 与整份 `CHANGELOG.md`）：

```sh
rg '^##' docs/ai/CODE_MAP.md
rg -n '=== ' js/sales-increment.js
git diff --name-status <baseline>..HEAD -- sales-increment.html js/sales-increment.js
```

基线缺失或不属于当前历史时，用 `git log -4 --oneline -- <path>` 定位。经 GitHub 连接器操作时，先比较相关提交的文件名，再按路径、行段读取。索引失效时先在所属页面搜索控件 ID 或脚本引用，沿调用、数据读写或共享渲染器扩大一层；找到生产入口、影响范围和可解释的修改点即停止扩读。

## AI 正式数据读取

需要生产销量数据时，优先按 [AI 数据读取](docs/ai/DATABASE_ACCESS.md) 使用现有公开 API 或 MCP；跨表分析使用同一快照，不访问管理员接口。

## Cloudflare 部署安全规则

- 主站 `smartphonesellout` 仅通过 GitHub `master` 触发 Cloudflare Workers Builds 自动部署；未经明确授权，禁止 `npm run deploy`、`wrangler deploy`、`wrangler versions upload/deploy`、绕过构建保护或手动上传/回滚生产版本（授权恢复优先走 Cloudflare 控制台回滚已核对的 `master` 构建）。
- 独立 MCP Worker `smartphonesellout-data-mcp` 按 [AI 数据读取](docs/ai/DATABASE_ACCESS.md) 显式目录与配置部署，不得影响主站；公开 API/MCP 只读查询无需部署或终端登录。部署细节见 [部署指南](docs/CLOUDFLARE_DEPLOYMENT.md)。

## 开发与交付

- 默认直接提交 `master`；用户指定工作分支或审核流程时按当次要求执行。
- 测试由用户负责，只有明确要求才执行。提交前核对差异和路径；报告实际做过的检查。修复 BUG 时说明触发条件、原因及改动位置。
- 涉及 UI、图表、海报或可视化设计，先用 SVG、HTML/CSS 或 Canvas 给出可复现示意，优先可交互、参数可调；数据、文字准确。禁用 AI 生图。设计获确认后再改业务源码。
- 凭据、私有配置值、认证头、带签名参数的链接及用户数据样本均不写入认知文档。

## 增量维护

| 变化 | 同步位置 |
| --- | --- |
| 页面边界、输入输出、存储或部署方式 | ARCHITECTURE 对应段 |
| 文件移动、入口或关键函数改名、新功能 | CODE_MAP 对应行 |
| 新发现、修复、待验收或接手基线变化 | STATE 对应行，注明证据提交及状态 |
| 长期业务口径或约束改变 | DECISIONS 原条目，写清理由及生效范围 |
| 仅样式微调、文案或每周 CSV 数值变化 | 仅在影响上述信息时更新 |

同一事实只在一个主位置维护，其余用链接。`STATE.md` 保持 ≤ 15 行，仅留未修 BUG、进行中重构与最近待验收项（已稳定项移除，历史归 `CHANGELOG.md`）；`STATE.md` 引用已存在的业务提交，同提交内更新可写“随本次改动”，下次触及时回填 SHA。
