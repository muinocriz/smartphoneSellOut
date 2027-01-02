# 业务功能 → 代码入口

路径相对仓库根目录，反引号内为可直接搜索的符号；先 `rg '^##' docs/ai/CODE_MAP.md` 或关键词定位，再局部读取。

## 全站、共用库与发布

| 功能 / 用户现象 | 首读路径 | 关键入口及下一跳 |
| --- | --- | --- |
| 前端架构看板与扫描导入 | docs/arch-map.html、scripts/scan-deps.mjs、docs/deps-graph.json | `startDashboard` → `loadDefaultReport`、`normalizeScanReports`、`normalize`、`PROJECT_DATA` |
| 共用 CSV 语法 | js/csv-utils.js、scripts/studio-assets.mjs | `decodeCSV`、`parseCSV`、`stringifyCSV` |
| 共用 ISO 自然周 | js/iso-sales-week.js | `isoWeek1Monday`、`isoWeekMonday` |
| 共用销量长表结构与校验 | js/sales-long-data.js | `COLUMNS`、`isRecordType`、`isDecimal`、`numberText`、`recordKey`、`sameModelMetadata`、`addUniqueRecord` |
| 全站导航、主题、首页跳转、会话 | index.html、js/site-shell.js | `routes`、`pages`、`applyTheme` / `toggleTheme`、`createDeploymentLink`、`sessionRead` / `sessionWrite`、scripts/build-cloudflare.mjs |
| 主站部署防误操作 | package.json、wrangler.jsonc、scripts/guard-worker-deploy.mjs | `deploy` 拒绝、`build:worker` 核对 CI/master；MCP 独立入口 `services/data-mcp/package.json` |
| 全站导航 · 当前部署提交 | scripts/build-cloudflare.mjs、js/site-shell.js、site-shell.css | `prepareModulePage` 注入 Git HEAD、`createDeploymentLink`（`data-platform`） |
| AI 客户端正式数据读取 | services/data-mcp/src.mjs、docs/ai/DATABASE_ACCESS.md | `get_data_status` / `query_sales_data`、跨表使用 `/api/snapshot` |
| D1 运行时读取（含 Pages） | js/site-shell.js、scripts/build-cloudflare.mjs、worker/cloudflare-worker.mjs、.github/workflows/pages.yml | `readRows` / `readProject` / `projectSupportsAdmin` → `readData`；`SALES_PAGES_API_ORIGIN` |
| D1 快照、静态发布与面板 | worker/cloudflare-worker.mjs、scripts/export-db-snapshot.mjs、scripts/build-cloudflare.mjs、.github/workflows/pages.yml | `readPublicSnapshot` → `snapshotCSV` / `verifySnapshot` → `generateSalesPanel`、`sales-snapshot.json` |
| GitHub CSV 自动同步与邮件 | .github/workflows/pages.yml、scripts/sync-github-csv.mjs、worker/cloudflare-worker.mjs、worker/github-csv-sync.mjs | `changedSchemas` / `planSheet` → `githubSyncRoute` → `applyGitHubCSV`、`deliverReports`、`scripts/send-icloud-mail.py` |
| 共用出图字体授权与缓存 | js/image-fonts.js、js/png-runtime.js、scripts/prepare-image-fonts.mjs、js/poster-export.js、js/increment/export.js | scripts/build-cloudflare.mjs 的 `manifest.fontOrigin` 和 `_redirects`（生产静态字体），`prepareImageFonts` → `restoreFont`（本地），`ImageFonts.prepare` → `ImageFonts.guard`、`prepareImageFonts`、`dist/_headers` |
| 两模块默认发布文案 | studio-copy.json、js/studio-copy.js、scripts/studio-assets.mjs | `StudioCopy.ready`、`salesIncrement.footer`、`salesEstimator.disclaimer` / `crossMarketDisclaimer`、`posterCopyDefaults`、`publicResearchCopy`、`initWeiboDraft` |
| 共用销售周、导出排版与刻度 | js/iso-sales-week.js、js/sales-chart-layout.js | `firstFullWeekMonday`、`partialWeek`、`lifecycleWeekIndex`、`renderPNG`、`exportFilename`、`SalesChartLayout.logAxis`、`SalesChartLayout.integerAxis` |

PNG 预生成与耗时定位见 [架构说明](ARCHITECTURE.md#png-预生成与计时)。销量增量追踪模块从 `chartWarm` / `chartBlob` 进入，出图工作台从 `requestPosterPreview` → `preparePreview` / `posterBlob` 进入，共用 `js/png-runtime.js` 的 `progress`（出图状态、失败重试）和 `cache`。

## 销量增量追踪模块

| 功能 / 用户现象 | 首读路径 | 关键入口及下一跳 |
| --- | --- | --- |
| 日期、颜色、共享状态与加载顺序 | js/increment/core.js、scripts/studio-assets.mjs、scripts/build-cloudflare.mjs | `incrementScripts` 按页面顺序合并，最后由 js/sales-increment.js 启动 |
| 图表、插补递推、误差带、PNG 与剪贴板 | sales-increment.html、js/sales-increment.js、js/increment/series.js、js/increment/chart.js、js/increment/export.js | `loadSource` → `fillWeeklyGaps` / `seriesRows` / `deriveCumulative` / `cumulativePlan` / `errorBandSpans` → `draw` / `salesWeekLabel`（含开售当周的销售周）→ `plot`、`chartExportButtons` → `runChartExport` → `captureChartExport` / `renderChartBlob` / `exportMobileChart`；口径见 [销量增量追踪模块逻辑](../SALES_INCREMENT_LOGIC.md) |
| 手机 MP4、WebP、Live Photo、Motion Photo、GIF 横轴动画 | sales-increment.html、js/increment/video.js、js/increment/live-photo.js、js/increment/export.js、js/sales-chart-layout.js | `mobileMP4` / `mobileWebP` / `mobileLivePhoto` / `mobileMotionPhoto` / `mobileGIF` → `runMobileAnimationExport` → `captureMobileVideo` / `prepareMobileVideo` / `drawMobileVideoFrame` → `encodeMobileVideo` / `encodeMobileWebP` / `encodeMobileLivePhoto` / `encodeMobileMotionPhoto` / `encodeMobileGIF`；Live Photo 的 `livePhotoJPEG` / `livePhotoMOV` 写入配对及封面元数据，复用 `studio/zip-archive.js` 生成 `.pvt.zip`；与手机 PNG 共用 `prepareMobileChart` |
| iPhone 快捷指令导入实况照片 | sales-increment.html、js/increment/video.js | `iphoneShortcutImport` → `runMobileAnimationExport('shortcut')` / `prepareMobileShortcutFile` → `shareMobileShortcut`；`currentMobileShortcut` 校验当前图表，原 PVT 下载仍可独立使用 |
| 自建销量合集、加减与列表 JSON | js/increment/collections.js、js/increment/lists.js、js/increment/series.js、js/increment/export.js | `normalizeLists` / `splitLists` / `rebuildCollections` / `updateCollectionSelection` → `seriesRows` / `collectionRows`；编辑与原始长表导出使用 `selectedSourceKeys` |
| 品牌筛选、同期机型批量追加（`launchPeers` / `launchMonday`）、列表多选与本周里程碑 | sales-increment.html、js/increment/lists.js | `syncBrand` → `choiceKeys` / `visibleChoiceKeys` / `choices` / `renderSelectedSummary` / `applyKeys`、`brandTopKeys`、`weeklyMilestoneKeys`、`activeLists` / `activeListKeys` |
| 选中机型编辑、草稿与长表更新 | js/increment/editor.js、js/sales-increment.js | `drawEditor` → `drawEditCell`、`saveEdit` / `openSpecialEdit`、`persistDraft`、`downloadSelected` / `downloadUpdates` → `draftChanges`（仅更新） / `downloadLongTable` → `longCSV`、`refreshDatabase` / `start` → `applySource`、`pagehide` |
| 核心计算自动化测试与 CI | tests/sales-increment.test.mjs、package.json、.github/workflows/test-increment.yml | `npm run test:increment`、`vm.runInNewContext` 加载 `js/sales-increment.js`、`T1–T5、缓存切换、tests/runtime.test.mjs`、`sales-long.csv` |

## 销量数据处理模块

| 功能 / 用户现象 | 首读路径 | 关键入口及下一跳 |
| --- | --- | --- |
| 网格编辑、特殊值、核查、撤销 | sales-data-editor.html | `renderWindow` / `commitInput` / `rememberCells` / `indexedDraft` / `openSpecial`、`runChecks`、`travelHistory`、`persistDraft` |
| 三张表表头升降序 | sales-data-editor.html | `sortableHeader` → `sortedTableRows` → `renderGrid` / `renderMaster` / `renderMarketGrid` |
| 项目/本地/GitHub/销量追踪扩展销量同步 | sales-data-editor.html、js/sales-increment.js | `publishTrackingUpdates` → `syncTracking` / `syncProject` / `syncFile` / `readGitHubSales` → `previewSync` / `parseFile` → `buildSyncPlan`、`salesContent` / `masterContent` |
| 微博销量文本导入 | js/weibo-sales-parser.js、sales-data-editor.html、scripts/studio-assets.mjs | `WeiboSalesParser.parse` → `openWeiboSalesImport` / `buildSyncPlan` → `renderSyncPlan` / `saveWeiboReport` |
| 市场份额微博导入与 AI 解析 | js/weibo-market-parser.js、sales-data-editor.html、js/market-share-data.js、worker/cloudflare-worker.mjs、worker/weibo-market-ai.mjs、studio-copy.json | `previewMarketImport` → `/admin/api/weibo-market-parse` / `normalizeMarketWeibo`（`deepseek.marketShareParser.prompt`）→ `WeiboMarketParser.parse` → `marketImportIndex` / `weiboMarketApply` |
| 管理员 D1 整表录入、删机型与 AI 填入 | sales-data-editor.html、worker/cloudflare-worker.mjs、worker/sales-editor-database.mjs、worker/ranking-editor-database.mjs、worker/model-autofill.mjs | `reviewDatabase` → `adminRoute` / `verifyAdmin` → `readEditorSheet` / `editEditorSheet` / `editRankingModels`、`renderMarketGrid`（`parseMarketShareCSV`）、`renderRankingGrid` / `loadRankings`、`renderDatabaseMaster` / `findMasterModelReferences` / `deleteMasterModel`、`openMaster` / `autofillModel` / `sanitizeAutofill`、migrations `0002`–`0004` |
| 异步草稿与保存核实 | sales-data-editor.html、js/sales-estimate-archive.js | `beginDraftRead` / `beginHistoryRead`、`setDatabasePhase` / `requestRanking` |

## 热销机型与榜单研究模块

| 功能 / 用户现象 | 首读路径 | 关键入口及下一跳 |
| --- | --- | --- |
| 研究参数面板与专题控件 | research/controller/panels.js | `createParameterPanel`、`createResearchPanel` |
| 全市场份额、品牌竞争与覆盖率 | js/market-share-data.js、research/controller/market.js、research/controller/fusion.js、research/shared/market-model.js、js/research-charts.js | `ensureMarketData` → `decodeCSV` / `parseMarketShareCSV` → `crossMarketPanel` / `fusionForScope` / `aggregateExpandedBrands` / `fillRangeControls` / `fillDualWeeks`、`research/topics/market-competition.js` / `market-coverage.js`、`marketModelRecords`、`marketCentersByPeriod`、`market-share.csv`、`js/brand-utils.js` |
| 榜单截图 OCR | sales-estimator.html、js/sales-estimator.js、js/ranking-scan.js、worker/cloudflare-worker.mjs、worker/ranking-ocr.mjs | `findRankingTitle` / `drawRankingCrop` → `recognizeRankingImage` → `alignRankingLabels`、`readRankingPeriod`、`applyRankingPeriod` |
| 截图、标定、历史与研究接入 | sales-estimator.html、js/sales-estimator.js、js/sales-estimate-archive.js | `parseImage`、`parseAmount`、`getFit`、`syncTrackingCalibrations`、`initEstimateArchive`、`openHistoryEstimateDraft` → `showHistoryEstimateDraft`、`archiveBridge` → `research/controller.js`（`initResearch`） |
| 静态资源构建与重构基线 | scripts/studio-assets.mjs、scripts/build-cloudflare.mjs、scripts/package-estimator.mjs、sales-estimator.html | `studioFiles` → `dist/studio/`；基线见 [重构方案](../archive/MODULE3_REFACTOR_PLAN.md#阶段-0-实施记录) |
| D1 当期榜单发布 | js/sales-estimate-archive.js、worker/cloudflare-worker.mjs、worker/ranking-editor-database.mjs | `buildRows` → `requestRanking` → `adminRoute` / `verifyAdmin` → `publishRanking` / `saveEditorRelease`、`migrations/0004_ranking_editor_releases.sql` |
| 排名、身份、融合与价格/代际 | js/sales-series.js、js/model-master.js、js/sales-fusion.js、js/product-research.js | `sequenceIdentity`、`fuse` / `buildPanel`、`priceBand` / `generationAgeClassifier` |
| W1–W4–W8 生命周期健康度 | research/shared/lifecycle-model.js、js/product-research.js、research/topics/lifecycle-health.js、research/controller.js、js/research-charts.js、js/sales-poster.js、js/sales-studio.js | `evaluateLifecycle`、`renderLifecycleStudy`、`drawLifecycleQuadrant` |
| 产品属性专题 | research/shared/product-aggregation.js、research/topics/ | `renderAttributeStudy`（价格带、定位、芯片、代际年龄、交叉） |
| 同档代际与替代配对 | research/controller/groups.js、research/shared/generation-pairing.js、research/topics/ | `tierPairPreset`、`fillGenerationChoices` → `comparableGeneration` |
| 研究预览、色带、双轴与跨市场图 | research/controller.js、js/research-charts.js | `research/registry.js`、`initResearch`、`drawAdjacentStackRibbons`、`drawGenerationDualAxis`、`drawDualBrandShareComparison` |
| 机型销量/排名/首发价轴与刻度 | research/controller.js、js/research-charts.js、js/sales-poster.js | `addTrackerHeading`、`renderTrackerRank`、`positionAxis`（`attributeSettings` / `ResearchCharts.lineAxis`）、`lineAxis` / `rankAxis`、`SalesChartLayout.logAxis` / `integerAxis` |
| 研究结果、上下文、注册表与快照 | research/controller.js、research/controller/publication.js、research/context.js、research/registry.js、research/ui-common.js、research/filters.js、research/preferences.js、research/snapshot.js | 专题元数据、状态失效控制、TOP K 校验、版本 2 快照组装 |
| 机型趋势与榜单生态专题 | research/topics/model-trend.js、long-tail.js、board-flow.js、brand-concentration.js | 机型销量/排名/矩阵、长尾韧性、榜单流动、品牌集中度 |
| 出图台文字元素显示与占位 | sales-estimator.html、js/poster-typography.js、charts/poster-layout.js、charts/poster-chart-layout.js、charts/poster-frame.js | `typoVisible` → `PosterTypography.visible`，仅跳过绘制 |
| 出图台面板布局 | sales-estimator.html、js/studio-panel-layout.js、studio-ui.css | `data-panel` 折叠与拖动顺序恢复 |
| 图卡模板、导出、剪贴板与 ZIP | js/sales-studio.js、studio/studio-publication.js、studio/studio-export.js、studio/zip-archive.js、js/sales-poster.js、research/snapshot.js | `snapshot.create`、`posterCopyDefaults`、`freezePublication`、`copyCardToClipboard`、`saveCardVersions`、`saveBundle`、`js/poster-export.js`（`PosterExport.copyImageBlob`、`createJob` / `checkpoint` / `exportSafeVersions`）、`js/poster-watermark.js`、`js/poster-themes.js` |
| 出图台微博文案 | studio/studio-weibo.js、worker/cloudflare-worker.mjs、worker/weibo-draft.mjs | `weiboCardData` → `initWeiboDraft` → `adminRoute` / `verifyAdmin` → `generateWeiboDraft`、`weiboStyleOptions` |
| 绘图与海报脚本加载顺序 | charts/、js/research-charts.js、js/sales-poster.js | 排版层 → 图种（先于 `ResearchCharts`）→ 海报模板（先于 `drawPoster`） |
| 图卡字体、排版与轴距 | js/poster-typography.js、charts/poster-layout.js、charts/poster-chart-layout.js、js/sales-studio.js、js/sales-poster.js、js/research-charts.js | `PosterTypography.mount` → `getVisualPreferences` / `capturePublication` → `drawPoster`、`posterRoleFit`、`posterFont`、`posterXAxisLayout` / `posterYAxisTick` / `posterAxisGutter`、`spacing` |

专题算法细节查 [热销机型与榜单研究模块架构](../MODULE3_ARCHITECTURE.md)，增量计算查 [销量增量追踪模块逻辑](../SALES_INCREMENT_LOGIC.md)，出图文案查 [公众图卡规范](../PUBLIC_POSTER_COPY_GUIDE.md)，现状差异查 [开发状态](STATE.md)。
