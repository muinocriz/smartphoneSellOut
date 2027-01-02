# 架构与数据流

三个模块为独立 HTML，根目录直接运行；旧版销量追踪模块与市场份额独立页已下线，`index.html` 仅做默认跳转（销量增量追踪模块）及兼容旧首页 hash。入口检索见 [代码索引](CODE_MAP.md)。

## 页面外壳与共用数据层

- 本地页面以普通 `<script>` 按顺序加载基础依赖，生产研究页面另按功能分包；`site-shell.js` 生成导航并同步主题（`localStorage` 存外观偏好，发 `site-theme-change`）。切换站点以平台图标及箭头呈现，窄屏使用紧凑布局。
- 浏览器、Cloudflare Worker 与 Node 共用 `csv-utils.js` 解码、解析与序列化，各自保留原引号/BOM/空行规则。
- 销量长表列定义、运算符与校验共用 `sales-long-data.js`，ISO 周起点共用 `iso-sales-week.js`。`data.csv` 在仓库保留为历史宽表但退出站点发布；`market-share.csv` 与 `market-share-data.js` 保留为热销机型与榜单研究模块数据层（`ensureMarketData` 加载校验），生产保留根路径及 `/studio/` 副本。

## 数据源、D1 与双站点发布

Cloudflare Worker 将 D1 标为线上正式数据源；`site-shell.js` 的 `readRows` 通过只读 JSON API 映射字段，在请求进行中复用同表读取，交由原有校验器处理。四个公开表通过 ETag 逐次核对内容，管理员接口与快照仍禁用缓存。GitHub Pages 构建保留同批 D1 快照并注入 `SALES_PAGES_API_ORIGIN`，运行时跨域读取四份正式表（失败直接报错，不静默回退旧快照）；管理入口仅限 Cloudflare 同源页面。本地静态预览读取仓库 CSV。

| 模块 | 仓库输入 | 计算与输出 |
| --- | --- | --- |
| 热销机型与榜单研究模块 | 截图标定发布 D1 或导出 `sales-estimates.csv`；`model-master.csv`；`sales-long.csv`、`market-share.csv` | 即时计算榜单研究、扩展融合与专题预览；出图台冻结快照导出 PNG / CSV / ZIP |
| 销量数据处理模块 | `sales-long.csv`、`model-master.csv`；项目/本地增量预览 | 网格编辑、核查与草稿；`/admin/` 支持 GitHub/本地长表与微博导入并保存 D1；Pages 仅草稿/导出 |
| 销量增量追踪模块 | `sales-long.csv`（区分累计/周增量及运算符） | 自然周/完整周对比、缺周插补递推、选中机型编辑；导出 PNG / 手机 WebP、Live Photo、Motion Photo、MP4、GIF / 剪贴板 / 长表 |

- **D1 快照与 GitHub CSV 同步**：`readPublicSnapshot` 在单批次读取四表与版本，供 GitHub Pages 构建快照与派生 `weekly-sales-panel`。Pages 同步前可将四份正式 CSV 变更增量导入 D1（以持久化的 GitHub 提交为基线，保留库内冲突与仅存于 D1 的记录），结果经 iCloud SMTP 发邮件并记入 `github_csv_sync_runs`。
- **静态构建与部署保护**：主站仅由 Cloudflare Workers Builds 的 `master` 自动部署；`npm run build:worker` 经 `scripts/guard-worker-deploy.mjs` 检查 CI 与分支，`npm run deploy` 拒绝手动执行。`npm run build` 调用 `scripts/build-cloudflare.mjs` 按 `scripts/studio-assets.mjs` 生成 `dist/`（含 `dist/studio/` 与 `dist/docs/` 架构看板），部署细节见 [部署指南](../CLOUDFLARE_DEPLOYMENT.md)。

## PNG 预生成与计时

- 销量增量追踪模块加载默认文案后在空闲时准备字体。图表稳定 550 毫秒后先生成桌面版，再生成手机版。手机版沿用原 ECharts 资源，预生成可能提前触发外部请求。热销机型与榜单研究模块在打开出图工作台后预热字体，预览稳定 700 毫秒后准备当前可发布图卡。页面隐藏或浏览器启用节省流量模式时跳过主动预生成。
- 点击时重新捕获快照，以实际绘制输入匹配 PNG。每页仅保留最近两项，文件名按本次操作生成。相同输入可复用进行中的任务，失败移除并允许下次重试。高清工作台按顺序绘制，双版本、批量导出逐张匹配。图片缓存仅在本页内存中，字体继续使用原有缓存和授权校验。
- 在浏览器控制台执行 `console.table(PngRuntime.history())` 查看最近 50 条记录，执行 `PngRuntime.debug = true` 打开后续实时输出。计时单位为毫秒，记录不含原始数据、文件名或图片。缓存状态包括 `hit`（直接复用）、`joined`（等待已有任务）、`miss`（重新生成）、`mixed`（批量混合）。
- `snapshot`、`key` 为快照与匹配开销，`fonts`、`library` 可并行。绘图、SVG 解码、PNG 编码、格式转换、等待已有任务和 ZIP 打包分别记为 `draw`、`decode`、`encode`、`convert`、`wait` 和 `zip`。命中缓存时不再列出已跳过的绘制阶段。`clipboard` 只统计 PNG 就绪到剪贴板写入完成的时间，`download` 统计触发下载，不包括文件落盘。`total` 为当前操作总耗时，各阶段存在并行，不能简单相加。

## 销量增量追踪模块

- 每次切换数据源、增删周或重置都会清空机型序列缓存。单机编辑按机型失效，估算模式、趋势窗口和误差参数参与缓存判断。拖动范围按帧更新，聚焦与调整宽度只重绘图表和图例。
- 手机 WebP、Live Photo、Motion Photo、MP4、GIF 在点击时冻结当前可见机型、指标、周次范围和出图设置；完整销售周到自然周按机型周记录对应，完整范围包含自然周内的首发非整周记录，限制范围则保留当前轴上的观测。共用手机 PNG 排版，固定纵轴、图例、标题及附注；以 30 FPS 在原像素画布绘制 2 秒动画，按位移大小轻微错峰并采用五次平滑缓动。MP4、Live Photo、Motion Photo 通过 WebCodecs 和按需加载的 Mediabunny 封装 H.264，奇数像素高度仅补 1 px 背景；Live Photo 以末帧生成 JPEG，在 MakerApple 及 MOV 写入同一 UUID 和末帧时间元数据，配对文件及 `metadata.plist` 放入 `.pvt` 文件包，以 `.pvt.zip` 下载，解压后可尝试从 iPhone 文件应用或隔空投送导入照片。Google Motion Photo 将末帧 JPEG、XMP 目录与 MP4 封装成单个 `-MP.jpg`，兼容应用可播放。WebP 通过 Canvas 编码变化区域并封装 RIFF，GIF 按需加载 gifenc 并使用全局色表，均保留原始画布尺寸并单次播放。动画导出在本地运行，支持进度、停止和重试。
- iPhone 快捷导入复用原尺寸 MP4 生成流程，通过 Web Share API 在用户手势下将内存中的视频文件交给系统分享菜单，由已配置的 Actions 快捷指令（封面时间 1.97 秒）负责写入照片库。网页仅确认分享动作，保留 PVT 独立导出及待导入视频下载；分享前核对当前图表快照，不上传视频。

- 自建列表与销量合集初始为空，保存在浏览器 `increments.lists`，自建列表与唯一内置列表「本周里程碑」按并集合并。会话记录内置列表数量，旧会话恢复时迁移自建列表索引并按保留的列表重建原系统列表选择，销量合集独立多选，切换品牌或列表时保留，清空对比时一并取消。列表按原 `{name,keys}` 数组导出，合集单独导出，统一入口按条目结构识别两种 JSON 及混合文件。合集仅保存 ID、名称、类型和原始机型键及符号，切换数据源时重新匹配，成员缺失时保留定义。合集不写入原始记录，编辑表及所选长表导出展开并去重原始成员。
- 「导出所选列表」保存编辑表所选机型全部周次、两种指标的当前记录。「导出更新」保存当前来源所有机型相对初始长表新增或值、运算符有变化的记录，删除操作单独提示，空周和推算值不写入 CSV。
- 临时编辑、新增周及筛选状态存入当前标签页 `sessionStorage`；另将各编辑会话的增量长表、来源、时间和更新及删除条数存入同源 `localStorage` 的 `phoneSales.trackingUpdates.v1.<会话ID>`（兼容读取旧单键，多份时按时间选择），供管理员跨标签页预览合并。导入保留缓存，原编辑页重置时清除自己的快照，已导入的历史来源可作为本地快照恢复。
- 线上「从数据库更新」直接重读正式长表：有临时修改时先确认，加载成功后才清除旧数据库草稿并尽量保留当前筛选与选机。

## 销量数据处理模块与管理后台

- 销量网格按行、周双向渲染窗口，粘贴和导出使用完整数据。单元格及矩形粘贴使用差量撤销，整表操作保留完整快照。普通草稿仍可从 localStorage 恢复，序列化快照达到 40 万字符时转入 IndexedDB；本地标记与待写入修改按后台和普通页面隔离。

- `/admin/` 复用本页并使用独立浏览器草稿；读取与保存接口验证 Access 身份。异步读取提交前核对当前草稿；保存结果不明时复用同一快照发起只读核对，识别已同步、可再确认或版本冲突。
- 微博销量导入（仅管理员）在浏览器完成解析、批内去重与增量预览；市场份额微博导入独立解析周报（月报跳过），支持字段级覆盖预览，新版格式可选经 `/admin/api/weibo-market-parse` 调用 DeepSeek（读取 `studio-copy.json` 的 `deepseek.marketShareParser.prompt`）标准化后仍由原解析器校验。确认保存时 Worker 对照整表只写变更并在同批次记录版本。

## 热销机型与榜单研究模块与出图工作台

- 生产构建按首屏、海报、研究分包。专题共享控制器和同步注册表，首次研究时一起加载。截图按 256 行原始像素扫描，优先使用 Worker，缺少支持时在主线程分块读取。ZIP 在首次打包时加载。日历索引按历史数组及机型目录引用复用，导入须替换数组。

- **榜单 OCR 与历史重估**：页面拼接标题主行与机型列 PNG，经 `/admin/api/ranking-ocr` 调 DeepSeek 提取并对齐柱条；自动标定支持 iPhone 18 Pro 系列、iPhone 17 系列、iPhone Duo、REDMI K100、REDMI K100 Pro Max。历史榜单可载入估算草稿重标定，由 D1 核对快照后整期替换。
- **出图工作台与文案**：`StudioPreferences` 本地保存 `panelLayout`、`visual` 与 `publication`（专题页直出不受出图台排版覆盖影响）；默认文案与风格模板集中于 `studio-copy.json`（`studio-copy.js` 异步读取校验）。两模块均支持 PNG 直接写入剪贴板；微博草稿经 `/admin/api/weibo-draft` 验证 Access 后调用 DeepSeek 生成。

## AI 数据读取、架构看板与本地运行

- **AI 数据读取**：独立 MCP Worker（`services/data-mcp`）仅调主站公开只读 API，不绑 D1 或管理凭据，详见 [AI 数据读取](DATABASE_ACCESS.md)。
- **架构看板**：`docs/arch-map.html` 启动读取同目录 `deps-graph.json`，构建时自动扫描，源码报告通过 `npm run scan:deps` 刷新。报告中的 runtimeGroups 按运行环境归类，不代表实际调用次数。支持导入多份扫描 JSON 预览（重叠页面取最新）。
- **本地预览与字体**：根目录执行 `python3 -m http.server 8000`，访问 `/` 或 `/sales-estimator.html`；无需构建。仓库随附等宽字体、OFL 声明及 cmap 清单。生产构建跳过两份中文 WOFF2，双站点通过构建清单的 `fontOrigin` 直接访问独立 Workers Static Assets 项目 `smartphonesellout-fonts`。主站通过 `_redirects` 兼容旧字体地址，无 R2 绑定。普通本地构建或 `npm run fonts` 从[固定提交](../PROJECT_SLIMMING.md)恢复并校验 SHA-256，失败时从锁定的上游 TTF 重建。新克隆首次本地出图前按 [README](../../README.md) 准备字体。浏览器首屏预热等宽字体，中文字体按导出按需加载并进 Cache Storage（缺字或失败阻止下载）；需重建字体时先装开发依赖再跑 `npm run fonts`。
- **测试边界**：`npm test` 覆盖增量计算、缓存切换、分块识别、ZIP 校验、面板及 HTTP 再验证，`npm run test:increment` 可单独执行增量计算；其余模块以用户手动验收为主，仅按 [工作约定](../../AGENTS.md) 授权执行测试。
