# 开发状态 · 2026-12-20
核对基线 `8e2065f`。完整历史见 [CHANGELOG](../../CHANGELOG.md)。
| 范围 | 状态 / 已知问题 | 提交 / 核对点 |
| --- | --- | --- |
| 销量增量追踪模块 · 同期机型与横轴 | 开售周缺直接周记录时采用当周累计，延迟首报待验收（随本次改动，`computeSeriesRows`）。新增含开售当周的销售周，周一开售与混合对比待验收（随本次改动，`salesWeekLabel`）。 按已选开售周范围向两侧各扩 3 周，追加勾选并恢复完整列表，待验收。 | 随本次改动，`launchPeers` |
| 销量增量追踪模块 · 图片与动画导出、跨模块出图性能 | PNG 预生成、字体与图片状态及重试待真机验收；手机动画共用 2 秒平滑过渡，PVT 已由用户实测可导入 iPhone 相册，WebP 原型在小红书网页端保留动画；Google Motion Photo 单文件 JPG 待验证平台识别与上传后播放，Actions 末帧封面、GIF 平台播放与停止重试待验收。 | `a12e843`、`d4b1e39`、`86f85af`、`150844c`、`68ba878`、`bff4eca`、`149662c`、随本次改动，`encodeMobileMotionPhoto` |
| 主站部署保护与独立 AI MCP | 主站禁用手动部署并加 CI 保护；独立 MCP 已新增但尚未部署与接入客户端，待验收。 | `dd6ea4e`、`30b1835`，`scripts/guard-worker-deploy.mjs`、`services/data-mcp/` |
| 销量增量追踪模块 · 短缺口插补与周增量递推 | 线性/拟合模式支持 1–3 周内部缺口夹逼插补（双锚点归一化）、`≈` 累计递推、断点反算与可选误差带；`852d717` 将本周里程碑简化为相邻两周跨档判断，随本次改动清理旧会话选择和文档，累计校准、冲突提示与下限后连续递推待验收。 | `9d3c33b`、`f5bf8a8`，`fillWeeklyGaps` / `seriesRows` / `errorBandSpans` / `weeklyMilestoneKeys` |
| 销量增量追踪模块 · 品牌筛选与多选列表、长表导出 | 所选列表与全页临时更新分开导出，销量数据处理模块管理员可直接导入临时更新。`db9c4ee` 增加分会话快照、草稿失败提示与四表离开保护，待验收。 全部品牌默认按各品牌近期精确周增量最高选 1 款；随本次改动，合集独立选择、品牌色、图例短名与分类型 JSON 待验收。 | `96b4147` 引入全局选择器导致 CI 初始化失败，`e566323` 改为遍历容器子按钮；`collectionRows`，`3d17a8c`，`brandTopKeys` / `activeLists` / `renderLists` / `syncBrand` |
| 销量数据处理模块 · 三表排序与管理员删机型 | `3b47f0f` 调整核对窗口退出和增量同步重试，待验收。扩展销量、机型与市场份额表支持升降序切换；删机型前核查三类引用并经本地草稿撤销/保存，待验收。 | `52329cf`、`2886835`，`sortableHeader` / `sortedTableRows` / `findMasterModelReferences` / `deleteMasterModel` |
| 销量数据处理模块 · 市场份额微博导入 | 随本次改动增加关闭时中断 AI 请求，待验收。支持多周解析、字段级覆盖与合并预览，及可选 DeepSeek 标准化（仍经原解析器校验），待验收。 | `562f139`、`bab7ae4`，`previewMarketImport` / `WeiboMarketParser.parse` / `normalizeMarketWeibo` |
| 热销机型与榜单研究模块 · 历史重估、专题调度与微博草稿 | 支持历史榜单回填重标定整期替换；切页签/专题/参数失效旧发送并校验微博草稿匹配，待验收。 | `7650566`，`openHistoryEstimateDraft` / `publishRanking` / `research/context.js` / `studio/studio-weibo.js` |
| 热销机型与榜单研究模块 · 生命周期与跨市场扩展样本 | 新增 W1–W4–W8 生命周期健康度、`coverage`/`dual` 扩展样本口径及 `price` 全市场份额指标，待验收。 | `f97ccfd`、`0885572`，`evaluateLifecycle` / `fusionForScope` / `marketModelRecords` / `marketCentersByPeriod` |
| 热销机型与榜单研究模块 · 出图台布局与剪贴板导出 | 随本次改动增加批量停止、分版本重试和打包准备异常反馈。文字元素隐藏占位与重置，待验收。出图台面板折叠与拖动排序支持本地恢复；出图台与销量增量追踪模块均支持 PNG 写入系统剪贴板，待验收。 | `913022c`、`0ba5c83`，`studio-panel-layout.js` / `PosterExport.copyImageBlob` / `copyChart` |
| 跨模块 · 开源出图字体与双站点 D1 实时读取 | 中文 WOFF2 本地恢复（`08bddde`、`5fc0c76`），生产从 R2（`fe51da5`）迁到独立静态站（`5034a5e`），双站出图待验收；GitHub Pages 跨域读 D1 与 GitHub CSV 自动同步及邮件回执，待验收。 | `875d1aa`、`5b4988e`、`9618ed3`，`ImageFonts.prepare` / `readProject` / `applyGitHubCSV` |
