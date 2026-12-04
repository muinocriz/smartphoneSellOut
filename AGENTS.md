# 手机销量数据可视化 · Agent 工作约定

仓库 `muinocriz/smartphoneSellOut`。新会话从任务中的模块名、界面文案、数据文件或故障现象进入。

## Git 同步规则
- 每次开始新任务或修改任何文件前，必须先在终端执行 `git pull --autostash` 同步远程最新代码。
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

1. 在 [代码索引](docs/ai/CODE_MAP.md) 找对应行，只读列出的入口、函数及直接调用点。处理近期回归或接手未完工作时，再查 [开发状态](docs/ai/STATE.md)。
2. 涉及跨页状态、数据来源、运行或部署，查 [架构](docs/ai/ARCHITECTURE.md) 对应小节。涉及统计口径或设计取舍，查 [决策](docs/ai/DECISIONS.md) 对应条目。业务细节按链接定位维护指南的小节。
3. 用状态页的基线和本次路径限制历史范围。例如下列命令中的路径可换成索引命中的文件。基线缺失或不属于当前历史时，用该文件的最近提交定位。

```sh
git diff --name-status b735920..HEAD -- sales-increment.html sales-increment.js
rg -n 'drawEditor|drawEditCell|saveEdit' sales-increment.js
git log -4 --oneline -- sales-increment.js
```

上述 SHA 是示例；以后从 STATE 取对应基线。经 GitHub 连接器操作时，先比较相关提交的文件名，再按路径、行段读取。索引失效时先在所属页面搜索控件 ID 或脚本引用，沿调用、数据读写或共享渲染器扩大一层。找到生产入口、影响范围和可解释的修改点即可停止扩读。默认跳过整库扫描、完整 CSV、生成物、截图和整份变更日志。

## AI 正式数据读取

需要生产销量数据时，优先按 [AI 数据读取](docs/ai/DATABASE_ACCESS.md) 使用现有公开 API 或 MCP；跨表分析使用同一快照，不访问管理员接口。

## Cloudflare 部署安全规则

- 主站 `smartphonesellout` 只通过 GitHub master 触发 Cloudflare Workers Builds 自动部署；日常开发提交并推送即可。未经用户明确授权，不得手动部署、上传/切换生产版本、回滚或通过 API 修改生产部署。
- 主站根目录的 `npm run deploy` 已禁用；不要执行 `wrangler deploy`、`wrangler versions upload/deploy` 或绕过构建保护。不要用旧工作区或旧 dist 覆盖线上版本。授权的紧急恢复优先使用 Cloudflare 控制台回滚到已核对的 master 构建版本。
- 独立 MCP Worker `smartphonesellout-data-mcp` 按 [AI 数据读取](docs/ai/DATABASE_ACCESS.md) 的显式目录及配置命令部署；部署前核对 Worker 名称、配置路径及 Git 版本。MCP 部署不得影响主站。
- 公开 API/MCP 只读查询无需部署或终端登录，继续按 AI 正式数据读取约定执行。部署保护不改变 D1 数据或读写接口权限。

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

同一事实只在一个主位置维护，其余用链接。STATE 引用已存在的业务提交；同提交内更新时可写明对应符号及“随本次改动”，下次触及时回填 SHA。业务变更历史仍归 CHANGELOG。
