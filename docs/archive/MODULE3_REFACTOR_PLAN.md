> 历史设计记录。当前行为以[运行架构](../ai/ARCHITECTURE.md)和[业务决策](../ai/DECISIONS.md)为准。

# 热销机型与榜单研究模块：单文件巨石前端无损拆分架构方案（v2）

> 状态：模块拆分及发布接线已合入。阶段 0 的对照版本已锁定，基线快照采集、字段比对和人工验收待完成。
>
> 编制日期：2026-12-01
>
> 仓库：`muinocriz/smartphoneSellOut`
>
> 实证基线：远程同步后的 `master` 原子提交 `21db80a818ba24644f66a55af48b6fd4b34650ad`
>
> 范围：热销机型与榜单研究模块（`sales-estimator.html` 及其关联脚本、构建发布清单）的无损模块化重构。

---


## 阶段 0 实施记录

- 对照版本固定为 `21db80a818ba24644f66a55af48b6fd4b34650ad`。用该版本的本地静态入口 `sales-estimator.html` 读取同一提交的四份公开 CSV，并以干净的浏览器配置采集。正式站点读取持续更新的 D1，复核时应使用固定输入。
- `scripts/build-cloudflare.mjs` 为 `studioFiles` 内各文件创建目标父目录，子目录路径仍相对于 `dist/studio/`。本阶段没有新增页面脚本。按 `wrangler.jsonc` 与 Worker 源码核对，`/studio/sales-estimator.html` 进入 Worker 页面处理，静态脚本由资源服务提供，`/admin` 与 `/admin/*` 沿用现有管理员路由。
- 源码已核对。构建和浏览器人工验收、15 个专题的基线输出采集待维护者完成。根据维护者指示，合入由开发方完成，验收状态单独记录。基线输出随固定输入保存，回归比对从阶段 1 开始。

| 固定本地输入 | SHA-256 |
| --- | --- |
| `sales-estimates.csv` | `cee07933df41a5d2701fc4ecd5a1233730cf4847cfe6f14475409c96d897e1bb` |
| `model-master.csv` | `3388766dab71d73f308630614c8173bfc6c087b07ec47cbf734b169957dd207f` |
| `sales-long.csv` | `67f45494e019d7b3e4433cbdddd3b741b17ad0ab1c26c36bd3552f551b2a818e` |
| `market-share.csv` | `c2fd36831633e3fdcc1320bb507cadc31f167d77a4092445b1e4a21bb769eb45` |

| 兼容接口 | 基线定位 |
| --- | --- |
| 标定和历史存档 | `window.SalesEstimateArchive` 的 `buildRows`、`sendResearchToStudio`、`returnToStudioSource`、`updateControls`、`syncTrackingCalibrations`、`clearTrackingCalibrations`、`header`。调用点见 `sales-estimator.js` 与 `sales-studio.js`。 |
| 研究和出图 | `ResearchCharts` 为经典脚本顶层绑定，`ProductResearch` 挂载在 `window`。图卡入口为 `drawPoster`、`drawResearchChartContent` 和 `applyResearchTopicToStudio`。 |
| 静态 DOM | 以基线 `sales-estimator.html` 为准。四个页签 ID 为 `module3-tab-estimate`、`module3-tab-history`、`module3-tab-tracker`、`module3-tab-social`。主要跨脚本节点有 `archiveSelect`、`trackerScope`、`trackerChart`、`trackerExport`、`modelMasterStatus`、`socialStudio`、`studioReturnSource`、`researchTemplateChooser`、`exportInsight`、`exportChartData`、`downloadAllCards`。 |
| 动态 DOM | 以基线 `sales-estimate-archive.js` 的 `initResearch` 为准。参数与结果关键节点包括 `trackerSampleMode`、`trackerStart`、`trackerEnd`、`researchChart`、`researchRows`、`researchNotice`、`researchExport`、`researchDirectPNG`。专题选择器使用 `data-template="research:<key>"`。 |

基线采集时，逐专题用「用当前专题生成图卡」进入出图台，并保存「下载完整专题统计 CSV」「下载图表显示数据 CSV」和发布包里的「发布清单.json」。`researchSnapshot()` 输出的原始字段可在该专题已进入出图台后从浏览器控制台用 `copy(JSON.stringify(capturePublication([socialState.template], socialData()).research, null, 2))` 另存。记录样本口径、起止周和专题参数，复核使用同一组设置。生命周期分别记录原榜与扩展样本、W4/W8 的可发布结果或未准入提示。

---

## 1. 架构目标与“无损拆分”原则

当前模块已具备技术分层（数据序列、扩展融合、图表、海报、工作台），但核心业务逻辑仍高度集中在 `sales-estimate-archive.js`（2,629 行，其中 `initResearch()` 独占 2,102 行）的单一闭包中，且 `research-charts.js` 与 `sales-poster.js` 存在隐式全局双向依赖。

本方案坚持 **“技术分层 + 专题独立 + 无构建工具渐进演进”**，以**零业务行为变更（无损拆分）**为第一约束：

1. **职责边界清晰**：历史存档、研究控制器、15 个研究专题、公共算法、绘图组件、海报排版与发布工作台各司其职。
2. **单一事实来源**：同一专题的网页预览、直出 PNG、发布图卡与 CSV/ZIP 共享同一份标准化研究结果；跨专题共享算法（市场模型、代际配对、属性聚合、完整销售周）只维护一处。
3. **零构建迁移前提**：不引入框架、打包器或全站 ES Modules；继续使用经典 `<script>`，通过统一命名空间与显式依赖顺序实现严格模块边界。
4. **严格兼容红线**：不改动统计口径、CSV 协议、本地配置 schema、发布快照 `schemaVersion: 2`、DOM ID、视觉排版与现有全局 API。
5. **可验证无损**：以“重构前基线快照（Golden Snapshot）+ 字段级比对”作为每阶段合入门槛，确保每批次可独立回退。

---

## 2. 最新基线现状与实证依赖分析

### 2.1 文件规模与重构优先级（基于 `21db80a` 实测）

| 文件 | 行数 | 当前职责与主要瓶颈 | 优先级 |
| --- | ---: | --- | --- |
| `sales-estimate-archive.js` | 2,629 | 历史存档、自动标定、D1 发布与 15 个研究专题共享 IIFE 闭包 | P0 |
| `research-charts.js` | 1,279 | 通用绘图与复杂专题图种集中；延迟调用 `sales-poster.js` 30+ 排版原语 | P1 |
| `sales-poster.js` | 768 | 排版原语、榜单模板、专题图卡分发与直出 PNG 混合；反向调用 `ResearchCharts` | P1 |
| `sales-studio.js` | 705 | 工作台状态、默认文案、微博草稿、冻结快照、导出与偏好恢复混合 | P2 |
| `sales-estimator.html` | 506 | 4 个 Tab 骨架、内联 CSS 与脚本加载拓扑；研究控件另由 JS 动态生成 | P2 |
| `product-research.js` | 426 | 属性统计分类与 `evaluateLifecycle()` 生命周期评级混合 | P2 |
| `sales-estimator.js` | 416 | 截图标定与 OCR 共存，暂非主要瓶颈 | P3 |
| `sales-chart-layout.js` | 349 | 跨模块共用整数/对数刻度与导出排版，保持稳定 | 保留 |
| `studio-ui.css` | 293 | 公共与工作台样式，按维护需要整理 | P3 |
| `sales-series.js` | 182 | 纯序列与 CSV 逻辑 | 保留 |
| `studio-panel-layout.js` | 148 | 出图台面板折叠、拖拽排序与本地恢复 | 保留 |
| `poster-typography.js` | 132 | 图卡字号、字体、间距配置与布局审计 | 保留 |
| `market-share-data.js` | 116 | 全市场份额解析与校验 | 保留 |
| `sales-fusion.js` | 105 | 扩展销量融合 | 保留 |
| `studio-preferences.js` | 28 | 本地配置读写工具 | 保留 |

### 2.2 实证发现的四大隐式耦合（拆分前必须显式化）

1. **`initResearch()` 闭包共享状态与中央分支（`sales-estimate-archive.js` L246–2347）**：
   - 共享状态：`researchView`、`trackerData`、`activeExpanded`、`masterCatalog`、`trackedSales`、`fusionCache`、`marketCache`。
   - 共享结果槽：`researchPublicationChart`、`researchPublicationTable`、`researchExportRows`、`trackerPublicationChart`、`trackerPublicationRank`。
   - 中央路由分支：`setResearchView()`、`renderResearchContent()`、`syncResearchEditors()`、`researchSnapshot()`、`researchTable()`、`saveResearchPreferences()` 均硬编码多个专题 `key`。
2. **`research-charts.js` ↔ `sales-poster.js` 双向隐式全局依赖**：
   - 加载顺序上 `research-charts.js` 先于 `sales-poster.js`，但运行时 `research-charts.js` 直接调用定义在 `sales-poster.js` 中的 30+ 个顶级符号（`MOBILE_POSTER_TYPE`、`POSTER_DESIGN`、`POSTER_SPACE`、`CANVAS_NUMERIC_PATTERN`、`NUM_FONT`、`CJK_FONT`、`posterFont`、`posterBodyWeight`、`posterReadabilityMin`、`posterDp`、`posterTypeSize`、`posterRoleFit`、`posterRoleFitBounded`、`posterRoleCanvas`、`posterRoleMeasure`、`posterRoleWrap`、`posterRoleBlock`、`posterAxisGutter`、`posterAxisLegendDistance`、`posterXAxisLayout`、`posterXAxisTick`、`posterYAxisTick`、`posterAxisText`、`posterAxisMeasure`、`posterAxisFont`、`posterWeekLabel`、`posterWeekLayout`、`posterLineLegend`、`posterSpacedTicks`、`posterFitText`、`posterCaption`、`posterLegendMeasure`、`posterCompactLegendText`、`mobilePosterActive`、`auditIssue`）。
   - 同时 `sales-poster.js` 反向调用 `ResearchCharts.*` 以及 `drawBrandComposition`、`drawBrandContributionPair`、`drawCoverageLayers`、`drawLifecycleQuadrant`、`drawTailScatter`、`drawResearchHeatmap`、`drawGenerationDualAxis`、`drawDualBrandShareComparison`。
   - **结论**：必须先将公共排版原语下沉至独立底层模块并置于 `research-charts.js` 之前加载，才能无损拆分图表与海报。
3. **跨文件隐式全局契约**：
   - `sales-estimate-archive.js` 对外冻结 `window.SalesEstimateArchive`（7 个成员：`buildRows`、`sendResearchToStudio`、`returnToStudioSource`、`updateControls`、`syncTrackingCalibrations`、`clearTrackingCalibrations`、`header`），被 `sales-estimator.js` 与 `sales-studio.js` 调用。
   - 内部存档与研究层通过 `research = { refreshTracker, sendResearchToStudio, resetIdentities }` 通信。
   - 隐式消费 `sales-estimator.js` 全局辅助（如 `$`、`ds()`、`e()`、`notify()` 等）以及 `sales-studio.js` 的全局函数（如 `applyResearchTopicToStudio`、`leaveResearchStudio`）。
4. **构建脚本子目录复制约束（实测硬阻塞）**：
   - `scripts/build-cloudflare.mjs` 第 50–56 行对 `studioFiles` 直接执行 `copyFile(assetSource(file), join(dist, 'studio', file))`，**未调用 `mkdir(dirname(destination), { recursive: true })`**。
   - 引入任何子目录脚本（如 `research/...`）前，必须先改造 `scripts/build-cloudflare.mjs` 自动创建父目录，并核对 `cloudflare-worker.mjs` 对 `/studio/*` 子路径的静态资源透传与 Access 访问控制。

---

## 3. 目标模块化架构

```mermaid
flowchart TD
    HTML["sales-estimator.html (脚本拓扑与 DOM 骨架)"]
    HTML --> Layer0["L0 基础工具与数据层 (csv/iso/series/master/tracking/fusion/market/prefs/copy)"]
    Layer0 --> Layer1["L1 共享排版原语 (sales-chart-layout / poster-typography / poster-layout / poster-chart-layout)"]
    Layer1 --> Layer2["L2 绘图组件层 (research-charts/* + 兼容入口 ResearchCharts)"]
    Layer2 --> Layer3["L3 海报与导出层 (ranking-poster / research-poster / poster-png-export + sales-poster.js)"]
    Layer3 --> Layer4["L4 标定与发布工作台 (sales-estimator.js / studio/* + sales-studio.js)"]
    Layer4 --> Layer5["L5 研究共享服务与专题层 (research/shared/* + research/topics/*)"]
    Layer5 --> Layer6["L6 研究控制器与存档入口 (research/controller.js + sales-estimate-archive.js)"]
```

### 3.1 无构建工具下的经典 `<script>` 模块协议

为避免拆分后污染全局作用域或引发脚本加载顺序隐患，所有新拆模块统一采用 **IIFE + 单一命名空间挂载** 规范：

```js
// 统一入口命名空间：window.SalesResearch（研究层）
// 约定每个文件独立 IIFE，只读消费上游命名空间，显式注册自身能力
(function (root) {
  'use strict';
  const NS = root.SalesResearch || (root.SalesResearch = {
    shared: {},
    topics: new Map(),
    registry: null,
    controller: null
  });
  // 注册专题或共享服务...
})(window);
```

- **禁止**新文件再向 `window` 散落无前缀顶级函数或变量。
- **启动依赖断言**：控制器初始化时校验已注册专题数（15 个）与必需共享服务是否齐全，缺失即通过 `reportResearchError()` 给出明确文件级诊断，不拖垮历史榜单与标定 Tab。
- **现有外部契约 100% 保留**：`window.SalesEstimateArchive`、`ResearchCharts`（经典脚本顶层绑定）、`window.ProductResearch`、`drawPoster`、`drawResearchChartContent` 等既有全局入口继续通过兼容壳保留。

### 3.2 建议目录结构（按阶段渐进落盘）

```text
sales-estimator.html
sales-estimator.js
sales-estimate-archive.js          # 保留历史存档、自动标定、D1 发布及 window.SalesEstimateArchive 兼容壳
research/
  namespace.js                     # 初始化 window.SalesResearch 与基础断言
  registry.js                      # 唯一专题注册表（驱动研究导航 + 出图台选择器）
  context.js                       # 只读研究上下文（数据版本、样本口径、周历、缓存失效）
  filters.js                       # 公共参数、属性筛选、TOP K 完整性校验
  preferences.js                   # 专题配置读写协调（保持现有 localStorage schema）
  snapshot.js                      # 标准化结果 → schemaVersion: 2 发布快照适配
  ui-common.js                     # 公共表格、CSV 元数据组装、提示与错误隔离
  controller.js                    # 生命周期、竞态保护、渲染与出图调度
  shared/
    market-model.js                # marketModelRecords()、marketCentersByPeriod() 等纯计算
    generation-pairing.js          # 前代识别、comparableGeneration、tierPairPreset
    product-aggregation.js         # 属性分组、固定组/当期分组、价格分界线聚合
  topics/                          # 15 个独立专题模块（保持原 key 不变）
    model-trend.js                 # key: model
    generation-replacement.js      # key: generation
    tier-comparison.js             # key: tier
    product-structure.js           # key: structure
    price-band.js                  # key: price
    brand-position.js              # key: position
    chip-platform.js               # key: chip
    multidimensional.js            # key: cross
    lifecycle-health.js            # key: lifecycle
    long-tail.js                   # key: tail
    generation-age.js              # key: age
    board-flow.js                  # key: flow
    brand-concentration.js         # key: brand
    market-coverage.js             # key: coverage
    market-competition.js          # key: dual
charts/                            # 阶段 5 拆分目标（保留 research-charts.js 与 sales-poster.js 兼容壳）
  poster-layout.js                 # 下沉：尺寸、间距、安全区、布局审计、字体与角色测量
  poster-chart-layout.js           # 下沉：轴距、刻度、周次、图例、堆叠数值排版
  research-chart-core.js           # 比例尺、标记、点段数据
  research-chart-lines.js          # 折线、排名、双轴
  research-chart-composition.js    # 品牌结构、堆叠、相邻色带
  research-chart-market.js         # 跨市场双周贡献、覆盖率分层
  research-chart-lifecycle.js      # 生命周期象限、长尾散点
  research-chart-heatmap.js        # 热力矩阵与移动端适配
  research-chart-board-flow.js     # 榜单流动图
studio/                            # 阶段 6 拆分目标（保留 sales-studio.js 兼容壳）
  studio-poster-copy.js
  studio-weibo.js
  studio-publication.js
  studio-export.js
  studio-publication-preferences.js
```

> 说明：目录结构为终态蓝图，按阶段渐进创建，不要求一次建齐；每次新增文件必须同步 `studio-assets.mjs` 中的 `studioFiles` 清单。

---

## 4. 核心接口协议设计

### 4.1 专题标准接口（Topic Contract）

```js
// 每个专题模块向 window.SalesResearch.topics 注册一个纯声明+纯计算对象
{
  id: 'lifecycle',                    // 保持原 researchViews key
  title: 'W1–W4–W8 生命周期健康度',
  category: '生命周期研究',            // 保持原五类导航顺序
  capabilities(ctx) {                 // 支持动态条件判断，而非静态布尔值
    return {
      usesRawRank: false,
      supportsExpanded: true,
      usesTopK: false,
      usesAttributeFilters: true,
      usesLifecycleAxis: false,
      crossMarket: false
    };
  },
  mount(container, services) {        // 创建专题专属控件；禁止隐式触发全局重算
    return { unmount() {}, syncControls(ctx, settings) {} };
  },
  readSettings() { /* 返回纯 JSON 可序列化专题参数 */ },
  restoreSettings(saved) { /* 仅恢复控件值，由控制器统一调度重算 */ },
  compute(ctx, settings) { /* 纯计算，返回标准化 Result；禁止读写 DOM 或全局槽位 */ },
  render(result, view) { /* 仅消费 result，调用公共绘图与表格组件 */ },
  publicationMeta(result, ctx, settings) { /* 返回专题专属 CSV 元列与快照 config.topic */ }
}
```

### 4.2 标准化专题结果（Result Contract）

```js
{
  topicId: 'lifecycle',
  status: 'ready',          // 'ready' | 'empty' | 'invalid' | 'error'
  chart: null,              // 沿用既有图种对象（含 kind 及全部字段）
  table: { headers: [], rows: [] },
  effectivePeriods: [],
  chartRange: '',
  selectedRange: '',
  summary: '',
  description: '',
  detail: '',
  note: '',
  chartNote: '',
  diagnostics: []           // 如未准入诊断、趋势异常提示等
}
```

- **失效清空铁律**：当 `status !== 'ready'` 或异步请求序号（`requestSeq`）过期时，控制器自动丢弃结果、清空当前可发布状态并禁用导出按钮，彻底消除残留导出风险。
- **纯表格专题兼容**：`chart === null` 且 `table.rows.length > 0` 的有效专题（如长尾/生命周期诊断表）按既有准入规则放行统计表与 CSV 导出。
- **快照冻结隔离**：`research/snapshot.js` 消费 `ctx + result + topic.publicationMeta()` 生成与现状字段完全一致的 `schemaVersion: 2` 快照；冻结后深拷贝/只读化，确保切换专题、改参数或刷新数据绝不影响已冻结内容。

---

## 5. 分阶段无损迁移路线图

每阶段形成独立、可回退的提交；**必须完成人工验收及基线快照比对后**方可进入下一阶段。

| 阶段 | 核心任务 | 前置/关键约束 | 验收门槛（无损标准） | 风险 |
| --- | --- | --- | --- | --- |
| **0. 基线固化与构建铺路** | 1. 固定 `HEAD` 与现有全局 API / DOM ID 依赖清单。<br>2. 改造 `scripts/build-cloudflare.mjs` 支持 `studioFiles` 子目录自动 `mkdir`。核对 `cloudflare-worker.mjs` `/studio/*` 静态路由。<br>3. 为 15 个专题录制“重构前基线快照包”（`researchSnapshot` JSON + 统计 CSV + 图表 CSV）。 | 零业务代码改动 | 本地构建产物完整，`/studio/` 子目录资源可正常访问且 Access 边界不变 | 低 |
| **1. 存档与研究控制器解耦** | 将 `initResearch()` 整体迁入 `research/controller.js`，通过显式 `archiveBridge` 对象与 `sales-estimate-archive.js` 交互；保留 `window.SalesEstimateArchive` 全部 7 个成员与异常隔离。 | 暂不修改专题内部实现 | 4 个 Tab 正常切换；研究异常不影响存档/标定；15 个专题基线快照 100% 一致 | 中高 |
| **2. 建立注册表、上下文与首个试点专题** | 落地 `namespace.js`、`registry.js`、`context.js`、`filters.js`、`snapshot.js`、`ui-common.js`；首个迁移 **`lifecycle`** 专题作为协议验证。 | 新旧专题双轨共存，但 `lifecycle` 仅保留新实现 | `lifecycle` 双数据源、W4/W8、约束估算、未准入诊断及出图快照与基线逐字段一致 | 高 |
| **3. 共享计算抽离与分批迁移其余 14 专题** | 按 4 个子批次推进：<br>• **3A**：抽 `shared/market-model.js`，迁移 `coverage`、`dual`（验证 `price` 共享中心值一致）。<br>• **3B**：抽 `shared/product-aggregation.js`，迁移 `price`、`position`、`chip`、`cross`、`age`、`structure`。<br>• **3C**：抽 `shared/generation-pairing.js`，迁移 `model`、`generation`、`tier`。<br>• **3D**：迁移 `tail`、`flow`、`brand`。 | 每迁完一个专题立即移除旧分支，不长期保留双份统计逻辑 | 每批所有专题的基线快照 JSON + 统计 CSV 与重构前完全一致 | 高 |
| **4. 清理中央分支与统一偏好/快照** | 移除 `controller.js` 中所有残留的专题 `key` 特判，统一由 `registry` + 专题 `capabilities()` 驱动导航、控件显隐、偏好恢复与发布适配。 | 保持既有 `localStorage` 键名与 schema | 旧本地配置无感恢复；新增专题不再需要改动控制器核心分支 | 中 |
| **5. 打破图表↔海报循环依赖并拆分** | **先下沉**：将 `sales-poster.js` 中 30+ 公共排版原语拆入 `charts/poster-layout.js` 与 `charts/poster-chart-layout.js`，置于 `research-charts.js` 之前加载。<br>**再拆分**：按图种拆分 `research-charts.js`，按模板拆分 `sales-poster.js`（保留 `ResearchCharts`、`drawPoster`、`drawResearchChartContent` 兼容壳）。 | 严格单向依赖：布局原语 → 图表组件 → 海报模板/PNG 导出 | 全部专题的网页预览、直出 PNG、3:4/9:16 图卡、布局审计与安全区行为无像素/排版回归 | 中高 |
| **6. 工作台拆分与尾项整理** | 拆分 `sales-studio.js`（文案、微博、冻结发布、导出、偏好）；按调用方向决定 `product-research.js` 中生命周期算法拆分；按需整理 `studio-ui.css`；同步全部认知文档。 | 保持返回来源与切换来源语义差异 | 导出 PNG/剪贴板/CSV/ZIP、微博草稿、方案恢复全通过；文档同步完成 | 中 |

---

## 6. 兼容性与统计口径红线（12 条不可违背）

1. **标识稳定**：15 个专题 `key`、五类导航顺序、DOM ID、`window.SalesEstimateArchive` 与既有全局兼容 API 保持不变。
2. **配置兼容**：本地配置 schema、视觉偏好与发布方案恢复规则不变，仅拆文件不升级配置版本。
3. **协议兼容**：发布快照 `schemaVersion: 2`、图表 `kind`、CSV 表头、有效自然周、缺失值（`null` / 留空）、插补标记、单位及 ZIP 清单结构不变。
4. **样本隔离**：原始榜单与扩展样本严格区分；扩展样本不是全市场，不反算原始排名，不将无记录补零。
5. **完整性顺序**：固定 TOP K 完整性校验必须先于属性筛选，缺名次周次不得隐式纳入。
6. **样本口径联动**：切换固定原榜专题、返回后的扩展模式及按模式保存的参数保持原行为；`lifecycle` 双数据源与 W4/W8 准入按现行口径逐项核对。
7. **主数据规则**：原始身份、合并条目、永久机型 ID、前代关系、首发价及未知属性处理不变。
8. **时间轴语义**：完整销售周与自然周映射不变，不补造 P0/W1，不混淆区间累计与上市累计。
9. **跨市场模型**：保留六大集团联合必要下界、苹果锚点、SKU 约束、趋势检查、可行区间与无上界处理（非统计置信区间）。
10. **数据与字体保护**：保留 `market-share.csv` 解析、D1/本地 CSV 读取路径、缓存失效、`ImageFonts.guard` 字体授权保护。
11. **构建与安全边界**：同步更新 `studio-assets.mjs` 与 `scripts/build-cloudflare.mjs`；核查根路径、`/studio/`、GitHub Pages 与 Cloudflare Access 边界，绝不扩大受保护资源的公开范围。
12. **仓库工作约定**：遵循 `AGENTS.md`（先 `git pull --autostash`，默认提交 `master`，测试由维护者执行，设计变更先示意再改源码）。

---

## 7. 无损验证与人工验收清单

### 7.1 基线快照无损比对法（每阶段必做）

1. **阶段 0 采集基线**：在未改业务代码前，选定固定数据快照与代表性参数，为 15 个专题分别导出统计 CSV、图表 CSV 与冻结后的发布清单 JSON（`manifest.json`），存为本地对照样本（不提交入库）。
2. **逐批回归比对**：每完成一个阶段/批次，在相同参数下重新导出并做文本 diff：
   - 统计表行序、数值精度、缺失值、元数据列完全一致；
   - 发布清单 JSON 中 `schemaVersion`、`config`、`chart.kind`、`effectivePeriods`、`summary` 字段完全一致；
   - 仅在统计结果 100% 一致后，再抽检视觉与图卡排版。

### 7.2 人工验收核心项

- **基础与异常隔离**：4 个 Tab 加载/切换正常；刻意触发单专题错误时历史榜单与标定不受影响，且无法导出残留结果；快速切换专题或重载数据时旧异步请求不覆盖新状态。
- **15 个专题口径**：覆盖机型趋势（销量/原榜排名/双图/矩阵/对数轴）、代际与同档配对、属性研究（固定组/当期分组/价格分界线/全市场份额/多维交叉）、生命周期（双源/W4/W8/约束估算/未准入诊断）、长尾与榜单流动（在榜率外环弧/须线/首次回榜）、品牌集中度、跨市场（5 层销量/双覆盖率区间/三层份额变化/SKU 与趋势检查）。
- **出图与发布**：预览、直出 PNG、3:4 与 9:16 图卡数据一致；安全区仅作用于发布图卡；剪贴板复制、双版本导出、ZIP 打包、字体保护、微博草稿及方案恢复均正常。
- **构建与部署**：`scripts/build-cloudflare.mjs` 正确输出含子目录的 `dist/studio/` 产物；本地静态服务、Cloudflare Workers 与 GitHub Pages 均无 404 或脚本顺序错误。

---

## 8. 完成定义与文档同步

**完成定义（以架构目标而非行数阈值判定）：**
- 历史存档与研究控制器彻底解耦；15 个专题均为独立模块，常规新专题只需新增专题文件并注册。
- `research-charts.js` 与 `sales-poster.js` 的双向隐式依赖被单向分层替代。
- 所有阶段通过基线快照比对与维护者人工验收，无未经批准的口径或 UI 变更。

**同步文档范围：**
- `docs/ai/CODE_MAP.md`：更新拆分后的文件入口与符号索引。
- `docs/ai/ARCHITECTURE.md` 与 `docs/MODULE3_ARCHITECTURE.md`：更新模块化结构与资源发布路径。
- `docs/ai/STATE.md`：按阶段记录实际提交 SHA 与待验收项。
- 各阶段的实际提交和验收状态记录在 [开发状态](../ai/STATE.md)。
