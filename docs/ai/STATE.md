# 开发状态 · 2026-11-29

主站部署防误操作：2026-12-04 21:54 的 Wrangler 手动版本 `4fc5e136` 覆盖 master 自动构建 `09b32bfe`，具体终端来源未确认。新增根目录部署拒绝与 Wrangler CI 构建保护，MCP 显式目标不变；待维护者验收自动部署及查询，未执行测试。见 `scripts/guard-worker-deploy.mjs`（随本次改动）。

独立 AI 数据读取 MCP 已新增（`services/data-mcp/`，随本次改动）；尚未部署及连接客户端，待用户验收。操作见 [AI 数据读取](DATABASE_ACCESS.md)。

热销机型与榜单研究模块出图台支持面板折叠、拖动排序和浏览器本地恢复（studio-panel-layout.js，随本次改动，待用户验收）。


业务核对基线为 master 的 `80aa912f621bf0b30eda942da902a805710d5e00`。下表区分已提交的实现与人工验收。后续接手先比较基线到当前 HEAD 涉及本任务的路径；完整历史见 [CHANGELOG](../../CHANGELOG.md)。

| 范围 | 已提交状态或已知问题 | 对应提交 / 核对点 |
| --- | --- | --- |
| 销量数据处理模块 · 表头排序 | 扩展销量表、机型表与市场份额表已接入升降序切换，待用户验收排序后的编辑与批量粘贴。 | 随本次改动，`sortableHeader` / `sortedTableRows` |
| 热销机型与榜单研究模块 · 历史榜单重新估算 | 历史回填、机型更名、重标定及整期保存已接入，待人工验收。 | 随本次改动，`openHistoryEstimateDraft` / `publishRanking` |
| 热销机型与榜单研究模块 · 专题调度与微博文案 | 用户切换页签、专题、有效参数或出图台模板时，旧专题发送失效。微博草稿响应需匹配图卡、风格、有效提示词与草稿文本。待人工验收。 | 随本次改动，`research/context.js`、`research/controller.js`、`studio/studio-weibo.js` |
| 销量增量追踪模块 · 追踪图导出 | 下载与剪贴板共用单任务锁，PNG 根据点击时的数据、主题、控件与附注生成。待人工验收。 | `53dbd8c`，`captureChartExport` / `runChartExport` |
| 销量数据处理模块与热销机型与榜单研究模块 · 异步读写 | 异步导入、刷新与发布回读保护读取期间的本地草稿。保存结果不明时复用只读核对，版本冲突或登录失效后停用旧确认。待人工验收。 | `d29ae0e`、`4909b1d`，`sales-data-editor.html`、`sales-estimate-archive.js` |
| 热销机型与榜单研究模块 · 出图工作台拆分 | 文案、微博草稿、冻结快照、导出作业及偏好分文件维护。生命周期评级算法从属性模块迁出，原 `ProductResearch` 接口继续聚合导出。待核对图卡、ZIP、草稿、方案和来源恢复。 | `8600a7e`，`studio/`、`research/shared/lifecycle-model.js` |
| 热销机型与榜单研究模块 · 按图种与海报模板拆分 | 折线、堆叠、跨市场、生命周期、热力图、榜单流动已分文件。榜单与研究海报模板、研究直出 PNG 已拆分，待核对预览和导出。 | `d74f7ed`，`charts/` |
| 热销机型与榜单研究模块 · 结果与配置协调 | 研究预览与导出共用带专题标识的结果。已拆分统计列、配置读写、TOP K 校验和快照组装，待基线逐字段比对。 | `40fa0c3`，`research/ui-common.js` / `research/snapshot.js` |
| 热销机型与榜单研究模块 · 机型趋势与榜单生态 | 机型趋势、长尾韧性、榜单流动和品牌集中度已有独立入口。15 个专题的主要渲染逻辑均已迁出，控制器仍协调参数和发布配置。待核对输出和交互。 | 随本次改动，`research/topics/` |
| 热销机型与榜单研究模块 · 代际与结构专题 | 已拆分代际替代、同档对比和产品结构，前代识别及双边可比性共用。待比对自然周、完整销售周与扩展样本。 | `71937c1`，`research/shared/generation-pairing.js`、`research/shared/group-summary.js` |
| 热销机型与榜单研究模块 · 产品属性专题 | 已拆分价格带、品牌定位、芯片平台、代际年龄、多维交叉，属性表格、趋势和矩阵共用聚合逻辑。待比对五个专题及全市场价格带。 | `6c82630`，`research/shared/product-aggregation.js`、`research/topics/` |
| 热销机型与榜单研究模块 · 跨市场专题 | 覆盖率与双周/多周品牌竞争分别由专题文件渲染，共用市场数据及区间模型。待比对原榜、扩展样本和导出字段。 | `f3c2e66`，`research/topics/market-coverage.js`、`research/topics/market-competition.js` |
| 热销机型与榜单研究模块 · 图表与海报排版依赖 | 布局、轴、图例和堆叠原语先于图表及海报加载，两者共用一套画布审计状态。待核对预览、直出 PNG 与两种比例发布图卡。 | 随本次改动，`charts/poster-layout.js`、`charts/poster-chart-layout.js` |
| 热销机型与榜单研究模块 · 专题能力与发布快照 | 固定专题能力集中到注册表，控制器按当前控件状态处理动态规则。版本 2 快照及统计 CSV 发布列由独立模块组装，待基线逐字段核对。 | `92136fa`，`research/registry.js`、`research/snapshot.js` |
| 热销机型与榜单研究模块 · 共享市场模型 | 覆盖率、品牌竞争及价格带读取同一市场区间计算。待核对原始 TOP30、扩展样本及价格带市场份额的基线。 | `0e1bbfc`，`research/shared/market-model.js` |
| 热销机型与榜单研究模块 · 生命周期专题拆分 | 专题导航与发布选择器共用注册信息，生命周期计算和控件渲染已拆到专题文件。待核对原榜与扩展样本的 W4/W8 快照。 | `2dbade2`，`research/registry.js`、`research/topics/lifecycle-health.js` |
| 热销机型与榜单研究模块 · 重构阶段 1 | 已迁移研究控制器并接入页面与发布清单。待维护者验收四个页签、故障隔离及 15 个专题的输出对照。 | `research/controller.js` / `archiveBridge`，随本次改动 |
| 热销机型与榜单研究模块 · 重构阶段 0 | 已准备静态构建的子目录复制，锁定基线提交、输入校验值及兼容接口。待维护者采集 15 个专题的基线输出并验收构建、静态资源与访问路径。 | 基线 `21db80a`；`scripts/build-cloudflare.mjs`，`b754dc5`；[重构方案](../MODULE3_REFACTOR_PLAN.md#阶段-0-实施记录) |
| 销量增量追踪模块与热销机型与榜单研究模块 · 开源出图字体 | 统一使用固定版本 Noto Sans SC、Noto Serif SC、IBM Plex Mono（精简为 400–700 字重），已校验并封装为带短哈希的 WOFF2 与 OFL 许可、字形清单一起随仓库提交（`image-fonts/`），构建直接复用并写入 `_headers` 不可变缓存；前端首屏预热小体积 IBM Plex Mono（约 160 KB），中文字体保持导出按需加载 + Cache Storage 本地持久化缓存（命中缓存时零流量预热），导出加载失败或字符不支持时阻止下载。待用户验收构建发布、桌面/手机 PNG、专题直出、图卡及 ZIP、衬线/等宽配置、二次访问缓存复用与异常字符。 | `35d6787`、`ce60379`、`a0969fe`；`875d1aa`，`ImageFonts.prepare` / `prepareImageFonts` |
| 共用 CSV 读写 | 三个模块、Worker 与 Node 共享 CSV 语法。待用户核对本地导入、独立草稿恢复、发布包和同源数据的快照散列。 | `CsvUtils`，`40d7d4e` |
| 共用 ISO 自然周 | 编辑器、销量微博解析、Worker 和研究计算复用 ISO 周起点。待用户核对跨年、有效及无效的第 53 周和宽表缺省年份。 | `IsoSalesWeek.isoWeekMonday`，`b84fee5` |
| 共用销量长表结构与校验 | 页面、Worker 和 GitHub 同步复用列规范、类型与记录校验。待用户核对不同入口的列名、数值和重复记录兼容。 | `SalesLongData`，`7f52627` |
| 销量数据处理模块 · D1 录入 | 管理员入口复用现有编辑器，扩展销量表和机型表可以核对整表变更后保存。正式库需应用发布记录迁移，待用户验收保存、冲突保护和公开页面刷新。 | `reviewDatabase` / `editEditorSheet`，`85fe686` |
| 销量数据处理模块 · D1 市场份额录入 | 管理员可以编辑周度份额并确认发布，复用全市场研究的份额校验。待应用 0003 迁移并由用户验收。 | `renderMarketGrid` / `validateMarketShares`，`a282400` |
| 销量数据处理模块 · GitHub 扩展销量表导入 | 后台按机型、周次和销量类型核对 master 上的长表，应用到草稿后确认发布。待用户验收特殊值覆盖与仅在库记录保留。 | `readGitHubSales` / `buildSyncPlan`，`c2b12e0` |
| 销量数据处理模块 · 管理员本地长表导入 | 「数据表 → 从本地导入」识别扩展销量长表，复用增量合并。待用户验收累计、周增量、不同运算符的冲突确认以及仅在库记录保留。 | 随本次改动，`syncFile` / `previewSync` |
| 销量数据处理模块 · 市场份额微博导入 | 多周解析、月报跳过、ISO 日期核对、字段级冲突预览和草稿合并（已有周默认全部覆盖，支持逐项保留、仅显示差异及合并结果，应用前校验）；可选 DeepSeek 标准化及配置提示词（华为集团含星芒，口径不明拒绝），AI 结果仍经原解析器校验，新增周须人工勾选。待用户验收及生产部署。 | `WeiboMarketParser.parse` / `weiboMarketApply`，`cbb1ef8`；`previewMarketImport` / `normalizeMarketWeibo` 随本次改动 |
| 销量数据处理模块 · 微博文本导入 | 后台粘贴多个数据块，解析及逐行报告、批内去重、冲突确认、批量草稿合并；待用户验收格式漂移、异常报告、撤销及生产部署。 | `b88689a` / `f7263369` / `4facddc`，`WeiboSalesParser.parse` / `buildSyncPlan` |
| 热销机型与榜单研究模块 · D1 榜单发布 | 截图标定后可发布或整期替换榜单，使用 Access 管理员身份和数据库版本核对。待应用 0004 迁移并由用户验收。 | `requestRanking` / `publishRanking`，`fee3ae0` |
| 销量增量追踪模块 · 品牌筛选与跨品牌机型列表 | 已移除「近12周新机」列表及相关逻辑。首次载入及点击「全部品牌」不再自动选中任何列表，直接按每品牌近期精确周增量最高（`brandTopKeys`）选中各品牌 1 款机型；点击具体品牌时自动勾选该品牌最近4周至少有1条数据的机型。自动列表（本周里程碑、跨期里程碑）与自建列表改为多选并集模式（`activeLists` / `activeListKeys`），支持同时勾选多个列表、多选删除自建列表，列表增减或里程碑间隔变化时自动更新折线图周期。全部品牌视图按品牌分行分组展示，支持类别快筛、关键词搜索、开售日排序与跨品牌已选摘要条。待用户验收。 | `d29a4ce`、`0f3bf19`；`brandTopKeys` / `activeLists` / `activeListKeys` / `renderLists` / `syncBrand`（随本次改动） |
| 销量增量追踪模块 · 逐周明细 | 已移除底部单机逐周明细及其展示字段。图例点击继续高亮对应曲线。待用户验收。 | `0461e2e`，`draw` / `seriesRows` |
| 销量增量追踪模块 · 编辑 | 已选机型同表编辑，普通格填精确值，特殊类型从弹窗录入。待用户验收多机型切换及导出后由销量数据处理模块导入。 | `b735920`，drawEditor / openSpecialEdit |
| 销量增量追踪模块 · 导航 SVG 冲突 | GitHub 图标加入后，销量增量追踪模块全局 SVG 查询误将图表画入导航，且全局 SVG 样式放大图标。改为专用 incrementChart ID，图标尺寸独立；待用户验收。 | `782a2c6`，`render` / `screenChart` / `incrementChart` |
| 销量增量追踪模块 · 轴范围 | 网页、桌面导出采用整数刻度，随后收紧纵轴顶部留白。切换指标、横轴或机型列表（含多选增删列表、删除自建列表及修改已选里程碑间隔）时恢复所选机型的全部周期。默认载入、增删勾选机型/切换品牌/全选/每品牌最高时均自动执行全部周期范围计算，避免销量周横轴停留在旧起止周导致新添机型只见图例不见折线；待用户验收。 | `2c4c7c9` → `2295401`；横轴 `6d4f8e0`、`675eecb`；列表 `16d0df3`、`a5f6b72`；选机自动全部周期 `choices` / `applyKeys` / `syncBrand`，`bc7c067`；多选列表重置周期随本次改动 |
| 热销机型与榜单研究模块 · 研究导航 | 曾因删除标题后初始化代码仍依赖 h2，导致研究导航中断；已有修复。研究导航按 `initResearch` 的容器定位，架构指南已同步。 | 标题删除 `438db01`；修复 `be9d580` |
| 热销机型与榜单研究模块 · 深色显示与图卡标题 | 控件对比度、金额校验提示主题已调整；跨模块专题出图标题已缩短。 | `7fbd363`、`5681704`、`21f162b` |
| 热销机型与榜单研究模块与销量增量追踪模块 · 动态整数刻度 | 热销机型与榜单研究模块线性折线、散点、销量堆叠、代际替代销量、榜单流动和市场规模复用销量增量追踪模块的动态整数步长，销量增量追踪模块移动 PNG 也采用同一规则。生产发布清单已补齐 `/studio/sales-chart-layout.js`，待部署验收。 | 共用刻度 `1e4dc0a`；静态资源发布 `c887180`，`studio-assets.mjs` |
| 热销机型与榜单研究模块 · 研究纵轴 | 销量与原榜排名各自切换线性或对数纵轴，导出沿用当前设置。品牌定位与长尾韧性的目标散点图改用动态整数纵轴。待用户验收。 | `8935d68`，`lineAxis` / `renderTrackerRank` |
| 销量增量追踪模块与热销机型与榜单研究模块 · 对数刻度 | 网页、桌面和移动 PNG、研究预览及图卡的对数折线纵轴共用 1、2、5 倍刻度；跨多个数量级时减少刻度，窄范围细化刻度，原榜排名只用正整数。待用户验收。 | `347f580`，`SalesChartLayout.logAxis` |
| 热销机型与榜单研究模块 · 快速榜单图卡 | 四类模板移除数据底板和标签背景，数据条使用直角；榜首领先模板（`leader`）主体改版为「本榜第一名（右置基线对齐销量）+ 双栏核心指标（榜单末名对比 / 前三名集中度，数值均用主文字色）+ 累计销量占比曲线（50% / 80% 节点虚线与排名标注）」，公共头尾不变，字体颜色沿用 `poster-themes.js` 与 `PosterTypography`，微博文案输入同步更新。待用户验收预览和导出。 | `197679f`；`drawLeader` / `leaderCumulativeProfile` / `PosterTypography` / `weiboCardData`（随本次改动） |
| 热销机型与榜单研究模块 · 海报底板 | 快速榜单发布与专题研究发布共用满幅主题渐变，内容与画布边缘的距离沿用原值。待用户验收预览和导出。 | 随本次改动，`drawPosterBackdrop` / `getPosterLayout` |
| 热销机型与榜单研究模块 · 专题图卡主体 | 移除专题主体圆角容器及其内边距，图表直接使用图卡主体范围。榜内与全市场上下流向图各自绘制的圆角白底与边框也已移除。待用户验收预览与导出。 | `972d267`，`drawResearchPosterContent`；随本次改动，`drawDualBrandFlowMulti` / `drawDualBrandFlow` |
| 热销机型与榜单研究模块 · 图卡页眉移除 | 移除左右页眉的文案、排版控件和画布占位。旧版视觉配置和发布方案迁移时保留其余设置。待用户验收旧方案恢复及图卡导出。 | 随本次改动，`getPosterLayout` / `migratePublication` |
| 热销机型与榜单研究模块 · 出图台字体与排版 | 左栏底部新增独立元素的字号、字体、字形、字重、加粗、单项/全部重置和 JSON 导出，接入实时画布与冻结发布快照。待人工验收各专题密集布局、字体回退及导出一致性。 | `bf7585f`、`4a547d6`，`PosterTypography.mount` / `drawPosterWithTypography` |
| 热销机型与榜单研究模块 · 图卡坐标轴间距 | 出图台新增专题横轴、纵轴及轴标签与下方图例净距配置；实测轴字形并同步预留空间，待用户验收堆叠、双轴、散点和多子图导出。 | `posterXAxisLayout` / `posterYAxisTick` / `PosterTypography.spacing`，`c731e20` |
| 热销机型与榜单研究模块 · 出图台堆叠图图例 | 新老代际结构、价格带等多周堆叠图曾按固定列宽逐项缩小图例。现在按选定字号测量和换行，预览与图卡导出使用同一布局。待用户验收。 | `2bd2f76`，`posterLegendLayout` / `drawBrandComposition` |
| 热销机型与榜单研究模块 · 出图台功能精简 | 移除自动发布文案、栏目模板、社媒标题与轮播脚本，清理生成/切换/复制/下载、发布快照及 ZIP 中相关字段。旧本地方案迁移保留图片设置，待用户验收基础图卡和专题出图。 | `b64a115`，`capturePublication` / `StudioPreferences.read` |
| 全站页面与发布文档 | 旧版销量追踪模块和市场份额模块的独立页面已下线。首页跳转销量增量追踪模块，仍有效的旧 hash 链接兼容；销量数据处理模块移除旧版销量追踪模块会话导入。市场份额数据层和公共组件保留。待用户验收首页、三个模块导航、导入及部署。域名侧实际配置需独立核实。 | 拆页 `921b74f`；下线 `6c8b49f`、`a51938e`，`index.html` / `site-shell.js` / `sales-data-editor.html` |
| 销量增量追踪模块与销量数据处理模块 · 数据来源 | 移除双向会话草稿交换及入口；保留项目、本地 CSV、独立临时编辑和草稿恢复。已导入历史快照可继续恢复。待用户验收。 | `start` / `applySource` / `persistDraft`，`dae5de3` |
| 销量增量追踪模块 · 数据库更新 | 线上增加「从数据库更新」，原地读取最新正式长表，确认后不恢复旧数据库草稿；尽量保留机型和筛选，读取失败不清除旧草稿。本地静态环境隐藏入口。待用户验收。 | `refreshDatabase` / `start` / `loadSource`，`ca5210b` |
| 热销机型与榜单研究模块 · 出图台字号 | 图例、轴刻度／周次、堆叠区块数值默认 8，字重 400。待用户验收新老代际结构及价格带图卡。 | `53ca9e8`、`eb0c50b`，`PosterTypography.size` |
| 发布 · GitHub Pages | Pages 与 Cloudflare Workers 分别运行部署，共用静态构建产物。Pages 构建与部署分工，按重试次数区分产物。 | `94114fc`、`37b0a71`，`.github/workflows/pages.yml` |
| 发布 · GitHub Pages 实时读取 D1 | 构建注入公开 Worker origin，四表运行时读取，管理入口仍限同源；待 Worker 和 Pages 部署及用户验收。 | `readProject` / `projectSupportsAdmin`，`5b4988e` |
| 销量数据处理模块 · 项目增量导入 | 公开页面和管理后台均使用项目扩展销量表；旧宽表退出站点发布。待用户验收项目/本地导入和发布。 | `syncProject` / `previewSync`、`publicFiles`，随本次改动 |
| 发布 · D1 数据快照 | 四张公开数据表与版本在一次批处理内读取，GitHub Pages 由同一快照构建与存档。待 Cloudflare 路由部署及用户验收镜像。 | `readPublicSnapshot` / `verifySnapshot`，`430f698` |
| 发布 · GitHub CSV 自动同步 | 按上次 GitHub 基线对照 D1，保留冲突和来源缺行；写入后生成 Pages 快照并发送结果邮件。待应用 0005、配置同步密钥、iCloud 地址及 App 专用密码，随后由用户验收。 | `planSheet` / `applyGitHubCSV` / `deliverReports`，`9618ed3` / `6d0be9f` |
| 热销机型与榜单研究模块 · 跨市场周次 | 两个 CSV 更新进度不一致时，跨市场专题以两源周历范围显示自然周，标注缺失来源；其他专题仍用原始榜单或扩展样本周历。默认追随最新周，跨市场区间记忆独立，缺失贡献不补零。待用户验收。 | `crossMarketPanel` / `fillRangeControls` / `fillDualWeeks`，`25ad13a` |
| 全市场份额及品牌归属 · OSTA 星芒 | W47 保持同源华为 22.3%、OSTA 0.1%，六大厂商合计口径不变；旧表头及未披露子份额兼容，母品牌仍为华为、机型品牌为 OSTA。待用户验收跨市场专题及新增机型录入。 | `parseMarketShareCSV` / `BrandUtils.classify` / `model-master.js`，`6f4787f` |
| 华为系展示与选择器 | 母品牌图表、派生分析表、研究筛选器统一显示华为系，保留华为原键；品牌筛选提供 OSTA 星芒独立选项，无样本时为空；销量增量追踪品牌按钮按实际源数据生成。机型表录入提示同步。待用户验收网页预览、导出及旧筛选配置。 | `BrandUtils.groupLabel` / `ProductResearch.filterKey` / `refreshProductFilters`，`7913a0f` |
| 热销机型与榜单研究模块 · 同档代际对比 | 主数据自动配对要求新旧两代在当前分析范围内均有可用序列；待用户验收。 | `tierPairPreset`，`bb2ee4e` |
| 热销机型与榜单研究模块 · 代际替代分析 | 前代下拉框按当前范围和比较对象筛选，至少一周双边销量有效且合计为正才提供该配对；已修复专题图卡导出时 `drawGenerationDualAxis` 调用 `posterSpacedTicks` 漏传 `ctx`（及右侧替代率格式化函数）导致的 `TypeError`。待用户验收配对机型、系列口径与图卡导出。 | `fillGenerationChoices` / `comparableGeneration`，`2fce529`；`drawGenerationDualAxis` / `posterSpacedTicks`，`0b0aa13` |
| 热销机型与榜单研究模块 · 加权首发价趋势 | 新增线性与对数纵轴设置，默认线性。网页图表、专题 PNG 和出图台共用选定刻度，待用户验收。 | `positionAxis` / `ResearchCharts.lineAxis`，`e4e372a` |
| 热销机型与榜单研究模块 · 长表自动标定 | 适用两个苹果系列和三款单机。此前 W46 缺 iPhone Duo 当周累计；`1626fbf` 已补入该记录。是否满足相邻精确累计、唯一上榜等标定条件仍待用户验收。 | `8be42f2` 系列接入；`syncTrackingCalibrations` 单机扩展 `93e080a` |
| 热销机型与榜单研究模块 · 榜单机型 OCR | 真实榜单的 OCR 返回逐行纯文本。已支持行数相等时按顺序生成草稿。页面保留当次原始返回。标题主行与机型列合并为一次 OCR，待用户验收。 | `a8094fa` 接入；`8261f2a` 诊断；`029a651` 纯文本；`29a7969` 标题识别；合图 `e89b08a` |
| 热销机型与榜单研究模块 · 微博文案 | 手动生成、编辑和复制草稿。风格模板由 `studio-copy.json` 数组动态生成，按 ID 保存本地覆盖，默认第一项；系统提示词新增最多一位小数的四舍五入及去尾零规则。深度分析可从同口径图表数据直接计算变化。周度 TOP30 约覆盖六成销量仅作模型解读约束。必要口径写在观察句中，正文不加免责声明或图例解释。修复 Worker 不支持的重定向模式导致的 502，区分上游重定向、HTTP 错误和响应读取失败。待部署后由用户验收。 | `36e43c0` 接入；`a20ca65` 修复 502；`311db31` 约束正文；`866b48a` 风格切换；动态模板及数值规则 `af23d73` |
| 跨模块稳定性与性能优化 | 修复热销机型与榜单研究模块 OCR 与销量数据处理模块后台请求在 Access 会话过期时跟随重定向触发 CORS 异常的问题；Worker `verifyAdmin` 增加 Access JWKS 内存缓存；优化销量数据处理模块 `masterPatch` 合并校验、`refreshDerived` 查找与 `captureChange`/`persistDraft` 重复序列化；优化销量增量追踪模块 `seriesRows` 重复全表扫描；修复 `export-db-snapshot.mjs` 目标目录非空时 `rename` 失败。待用户验收。 | `requestRankingOCR` / `databaseRequest` / `verifyAdmin` / `refreshDerived` / `persistDraft` / `groupRecordsByKey` / `exportSnapshot`，`4c5cc7c` |
| 热销机型与榜单研究模块 · 多品牌联合下界与长尾在榜率 | `coverage` 与 `dual` 统一在 `marketModelRecords` 启用六大集团联合必要下界（保留苹果单锚点与触发锚点列）；`tail` 新增近期在榜率、含门槛上界的窗口周均区间、按 `windowMeanUpper` 排序的层内销量优先规则，散点图新增在榜率外环弧与可开关区间须线（网页预览、出图台海报及导出清单同步）。待用户验收。 | `marketModelRecords` / `renderCoverageMarket` / `tailSettings` / `drawTailScatter` / `researchManifest`，`32f39e8` |
| 销量增量追踪模块 · 特殊值相邻虚线连接 | 修复精确值与紧邻特殊值（`≈`、`≥`、`<`）之间在仅原始观测、线性插值、历史趋势约束以及桌面/手机 PNG 导出下均不显示虚线连接的问题；改为相邻可见点双精确用实线、任一端为估算或特殊值用虚线，图例文案同步更新。待用户验收。 | `plot` / `mobileExportSeries`，`730b423` |
| 销量增量追踪模块 · 约数累计值的周增量估算与周增量向后递推累计 | 仅原始观测仍保持只取精确累计差、直接周记录与原始累计；在线性插值与历史趋势约束模式下，一并将 `≈` 纳入有效累计端点（`=`、`>=`、`≈`）以生成 `≈` 估算周销量，并支持从前置 `=`/`≈` 累计值（不含缺失周插值）加后续非负 `=`/`≈` 直接周记录向后递推参考累计值（统一标为 `op: '≈', estimated: true`，空心点 + 虚线，遇 `>=`/`<` 或缺周停止，遇新原始累计自动重置；若紧接新原始 `=`/`≈` 累计无直接周记录且非负，同步反算该断点周估算增量 `≈`）。在「累计销量 + 插值模式」下新增可选误差带控件（默认关闭，支持「线性累加」与「随机 √n」及 ±1%–±15% 单周误差率），仅对 `≈` 周增量累积误差并在遇新官方累计时收口，同步接入网页图表、悬停区间读数及桌面/手机 PNG 导出。待用户验收。 | `seriesRows` / `errorBandSpans` / `plot` / `mobileExportSeries`，`bd326f2`、`c926bc2`、`1168e40` 及随本次改动 |
| 热销机型与榜单研究模块 · 出图台导出到剪贴板 | 在出图台「导出」与「多版本导出」按钮之间新增「导出到剪贴板」按钮，将当前配置渲染好的高清 PNG 直接写入系统剪贴板而不触发本地下载。待用户验收常规图卡与研究专题图卡在不同浏览器下的复制与粘贴效果。 | `PosterExport.copyImageBlob` / `copyCardToClipboard`，`913022c` |
| 销量增量追踪模块 · 剪贴板图片导出 | 在「桌面 PNG」与「手机 PNG」后分别新增「桌面（剪贴板）」「手机（剪贴板）」按钮，复用同一 PNG 渲染链路写入系统剪贴板并展示状态反馈。待用户验收。 | `renderChartBlob` / `copyChart`，`0ba5c83` |
| 两模块默认发布文案 · 统一附注与去序号命名 | `studio-copy.json` 键名由 `module1` / `module3.basic` 改为 `salesIncrement` / `salesEstimator`，并拆分为 `disclaimer`（基础图卡与榜单/扩展样本专题）与 `crossMarketDisclaimer`（`dual`、`coverage` 及品牌竞争热力图）；移除 `publicResearchCopy` 硬编码附注与自动拼接的 `来源：` 前缀，研究专题导出同步等待配置就绪。待用户验收。 | `studio-copy.json` / `studio-copy.js` / `publicResearchCopy` / `posterCopyDefaults`，`9017473` |
| 全站导航 · 部署平台切换 | 平台文字改为当前平台图标及切换箭头，保留目标链接、提示和无障碍名称；480px 及以下紧凑布局隐藏版本图标和分隔线。待用户验收双站点、浅深色和窄屏导航。 | `createDeploymentLink` / `site-shell.css`，`c5e293d` |
| 热销机型与榜单研究模块 · W1–W4–W8 生命周期健康度分析 | 在「热销机型追踪 → 生命周期研究」新增 `lifecycle` 专题，同时支持原始榜单（全量有效记录）与扩展样本（榜单 + 销量增量追踪模块融合，单机与合并系列可共存对标，按同品牌深浅 + 虚环/斜纹/菱形区分）。以机型主数据 `sale_start_date` 经 `IsoSalesWeek` 对齐 W1，默认仅当目标完整周（W1–W8 或 W1–W4）全部实测有效且 `W1 > 0` 时准入；扩展模式下可选开启「系列内约束比例估算」（支持 W3/W4 起估与最大区间宽过滤，图上以空心点 + 可行区间须线区分）。提供未准入诊断、可调 S–D 双门槛、分级象限图、完整周曲线及图文工作台图卡/直出 PNG/CSV 导出。已修复导入出图台时纵轴将百分比字符串传给默认数字格式化器而中断的问题。待用户验收图卡导入。 | `evaluateLifecycle` / `renderLifecycleStudy` / `drawLifecycleQuadrant`，`f97ccfd`、`b1b4f32`、`b31c632`、`0885572` 及随本次改动 |
| 热销机型与榜单研究模块 · 跨市场扩展样本与价格带全市场份额 | `coverage` 与 `dual` 接入「扩展销量」样本口径：`crossMarketPanel` 在扩展模式下挂载 `SalesFusion.fuse` 融合结果；`coverage` 销量分层升级为 5 层（新增「榜外已追踪」与「纯未知榜外」），覆盖率视图同框展示 TOP30 与扩展样本双覆盖率区间；`dual` 双周份额变化拆分为三层（TOP30 榜内 + 榜外已追踪 + 纯未知榜外），多周流向图切换扩展样本品牌结构；`price` 新增「占估算全市场份额（%）」指标，以同周估算全市场规模中点作分母输出全市场价位段渗透率及品牌×价格带真实份额。原始榜单模式行为不变，待用户验收网页图表、表格/CSV 及图卡导出。 | `fusionForScope` / `aggregateExpandedBrands` / `marketModelRecords` / `renderCoverageMarket` / `renderDualMarket` / `marketCentersByPeriod` / `drawCoverageLayers` / `drawBrandContributionPair`（随本次改动） |
| 销量数据处理模块 · 管理员机型表删除 | 管理员「机型表管理」操作列在「编辑」旁新增「删除」按钮，删除前检查扩展销量、TOP30 历史榜单与前代引用（任一存在或关联表未就绪时提示并阻止删除），通过后二次确认并写入本地草稿（支持撤销，确认「保存到数据库」后正式删库），随后自动刷新机型表、榜单联想与数据检查结果。待用户验收。 | `renderDatabaseMaster` / `findMasterModelReferences` / `deleteMasterModel`（随本次改动） |
| 销量增量追踪模块 · 周增量递推触发跨期里程碑 | 修复某机型在品牌最新周仅有非负 `weekly`（`=` / `>=` / `≈`）记录、无原始 `cumulative` 记录时未被纳入里程碑提醒的问题：`milestoneLists` 在已有原始 `cumulative`（`=` / `>=` / `≈`）基准后按周累加非负周增量，遇新原始累计重置或取较大下界，历史峰值同步计入递推值防止跨周重复提醒；仅相邻两周均为原始精确 `cumulative =` 进「本周里程碑」，其余（含所有由周增量递推达标情形）归入「跨期里程碑」。不改图表默认计算口径，待用户验收。 | `milestoneLists`，`f5bf8a8` |
| 销量增量追踪模块 · 短缺口夹逼周增量插补与连续累计递推 | 在「线性插值 / 历史趋势约束」下新增 `fillWeeklyGaps`，对夹在两侧可信非负周增量之间连续缺失 1～3 周的内部缺口执行算术/对数内插（两端存在原始 `=`/`≈` 累计锚点时按剩余总量校正，剩余量为负则跳过），并衔接阶段 3 继续向后递推参考累计与误差带，不再因单周缺失中断累计视图；全列表通用，不外推尾部，待用户验收。 | `fillWeeklyGaps` / `seriesRows`（随本次改动） |
| 销量增量追踪模块 · 自动化回归测试与按路径 CI | 已接入零侵入 Node 沙箱测试（`npm run test:increment`）与按核心计算/共用脚本路径触发的 `Sales Increment Tests` 工作流，首轮 15/15 通过（覆盖 `raw`/`linear`/`fit`、短缺口夹逼、双锚点归一化、误差带、里程碑解耦、导出纯净性及真实 `sales-long.csv` 快照不变量）。测试同时备忘已知口径差异：`>=` 下限累计锚点在 `milestoneLists` 会继续累加后续非负周增量触发跨期里程碑，而在 `seriesRows` 会停止向后递推，待后续按需决定是否对齐。 | `tests/sales-increment.test.mjs` / `.github/workflows/test-increment.yml`，`7f6b1d9` |

本次文档同步核对了近期提交、变更路径及导航差异，未执行测试或构建，人工验收由维护者执行。记录新的问题时写明触发条件、影响、证据 SHA 与处置状态；修复后替换原行。证据基线可用于复查，只有经历史确认才标作引入提交。
