# 开发状态 · 2026-12-08

核对基线：`ac49c49f240e3ed1aa254fc73d5da021263bfc73`（`master`）。完整历史见 [CHANGELOG](../../CHANGELOG.md)。
维护上限：仅保留未修 BUG、进行中重构与最近待验收项（≤ 15 行 / ≤ 3 KB）；已稳定项直接移除。

| 范围 | 状态 / 已知问题 | 提交 / 核对点 |
| --- | --- | --- |
| 主站部署保护与独立 AI MCP | 主站禁用手动部署并加 CI 保护；独立 MCP 已新增但尚未部署与接入客户端，待验收。 | `dd6ea4e`、`30b1835`，`scripts/guard-worker-deploy.mjs`、`services/data-mcp/` |
| 销量增量追踪模块 · 自动化测试与 CI | 已接入 `npm run test:increment`（15 用例）与按路径 CI。备忘已知口径差异：`>=` 下限累计锚点在 `milestoneLists` 继续累加后续非负周增量，而在 `seriesRows` 停止向后递推，待决定是否对齐。 | `7f6b1d9`、`ac49c49`，`tests/sales-increment.test.mjs`、`.github/workflows/test-increment.yml` |
| 销量增量追踪模块 · 短缺口插补与周增量递推 | 线性/拟合模式支持 1–3 周内部缺口夹逼插补（双锚点归一化）、`≈` 累计递推、断点反算与可选误差带；周增量递推可触发跨期里程碑，待验收。 | `9d3c33b`、`f5bf8a8`，`fillWeeklyGaps` / `seriesRows` / `errorBandSpans` / `milestoneLists` |
| 销量增量追踪模块 · 品牌筛选与多选列表 | 已移除「近12周新机」，全部品牌默认按各品牌近期精确周增量最高选 1 款；自动与自建列表改为多选并集并重置图表周期，待验收。 | `3d17a8c`，`brandTopKeys` / `activeLists` / `renderLists` / `syncBrand` |
| 销量数据处理模块 · 三表排序与管理员删机型 | 扩展销量、机型与市场份额表支持升降序切换；删机型前核查三类引用并经本地草稿撤销/保存，待验收。 | `52329cf`、`2886835`，`sortableHeader` / `sortedTableRows` / `findMasterModelReferences` / `deleteMasterModel` |
| 销量数据处理模块 · 市场份额微博导入 | 支持多周解析、字段级覆盖与合并预览，及可选 DeepSeek 标准化（仍经原解析器校验），待验收。 | `562f139`、`bab7ae4`，`previewMarketImport` / `WeiboMarketParser.parse` / `normalizeMarketWeibo` |
| 热销机型与榜单研究模块 · 历史重估、专题调度与微博草稿 | 支持历史榜单回填重标定整期替换；切页签/专题/参数失效旧发送并校验微博草稿匹配，待验收。 | `7650566`，`openHistoryEstimateDraft` / `publishRanking` / `research/context.js` / `studio/studio-weibo.js` |
| 热销机型与榜单研究模块 · 生命周期与跨市场扩展样本 | 新增 W1–W4–W8 生命周期健康度、`coverage`/`dual` 扩展样本口径及 `price` 全市场份额指标，待验收。 | `f97ccfd`、`0885572`，`evaluateLifecycle` / `fusionForScope` / `marketModelRecords` / `marketCentersByPeriod` |
| 热销机型与榜单研究模块 · 出图台布局与剪贴板导出 | 出图台面板折叠与拖动排序支持本地恢复；出图台与销量增量追踪模块均支持 PNG 写入系统剪贴板，待验收。 | `913022c`、`0ba5c83`，`studio-panel-layout.js` / `PosterExport.copyImageBlob` / `copyChart` |
| 跨模块 · 开源出图字体与双站点 D1 实时读取 | `image-fonts/` WOFF2 随仓发布与 Cache Storage 缓存；GitHub Pages 跨域读 D1 与 GitHub CSV 自动同步及邮件回执，待验收。 | `875d1aa`、`5b4988e`、`9618ed3`，`ImageFonts.prepare` / `readProject` / `applyGitHubCSV` |
