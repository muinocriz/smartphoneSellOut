# CHANGELOG · 更新记录

这里记录对用户可见的功能与修复。**长期有效的数据结构、视觉规范和设计决定**请参阅 [维护与设计指南](docs/MAINTAINER_GUIDE.md)，不再堆放在 README。

本项目尚未采用严格的语义化版本号；以下按提交／合并日期（UTC）归纳重要变更，并链接相关 PR 或提交。

## 2026-12-12

- [a12e843](https://github.com/muinocriz/smartphoneSellOut/commit/a12e843)：销量数据处理模块按可见范围渲染扩展销量表并增量更新编辑单元格；大型草稿改用 IndexedDB，保留撤销与恢复，减少滚动和连续编辑时的整表重绘。

- [a12e843](https://github.com/muinocriz/smartphoneSellOut/commit/a12e843)：销量增量追踪模块按机型缓存销量序列，同一帧合并范围变化引起的重绘；图例聚焦与尺寸变化无需重复计算销量。

- [a12e843](https://github.com/muinocriz/smartphoneSellOut/commit/a12e843)：热销机型与榜单研究模块将榜单估算、研究专题和海报绘制分包，后两者按需加载；榜单截图以原始分辨率分条扫描，有条件时用后台线程处理，减少大图和导出时的内存占用。

- [a12e843](https://github.com/muinocriz/smartphoneSellOut/commit/a12e843)：正式数据读取支持按响应内容校验缓存，无变化返回 304；补充计算与运行时测试。性能改造仍待 Safari 和后台写入验收。

## 2026-12-11

- [4fc49e0](https://github.com/muinocriz/smartphoneSellOut/commit/4fc49e0)：热销机型与榜单研究模块新增 2026-W47、W48 两期 TOP30 历史估算；市场份额表新增 W48、W49，校正 W41、W44、W46、W47 的部分数值及 W47 大盘趋势。

- [4fc49e0](https://github.com/muinocriz/smartphoneSellOut/commit/4fc49e0) / [362ca69](https://github.com/muinocriz/smartphoneSellOut/commit/362ca69)：扩展销量表修订 5 条 W47 折叠机型累计销量，并新增荣耀 700 系列 W48 累计 13.91 万台；本批 CSV 不保留当日较早同步的 6 条 W48 记录及此前的 nova 16 系列 W48 记录。该调整仅描述仓库文件，不等于从生产库删除。

- [4fc49e0](https://github.com/muinocriz/smartphoneSellOut/commit/4fc49e0)：机型表补充开售日期的来源链接，并更新部分机型资料。

## 2026-12-10

- [7cd1d34](https://github.com/muinocriz/smartphoneSellOut/commit/7cd1d34)：扩展销量表补齐 22 条 W47 累计记录，覆盖华为、OPPO、vivo、荣耀、REDMI、一加、iQOO、星芒等；iPhone 17 系列 W39–W46 累计改标约数，另记 W47、W48 约数周销量。

- [21c5a60](https://github.com/muinocriz/smartphoneSellOut/commit/21c5a60)：扩展销量表补录华为 nova 16 系列 W48 累计 374.64 万台（次日从仓库 CSV 移除）。

## 2026-12-09

- [063205a](https://github.com/muinocriz/smartphoneSellOut/commit/063205a)：扩展销量表新增 13 条 W48 累计记录，涉及华为 Pura X View、REDMI、一加、iQOO 和星芒 O1 Pro。

## 2026-12-08

- [34b1aaf](https://github.com/muinocriz/smartphoneSellOut/commit/34b1aaf)：扩展销量表新增 6 条 W48 累计记录，涉及华为 Pura 90 系列、OPPO Find X9 Ultra、Find X10 系列、vivo X300 Ultra、X500 系列和荣耀 Magic 9 系列。

- [7f6b1d9](https://github.com/muinocriz/smartphoneSellOut/commit/7f6b1d9) / [ac49c49](https://github.com/muinocriz/smartphoneSellOut/commit/ac49c49)：销量增量追踪模块接入自动测试与按路径触发的 GitHub Actions，覆盖 ISO 周、销量递推、缺口估算、运算符及原始数据导出。

- [24d2d42](https://github.com/muinocriz/smartphoneSellOut/commit/24d2d42)：精简项目维护索引，为销量增量追踪模块、销量数据处理模块与热销机型与榜单研究模块的大型入口文件补充分区定位，按需阅读。

## 2026-12-07

- [1871737](https://github.com/muinocriz/smartphoneSellOut/commit/1871737)：扩展销量表新增 4 条 W48 累计记录，涉及华为 Mate 90 系列、小米 17 Ultra、18 系列和 iPhone 18 Pro 系列。

## 2026-12-06

- [52329cf](https://github.com/muinocriz/smartphoneSellOut/commit/52329cf)：销量数据处理模块的扩展销量表、机型表和市场份额表支持点击列标题排序。

- [ceda96b](https://github.com/muinocriz/smartphoneSellOut/commit/ceda96b)：销量数据处理模块移除公开页面和管理后台的扩展销量表独立预览面板，保留正式表格及编辑功能。

- [26a13b2](https://github.com/muinocriz/smartphoneSellOut/commit/26a13b2)：扩展销量表新增 OPPO Find N6 和 vivo X Fold 6 两条 W47 累计记录。

## 2026-12-05

- [4b750f7](https://github.com/muinocriz/smartphoneSellOut/commit/4b750f7)：扩展销量表新增 5 条 W47 折叠机型累计记录：华为 Pura X Max、Pura X Max 典藏版、小米 18 Fold、荣耀 Magic V6 及 iPhone Duo。

## 2026-12-04

- [3d17a8c](https://github.com/muinocriz/smartphoneSellOut/commit/3d17a8c)：销量增量追踪模块移除「近12周新机」列表，支持同时勾选多个里程碑或自建列表并取机型并集；「全部品牌」默认按近期周增量选中各品牌一款。

- [9d3c33b](https://github.com/muinocriz/smartphoneSellOut/commit/9d3c33b)：销量增量追踪模块的线性插值和历史趋势约束可补齐两侧有可信周增量的 1–3 周内部缺口，并继续递推累计销量。估算标记为约值，不覆盖原始记录，不外推尾部。

- [f5bf8a8](https://github.com/muinocriz/smartphoneSellOut/commit/f5bf8a8)：销量增量追踪模块修复有累计基准、后续只有周增量时漏判里程碑的问题；递推达标归入「跨期里程碑」，不随图表估算模式切换。

- [562f139](https://github.com/muinocriz/smartphoneSellOut/commit/562f139)：销量数据处理模块的市场份额微博导入支持按字段覆盖已有周，默认全选，可逐项保留旧值；预览同时展示当前、导入及合并结果，校验后只更新草稿。

- [cd1251f](https://github.com/muinocriz/smartphoneSellOut/commit/cd1251f2dd7613418e01ec28dc04b7c11e18dd54) / [bab7ae4](https://github.com/muinocriz/smartphoneSellOut/commit/bab7ae49430afc3964009985fbb02938c72a4a13)：销量数据处理模块的市场份额微博导入新增 DeepSeek 解析入口，支持用品牌代称撰写的周报，并核对华为集团与星芒口径。保留标准格式入口；AI 结果须经格式校验和人工勾选，仅合入可撤销草稿。

- [dd6ea4e](https://github.com/muinocriz/smartphoneSellOut/commit/dd6ea4ed8c5b3b5e4525c0d226ddfe7f35f14f4b)：为 Cloudflare 主站增加部署防误操作保护，阻止从仓库根目录手动部署，日常发布由 master 触发 Workers Builds；本地静态构建、GitHub Pages 和独立数据 MCP 不受该限制。

- [9ac4d49](https://github.com/muinocriz/smartphoneSellOut/commit/9ac4d4968cb441f51333ca6a701554f0cc6a250f) / [30b1835](https://github.com/muinocriz/smartphoneSellOut/commit/30b18358c3053a06ddb51e1e647c044e0904428a)：新增独立只读数据 MCP，支持查询正式机型资料、销量追踪、榜单和市场份额，以及查看各表记录数；通过公开 API 读取，不授予数据写权限。

## 2026-12-03

- [060232d](https://github.com/muinocriz/smartphoneSellOut/commit/060232d51cc5649d9068a0acc7a82d14a3fb439f)：热销机型与榜单研究模块移除深色海报背景的内框，保留渐变背景。

- [cbc404d](https://github.com/muinocriz/smartphoneSellOut/commit/cbc404d1a00009d691c6b3d17b146a23c1eaf7b3) / [7d34a6c](https://github.com/muinocriz/smartphoneSellOut/commit/7d34a6cc8a01881fb55d085ebb8a9fa17538b802)：销量数据处理模块保存到数据库前提示扩展销量表缺失的正式开售日期，以及市场份额表无法识别为涨跌百分比的趋势。仍可确认保存原值；无法量化的趋势不参与大盘涨跌幅校验。

- [e2b8e4c](https://github.com/muinocriz/smartphoneSellOut/commit/e2b8e4cfaff73e63831453b6fac127b5e57da3b7)：销量增量追踪模块的「多机对比」表默认折叠，可按需展开。

- [f303aad](https://github.com/muinocriz/smartphoneSellOut/commit/f303aad829eaa49a957a346c1a00c96efb7daedf)：销量数据处理模块的扩展销量表支持拖动调整品牌、机型、类别和正式开售日期四列的宽度，并可恢复默认列宽。

- [e360ee0](https://github.com/muinocriz/smartphoneSellOut/commit/e360ee0c8da9ca942ea782fd86c5c9d6386c5e2e)：补齐 3 条 2026-W47 累计销量记录，涉及华为 nova 16 系列、小米 17T 系列及 vivo S60 系列。

- [7650566](https://github.com/muinocriz/smartphoneSellOut/commit/7650566168dc6bfaf9a37c9e844ab71a8ee64ffb)：热销机型与榜单研究模块新增「重新估算所选榜单」，可沿用原排名及柱长，直接更正机型名称，或输入当周已知销量重新标定并对照改动前后的结果。管理员核对后可将结果保存至同一期历史榜单。

## 2026-12-02

- [9a3d542](https://github.com/muinocriz/smartphoneSellOut/commit/9a3d542)：热销机型与榜单研究模块将石墨暖杏、暗黑进一步替换为曜石冷墨、纯碳极夜，旧主题 ID 自动映射至新主题，最终保留墨蓝冰川、曜石冷墨、纯碳极夜三套深色主题及三套浅色主题。

- [ecdfe48](https://github.com/muinocriz/smartphoneSellOut/commit/ecdfe48) / [77eaf96](https://github.com/muinocriz/smartphoneSellOut/commit/77eaf96)：销量数据处理模块市场份额表冻结首列 ISO 周，机型表管理冻结前三列；横向滚动时保留定位信息，机型表在窄屏采用紧凑列宽。

- [2886835](https://github.com/muinocriz/smartphoneSellOut/commit/2886835)：销量数据处理模块管理员机型表管理新增删除操作；关联扩展销量、TOP30 历史榜单或其他机型的前代引用存在时禁止删除，关联数据未就绪也禁止操作。确认后仅修改可撤销草稿，保存到数据库才正式生效，并刷新机型表及检查结果。

- [692f8b5](https://github.com/muinocriz/smartphoneSellOut/commit/692f8b5)：热销机型与榜单研究模块将柔雾丁香、日落珊瑚、莫兰迪绿野分别替换为墨蓝冰川、石墨暖杏、暗黑三套深色图卡主题，适配底板、文字、网格线、涨跌标注及不可发布提示；旧主题配置自动映射到对应新主题，保留其余三套浅色主题。

- [11b6d51](https://github.com/muinocriz/smartphoneSellOut/commit/11b6d51)：销量数据处理模块公开页面与管理后台的「从项目导入」统一读取扩展销量表 `sales-long.csv`，按机型、周次及销量类型预览新增与冲突，确认后合并到草稿，保留来源缺失的原有记录；本地累计宽表仍可导入。历史宽表 `data.csv` 保留在仓库，不再随站点发布。

- [dec06b3](https://github.com/muinocriz/smartphoneSellOut/commit/dec06b3)：销量数据处理模块管理员模式的「数据表 → 从本地导入」支持扩展销量长表 CSV，可预览新增和冲突，确认合并到草稿后保存到数据库。

- [2785bf6](https://github.com/muinocriz/smartphoneSellOut/commit/2785bf6) / [a64a021](https://github.com/muinocriz/smartphoneSellOut/commit/a64a021) / [23e8cd0](https://github.com/muinocriz/smartphoneSellOut/commit/23e8cd0)：新增独立前端架构看板 `docs/arch-map.html`，读取依赖扫描快照 `deps-graph.json`，支持导入一份或多份全站／分页面 JSON 报告，重叠页面采用较新扫描结果；看板及快照纳入 Cloudflare Workers 和 GitHub Pages 静态发布清单，并新增 `scripts/scan-deps.mjs` 扫描脚本。

## 2026-12-01

- [d67d9c9](https://github.com/muinocriz/smartphoneSellOut/commit/d67d9c9)：热销机型与榜单研究模块重设计快速榜单发布的榜首领先模板：第一名机型与销量、榜单末名对比、前三名集中度及累计销量占比曲线，标记 50%／80% 节点与排名；同步更新微博文案输入。

- [78dba9a](https://github.com/muinocriz/smartphoneSellOut/commit/78dba9a)：热销机型与榜单研究模块将图卡榜单标签移动到主标题上方，新增独立标签字号与字重等排版配置，调整标题区布局。

- [8056342](https://github.com/muinocriz/smartphoneSellOut/commit/8056342) / [1292fe3](https://github.com/muinocriz/smartphoneSellOut/commit/1292fe3)：热销机型与榜单研究模块优化折线数据点大小及描边，字体与排版工作台新增共享折线与数据点设置，应用于专题图卡和独立折线 PNG。

- [197679f](https://github.com/muinocriz/smartphoneSellOut/commit/197679f)：移除热销机型与榜单研究模块快速榜单发布四类图卡的圆角数据底板与标签背景，数据条改用直角。

- [a5eddfa](https://github.com/muinocriz/smartphoneSellOut/commit/a5eddfa)：移除热销机型与榜单研究模块快速榜单发布与专题研究发布的共用圆角底板，保留原内容边距。

- [a92518a](https://github.com/muinocriz/smartphoneSellOut/commit/a92518a)：移除热销机型与榜单研究模块榜内与全市场品牌竞争分析上下流向图各自绘制的圆角白底和边框。

- [972d267](https://github.com/muinocriz/smartphoneSellOut/commit/972d267)：移除热销机型与榜单研究模块专题图卡中包围图表主体的圆角容器，图表与标题、页脚共用内容边距。

- [469a91b](https://github.com/muinocriz/smartphoneSellOut/commit/469a91b)：移除热销机型与榜单研究模块图卡的左右页眉及其文案与排版控件，旧发布方案继续恢复其余设置。

- [34c46be](https://github.com/muinocriz/smartphoneSellOut/commit/34c46be)：修复热销机型与榜单研究模块中 W8 正式分析的 W4×W8 分级象限图无法导入出图台的问题。

- [cc174bb](https://github.com/muinocriz/smartphoneSellOut/commit/cc174bb)：热销机型与榜单研究模块切换页签、专题、有效参数或出图台模板时使旧专题发送请求失效；微博草稿生成结果须与当前图卡、风格、有效提示词和草稿文本匹配，防止迟到响应覆盖新状态。

- [d0cccce](https://github.com/muinocriz/smartphoneSellOut/commit/d0cccce)：销量增量追踪模块 PNG 下载与剪贴板导出共用单任务锁，冻结点击时的数据、主题、控件和附注，避免导出期间操作导致结果与点击时不一致。

- [7a40942](https://github.com/muinocriz/smartphoneSellOut/commit/7a40942)：销量数据处理模块与热销机型与榜单研究模块修复数据库保存结果不明确时重复提交的风险：先只读核实保存结果，已写入则确认成功，未写入才允许重新确认；版本冲突、登录失效或草稿变化时要求重新核对。

- [5d469bf](https://github.com/muinocriz/smartphoneSellOut/commit/5d469bf)：销量数据处理模块与热销机型与榜单研究模块增加异步读取任务和草稿版本保护；本地 CSV 导入、项目或数据库刷新及发布后回读期间若发生编辑或撤销，拒绝过期读取结果覆盖当前内容。

- [75d253c](https://github.com/muinocriz/smartphoneSellOut/commit/75d253c)：补齐 3 条机型累计销量记录：vivo S60系列、荣耀 600系列的 2026-W46 及荣耀 Magic 9系列的 2026-W47。

- [b754dc5](https://github.com/muinocriz/smartphoneSellOut/commit/b754dc5) / [49e41fb](https://github.com/muinocriz/smartphoneSellOut/commit/49e41fb) / [2dbade2](https://github.com/muinocriz/smartphoneSellOut/commit/2dbade2) / [92136fa](https://github.com/muinocriz/smartphoneSellOut/commit/92136fa) / [e81c140](https://github.com/muinocriz/smartphoneSellOut/commit/e81c140)：热销机型与榜单研究模块开展架构重构：静态构建支持子目录资源；研究控制器从榜单历史存档分离，15 个专题统一注册元数据、能力与渲染入口，集中管理专题路由、研究参数及版本 2 发布快照，并阻止跨市场数据等待期间的过期发布请求。

- [0e1bbfc](https://github.com/muinocriz/smartphoneSellOut/commit/0e1bbfc) / [f3c2e66](https://github.com/muinocriz/smartphoneSellOut/commit/f3c2e66) / [6c82630](https://github.com/muinocriz/smartphoneSellOut/commit/6c82630) / [71937c1](https://github.com/muinocriz/smartphoneSellOut/commit/71937c1) / [4c14f94](https://github.com/muinocriz/smartphoneSellOut/commit/4c14f94)：热销机型与榜单研究模块按专题拆分覆盖率、跨市场竞争、产品属性、代际与结构、机型趋势及榜单生态等研究逻辑；共享市场规模区间、属性聚合、代际配对及分组统计计算，减少重复实现。

- [d2daa1e](https://github.com/muinocriz/smartphoneSellOut/commit/d2daa1e) / [40fa0c3](https://github.com/muinocriz/smartphoneSellOut/commit/40fa0c3) / [d74f7ed](https://github.com/muinocriz/smartphoneSellOut/commit/d74f7ed) / [8600a7e](https://github.com/muinocriz/smartphoneSellOut/commit/8600a7e)：热销机型与榜单研究模块统一研究结果与预览／发布适配，拆分配置读写、TOP K 校验、统计列及快照组装；共享图表与海报排版基础组件，按图种和模板分离渲染，独立维护工作台文案、微博草稿、冻结快照、导出作业、发布偏好及生命周期评级。重构以保留现有业务口径为目标，待人工验收。

## 2026-11-30

- [21db80a](https://github.com/muinocriz/smartphoneSellOut/commit/21db80a)：热销机型与榜单研究模块的榜单覆盖率与榜内外品牌竞争专题新增扩展销量样本口径：覆盖率销量分层增加榜外已追踪与纯未知榜外，展示 TOP30 与扩展样本双覆盖率区间；品牌竞争双周份额变化拆分为榜内、榜外已追踪、纯未知榜外三层，多周流向图支持扩展样本品牌结构。价格带专题新增「占估算全市场份额（%）」指标，以同周估算市场规模中点为分母，输出价格带及品牌×价格带的全市场估算份额。保留原始榜单模式。

- [6e16ca4](https://github.com/muinocriz/smartphoneSellOut/commit/6e16ca4)：补充 5 条 2026-W47 机型累计销量记录，涉及华为 Pura X View、Mate 90系列、小米 17 Ultra、18系列及苹果 iPhone 18 Pro系列。

- [029e086](https://github.com/muinocriz/smartphoneSellOut/commit/029e086)：销量数据处理模块管理员后台新增 TOP30 榜单表编辑，可选择期次、搜索机型、修改名称并联想机型表标准名，自动联动母品牌；排名、像素、估算销量与标定参数保持只读，支持导出及确认保存到 D1。机型表编辑新增 DeepSeek 一键填入资料，按标准机型名称查询并整理字段，已有内容冲突时须确认是否覆盖。

- [0534822](https://github.com/muinocriz/smartphoneSellOut/commit/0534822)：销量增量追踪模块将全部品牌机型选择改为按品牌分行分组，显示各品牌已选／可见数量，支持按品牌一键全选或清空可见机型；新增类别快筛、机型或品牌搜索、开售日排序及跨品牌已选摘要，可直接移除已选机型，「全选当前可见」遵循当前筛选。

- [1a0ca5c](https://github.com/muinocriz/smartphoneSellOut/commit/1a0ca5c)：新增 [销量增量追踪模块数据计算与显示逻辑规范](docs/SALES_INCREMENT_LOGIC.md)，集中记录销量计算及显示口径，并接入代码索引。

- [bd326f2](https://github.com/muinocriz/smartphoneSellOut/commit/bd326f2) / [c926bc2](https://github.com/muinocriz/smartphoneSellOut/commit/c926bc2) / [8a683f4](https://github.com/muinocriz/smartphoneSellOut/commit/8a683f4)：销量增量追踪模块在线性插值与历史趋势约束模式下，将约数累计值（`≈`）纳入有效端点，支持估算非负周增量；从原始精确或约数累计值出发，使用连续非负直接周销量向后递推参考累计值，遇缺周、界限值或新原始累计时停止或重置。紧接新原始累计且无直接周记录时可反算非负断点周增量。估算统一以约数、空心点和虚线标识，不覆盖直接周记录，仅原始观测模式保持原口径。

- [1168e40](https://github.com/muinocriz/smartphoneSellOut/commit/1168e40)：销量增量追踪模块在累计销量的插值模式下新增可选误差带，默认关闭，可选择线性累加或随机 √n 模型及 ±1%–±15% 单周误差率；仅对约数周增量累积误差，遇新原始累计时收口，同步应用于网页、悬停区间读数及桌面／手机 PNG 导出。

## 2026-11-29

- [f97ccfd](https://github.com/muinocriz/smartphoneSellOut/commit/f97ccfd) / [b1b4f32](https://github.com/muinocriz/smartphoneSellOut/commit/b1b4f32) / [0885572](https://github.com/muinocriz/smartphoneSellOut/commit/0885572) / [2d6ea41](https://github.com/muinocriz/smartphoneSellOut/commit/2d6ea41)：热销机型与榜单研究模块新增 W1–W4–W8 生命周期健康度，原始榜单与扩展样本均按开售后首个完整销售周对齐，默认须有完整观察周才可选；支持未准入诊断、S–D 双门槛、象限图、周销量曲线、指标表及 PNG 图卡。扩展样本可将单机与合并系列同图对标，并可选从 W3 或 W4 开始按系列内约束估算，以区间宽度过滤并标注不确定性。

- [3d26c37](https://github.com/muinocriz/smartphoneSellOut/commit/3d26c37)：热销机型与榜单研究模块的出图台面板支持折叠和拖动排序，浏览器记住布局。

- [80aa912](https://github.com/muinocriz/smartphoneSellOut/commit/80aa912)：扩展销量表补齐 3 条 W46 折叠机型累计记录：华为 Pura X Max、Pura X Max 典藏版和小米 18 Fold。

- [0b0aa13](https://github.com/muinocriz/smartphoneSellOut/commit/0b0aa13)：修复热销机型与榜单研究模块代际替代专题图卡导出时 `posterSpacedTicks` 漏传绘图上下文及右轴格式化函数导致的报错。

- [730b423](https://github.com/muinocriz/smartphoneSellOut/commit/730b423)：修复销量增量追踪模块相邻精确值与特殊值之间缺少虚线的问题；网页与桌面、手机 PNG 统一采用双精确点实线、任一端为估算或特殊值虚线。

- [913022c](https://github.com/muinocriz/smartphoneSellOut/commit/913022c)：热销机型与榜单研究模块出图台新增「导出到剪贴板」，复制当前高清 PNG。

- [0f3bf19](https://github.com/muinocriz/smartphoneSellOut/commit/0f3bf19)：销量增量追踪模块选择具体品牌时自动勾选最近四周至少有一条数据的机型。

- [0ba5c83](https://github.com/muinocriz/smartphoneSellOut/commit/0ba5c83)：销量增量追踪模块新增桌面及手机 PNG 剪贴板导出，与下载共用渲染链路。

- [bc7c067](https://github.com/muinocriz/smartphoneSellOut/commit/bc7c067)：销量增量追踪模块增删所选机型、切换品牌或批量选择时自动恢复全部周期，避免旧横轴范围遮蔽新增曲线。

- [c5e293d](https://github.com/muinocriz/smartphoneSellOut/commit/c5e293d)：全站导航部署切换入口改为平台图标及箭头，优化移动端紧凑布局，保留跨站切换及无障碍提示。

- [9017473](https://github.com/muinocriz/smartphoneSellOut/commit/9017473)：统一销量增量追踪模块与热销机型与榜单研究模块默认发布附注配置，键名改为 `salesIncrement` / `salesEstimator`；基础、榜单及扩展样本专题与跨市场专题分别使用对应附注，不再自动拼接来源前缀，专题导出等待配置加载。

- [219b4ce](https://github.com/muinocriz/smartphoneSellOut/commit/219b4ce)：AGENTS.md 增加 Git 同步及冲突停止规则，`.gitignore` 忽略 `.DS_Store`。

## 2026-11-28

- [1626fbf](https://github.com/muinocriz/smartphoneSellOut/commit/1626fbf)：扩展销量表补齐 5 条 W46 累计销量记录：小米 17T 系列、OPPO Find N6、vivo X Fold 6、荣耀 Magic V6 和苹果 iPhone Duo。

- [b84fee5](https://github.com/muinocriz/smartphoneSellOut/commit/b84fee5)：销量数据处理模块与热销机型与榜单研究模块复用 ISO 自然周计算，统一录入及研究的周次校验。

- [35d6787](https://github.com/muinocriz/smartphoneSellOut/commit/35d6787) / [ce60379](https://github.com/muinocriz/smartphoneSellOut/commit/ce60379) / [a0969fe](https://github.com/muinocriz/smartphoneSellOut/commit/a0969fe) / [875d1aa](https://github.com/muinocriz/smartphoneSellOut/commit/875d1aa)：销量增量追踪模块与热销机型与榜单研究模块生成 PNG 统一使用 OFL 字体，禁止专有系统字体回退；字体封装为带版本短哈希的 WOFF2 并随仓库提交，构建直接复用。首屏预热等宽字体，中文字体按需加载，Cache Storage 复用已加载资源；加载失败或缺字阻止导出。

- [32f39e8](https://github.com/muinocriz/smartphoneSellOut/commit/32f39e8)：热销机型与榜单研究模块的跨市场研究新增六大集团联合必要下界，长尾分析新增近期在榜率、窗口周均区间和散点图在榜率外环及可选区间须线。

- [4c5cc7c](https://github.com/muinocriz/smartphoneSellOut/commit/4c5cc7c) / [40d7d4e](https://github.com/muinocriz/smartphoneSellOut/commit/40d7d4e) / [7f52627](https://github.com/muinocriz/smartphoneSellOut/commit/7f52627)：修复 Access 过期重定向、优化编辑与追踪热路径，统一 CSV 语法与销量长表校验。

- 新增 `studio-copy.json`，集中维护销量增量追踪模块导出附注、热销机型与榜单研究模块基础图卡底部附注及 DeepSeek 提示词；风格按钮随模板数组动态生成，基础图卡附注不再拼接榜单来源。DeepSeek 系统提示词新增最多保留一位小数、四舍五入及去尾零的数值规则。专题附注和统计逻辑不变。

- 销量增量追踪模块新增线上「从数据库更新」按钮，原地读取最新正式销量长表，保护临时修改并尽量保留当前筛选和机型选择。

- 移除销量增量追踪模块和销量数据处理模块之间的双向会话草稿导入入口及交换逻辑，正式数据通过 D1 共享；保留各自的临时编辑、草稿恢复和 CSV 导入导出。

## 2026-11-27

- [0d99baa](https://github.com/muinocriz/smartphoneSellOut/commit/0d99baa) / [df8d25f](https://github.com/muinocriz/smartphoneSellOut/commit/df8d25f) / [3e8dff5](https://github.com/muinocriz/smartphoneSellOut/commit/3e8dff5) / [e320f71](https://github.com/muinocriz/smartphoneSellOut/commit/e320f71)：全站导航改用日月图标一键切换深浅色，增加主题淡入淡出、部署提交号、站点互跳和自适应 SVG 图标。

- [a8094fa](https://github.com/muinocriz/smartphoneSellOut/commit/a8094fa) / [e89b08a](https://github.com/muinocriz/smartphoneSellOut/commit/e89b08a) / [8be42f2](https://github.com/muinocriz/smartphoneSellOut/commit/8be42f2) / [93e080a](https://github.com/muinocriz/smartphoneSellOut/commit/93e080a)：热销机型与榜单研究模块接入 DeepSeek 榜单 OCR，支持合图识别榜单标题与机型列、纯文本顺序匹配和人工核对；长表自动标定扩展至两组苹果系列和三款单机。

- [16d0df3](https://github.com/muinocriz/smartphoneSellOut/commit/16d0df3) / [a5f6b72](https://github.com/muinocriz/smartphoneSellOut/commit/a5f6b72)：销量增量追踪模块切换机型列表时按所选机型重算可见周范围，默认新机列表同样适用。

- [866b48a](https://github.com/muinocriz/smartphoneSellOut/commit/866b48a) / [36e43c0](https://github.com/muinocriz/smartphoneSellOut/commit/36e43c0) / [311db31](https://github.com/muinocriz/smartphoneSellOut/commit/311db31) / [a20ca65](https://github.com/muinocriz/smartphoneSellOut/commit/a20ca65)：出图台支持通过 DeepSeek 手动生成、编辑和复制微博草稿。可切换朴素简洁（默认）、深度分析和标题党风，各自保存提示词。草稿基于当前图卡显示数据，样本覆盖率假设和图例说明只供解读。修复 Worker 使用不受支持的重定向模式导致的 502。

- [bb2ee4e](https://github.com/muinocriz/smartphoneSellOut/commit/bb2ee4e) / [2fce529](https://github.com/muinocriz/smartphoneSellOut/commit/2fce529) / [e4e372a](https://github.com/muinocriz/smartphoneSellOut/commit/e4e372a)：同档代际自动配对要求新旧两代在当前范围均有可用销量序列。代际替代只列出存在有效同周比较的前代。加权首发价趋势支持线性和对数纵轴，网页、专题 PNG 和出图台沿用当前设置。

- [815f6d8](https://github.com/muinocriz/smartphoneSellOut/commit/815f6d8) / [04426ff](https://github.com/muinocriz/smartphoneSellOut/commit/04426ff) / [121969d](https://github.com/muinocriz/smartphoneSellOut/commit/121969d) / [4f8c731](https://github.com/muinocriz/smartphoneSellOut/commit/4f8c731) / [92a23bc](https://github.com/muinocriz/smartphoneSellOut/commit/92a23bc)：Cloudflare 正式站接入 D1，以只读 API 提供机型、跟踪销量、榜单和市场份额。管理接口验证 Cloudflare Access 身份，并启用 Workers Observability 和调用日志。

- [85fe686](https://github.com/muinocriz/smartphoneSellOut/commit/85fe686) / [a282400](https://github.com/muinocriz/smartphoneSellOut/commit/a282400) / [fee3ae0](https://github.com/muinocriz/smartphoneSellOut/commit/fee3ae0) / [c2b12e0](https://github.com/muinocriz/smartphoneSellOut/commit/c2b12e0)：管理员可预览并发布跟踪销量、机型资料和市场份额改动，也可发布或整期替换标定榜单。后台支持从 GitHub 合并扩展销量表到草稿，确认后写入 D1；已发布数据带版本记录。

- [430f698](https://github.com/muinocriz/smartphoneSellOut/commit/430f698) / [9618ed3](https://github.com/muinocriz/smartphoneSellOut/commit/9618ed3) / [6d0be9f](https://github.com/muinocriz/smartphoneSellOut/commit/6d0be9f)：GitHub Pages 构建采用同一时点的 D1 快照。工作流可先将四份正式 CSV 的 GitHub 单边变化同步到 D1，保留库内冲突和 CSV 已删行对应的库内记录，再生成快照并通过 iCloud 邮件发送同步结果。

- 销量数据处理模块管理员市场份额表新增周度微博导入：多周解析、月报跳过、ISO 日期与集团子品牌校验、重复与冲突预览、可撤销草稿合并，正式保存沿用现有 D1 发布流程。

- GitHub Pages 三个模块改为运行时读取 Cloudflare D1 公开 API，保留构建快照及派生面板，管理入口仍限 Cloudflare 同源站点；修正 studio 副本未使用构建快照的问题。

- 销量数据处理模块管理员后台增加微博文本导入：支持多品牌与 ISO 周次、全角及不可见字符清理、单位与运算符转换、历史机型匹配、逐行异常报告、批内去重和冲突确认；添加至可撤销草稿后再保存到数据库。公开页面不显示入口。

- 母品牌图表、研究属性筛选、派生统计表与品牌图卡统一显示华为系；原始数据键不变，独立品牌仍显示华为并新增 OSTA 星芒选项，兼容旧筛选配置与机型录入。

- 热销机型与榜单研究模块统一研究图卡坐标轴间距：按实际字形测量横纵轴净距与绘图区空间，出图台新增可按专题设置的横轴、纵轴及轴标签与下方图例间距，继承预览、发布快照和排版配置导出。

- 全市场份额 CSV 增加 OSTA 星芒子品牌列（W47 为 0.1%，华为集团仍为 22.3%）；解析兼容旧表头与未披露份额，六大集团统计保持不变。统一 OSTA 机型品牌及华为母品牌归属、融合匹配、录入、图卡说明和维护文档。

- 热销机型与榜单研究模块修复跨市场研究周次受榜单 CSV 上限限制的问题：全市场与 TOP30 数据独立更新，跨市场周历覆盖两源，标注缺失来源，双周默认选择最新两周，缺失数据不补零；原始榜单及扩展样本专题保留各自周历。

## 2026-11-26

- [921b74f](https://github.com/muinocriz/smartphoneSellOut/commit/921b74f)：将此前共用首页标签的五个模块拆分为独立页面，复用导航、主题和会话草稿；随后按同日更新下线两个旧页面。

- [b735920](https://github.com/muinocriz/smartphoneSellOut/commit/b735920) / [2c4c7c9](https://github.com/muinocriz/smartphoneSellOut/commit/2c4c7c9) / [2295401](https://github.com/muinocriz/smartphoneSellOut/commit/2295401)：销量增量追踪模块的编辑表支持直接编辑全部已选机型；网页与桌面线性图统一整数刻度，并收紧纵轴顶部留白。

- [53ca9e8](https://github.com/muinocriz/smartphoneSellOut/commit/53ca9e8) / [2bd2f76](https://github.com/muinocriz/smartphoneSellOut/commit/2bd2f76) / [eb0c50b](https://github.com/muinocriz/smartphoneSellOut/commit/eb0c50b)：热销机型与榜单研究模块出图台的堆叠区块数值、图例、轴刻度／周次默认均为 8、字重 400。新老代际结构、价格带等多周堆叠图以固定列宽逐项缩字，导致调字号不明显且同图图例大小不一。现按所选字号实测文字、自动换行并预留行高，图卡预览与导出共用布局。

- [d29a4ce](https://github.com/muinocriz/smartphoneSellOut/commit/d29a4ce)：销量增量追踪模块点击「全部品牌」时，默认勾选并仅显示「近12周新机」列表中的机型。

- [0461e2e](https://github.com/muinocriz/smartphoneSellOut/commit/0461e2e)：移除销量增量追踪模块底部的单机逐周明细表。点击图例仍可高亮对应曲线，所选机型仍可在编辑表内维护。

- [5aef191](https://github.com/muinocriz/smartphoneSellOut/commit/5aef191)：将 `sales-long.csv` 中 iQOO Z11 系列 2026-W46 的累计销量由 291.02 修正为 281.02 万台。

- [8935d68](https://github.com/muinocriz/smartphoneSellOut/commit/8935d68) / [1e4dc0a](https://github.com/muinocriz/smartphoneSellOut/commit/1e4dc0a) / [c887180](https://github.com/muinocriz/smartphoneSellOut/commit/c887180) / [347f580](https://github.com/muinocriz/smartphoneSellOut/commit/347f580)：机型销量和原始排名各自支持线性／对数切换。销量增量追踪模块网页及双尺寸 PNG 与研究图共用动态整数刻度和对数折线刻度。对数优先采用 1、2、5 倍刻度，范围宽时疏化，范围窄时细分，排名刻度取正整数。修复研究模块线上缺少共享脚本导致图表报错的问题。

- [1c8bf69](https://github.com/muinocriz/smartphoneSellOut/commit/1c8bf69)：销量增量追踪模块顶部提供项目长表、本地 CSV、当前标签页的销量数据处理更新三种来源。存在尚未接收的编辑更新时可导入，并带入新增空周。

- [94114fc](https://github.com/muinocriz/smartphoneSellOut/commit/94114fc) / [37b0a71](https://github.com/muinocriz/smartphoneSellOut/commit/37b0a71)：新增 GitHub Pages 发布渠道，与 Cloudflare Workers 共用静态构建产物。Pages 将构建与部署拆分为两个任务，按重试次数命名产物，避免重试时同名产物冲突。

- 修复销量增量追踪模块新增 GitHub 导航图标后图表误绘到导航的问题：绘图和交互锁定专用 SVG ID，图表样式与导航图标尺寸隔离。

- 公共导航按销量增量追踪模块、销量数据处理模块、热销机型与榜单研究模块排列，外观选择旁新增 GitHub 项目仓库快捷链接（新标签页打开，窄屏仅显示图标）。

- 下线旧版销量追踪模块业务页面及其临时数据会话接口；首页默认跳转销量增量追踪模块，兼容其余模块旧首页链接。销量数据处理模块移除「从销量追踪导入」，保留项目 data.csv、本地宽表同步和销量增量追踪模块草稿导入；所有 CSV 及公共计算、导出组件保留。未运行测试或构建。

- 下线市场份额模块独立页面及专属样式、导入脚本，清理导航和发布清单；保留 `market-share.csv`、`market-share-data.js` 及公共组件，热销机型与榜单研究模块的品牌竞争与市场覆盖率研究继续直接读取全市场数据。已发布 CSV 的访问策略不变。

- 热销机型与榜单研究模块出图台移除自动生成的发布文案、栏目模板与标题工作台，连同生成、切换、复制、TXT 下载及 ZIP 中相关文件一并清理；旧本地发布方案迁移保留图卡内文字、排版和其他视觉设置。

- 热销机型与榜单研究模块出图台左栏底部新增字体与排版工作台，支持按文字元素调整逻辑字号、字体、字形、字重及加粗，实时预览、局部/全部重置、本地记忆和 JSON 导出；图文发布快照包含排版配置。

## 2026-11-25

- [39a1788](https://github.com/muinocriz/smartphoneSellOut/commit/39a1788)：热销机型与榜单研究模块将品牌竞争视图改为市场份额热力图，工作台与导出共用。

- [0e99abb](https://github.com/muinocriz/smartphoneSellOut/commit/0e99abb)：热销机型与榜单研究模块将双周份额对比改为三联图，随后更新为同日记录的榜内、榜外发散式贡献图。

- [7f3bbb4](https://github.com/muinocriz/smartphoneSellOut/commit/7f3bbb4)：热销机型与榜单研究模块修正扩展样本的价格带归类：合并项所有成员落在同一价格带时才归入该档。

- [4f2966a](https://github.com/muinocriz/smartphoneSellOut/commit/4f2966a)：补充 vivo Y60 与 OPPO Reno 15c 的机型主数据。

- [34a8229](https://github.com/muinocriz/smartphoneSellOut/commit/34a8229)：热销机型与榜单研究模块调整长尾韧性的样本选取与散点图展示。

- [f434c0e](https://github.com/muinocriz/smartphoneSellOut/commit/f434c0e)：双周品牌竞争改用发散式堆叠贡献图，深浅色柱显示榜内和榜外对全市场份额变化的贡献，菱形表示净变化，单位为百分点。更多口径见[维护与设计指南](docs/MAINTAINER_GUIDE.md)。

- 销量增量追踪模块增加品牌选择、多机同期明细、编辑原值恢复与倒挂提醒。图表按旧版销量追踪模块品牌色系绘制，支持范围滑块、桌面拖动、同周读数、图例高亮、线尾标识和深浅主题；手机 PNG 按编号分列展示图例。

- 销量增量追踪模块新增多机型周期对比、完整销售周与 P0 明细、自建与动态列表、缺周估算、双尺寸 PNG、本地长表导入及标签页临时草稿；销量数据处理模块可直接接收修改后的长表和新增周次。

- 新增销量增量追踪模块，从 sales-long.csv 计算周增量，可逐周编辑原始记录并导出完整长表。

- 四个模块及已发布 CSV 统一开放访问，移除热销机型与榜单研究模块邮箱登录界面、会话检查和 Worker JWT 校验。

### 热销机型与榜单研究模块移动端海报第二轮：公共视觉规范与专题适配

本轮范围：[57d77b7](https://github.com/muinocriz/smartphoneSellOut/commit/57d77b7) 之后至 [3e5236c](https://github.com/muinocriz/smartphoneSellOut/commit/3e5236c)（含），共16次提交；按实际提交 UTC 日期归档。下列参数为本轮最终状态，覆盖第一轮及过程中的临时字号。

- [2cbf6be](https://github.com/muinocriz/smartphoneSellOut/commit/2cbf6be) / [f79df62](https://github.com/muinocriz/smartphoneSellOut/commit/f79df62) / [1db04cc](https://github.com/muinocriz/smartphoneSellOut/commit/1db04cc)：设计基准从第一轮等效400逻辑宽度调整为360，3:4（360×480）优先、9:16补充；公共页眉、页脚按实测字形排版，品牌榜按实际内容分配行高。双周品牌流向图改为实测标签列、对比度适配、标签避碰及引导标注，取消重复图例；pp接入数字字体。
- [9510095](https://github.com/muinocriz/smartphoneSellOut/commit/9510095) / [f8216b6](https://github.com/muinocriz/smartphoneSellOut/commit/f8216b6)：TOP10机型13/500、排名及销量12/500，机型及进度条起点约66逻辑单位；四类基础图卡销量单位移至页脚统一说明，销量PK两侧标题颜色随对应进度条变化。常规图内正文采用公共500字重，重点指标保留大数字层级。
- [dbe1370](https://github.com/muinocriz/smartphoneSellOut/commit/dbe1370) / [34874f8](https://github.com/muinocriz/smartphoneSellOut/commit/34874f8) / [6ef48f6](https://github.com/muinocriz/smartphoneSellOut/commit/6ef48f6)：普通折线1.2、点半径1.7、描边0.8、网格0.5；统一坐标轴12/400、数字及自然周 IBM Plex Mono，中文轴标题13/500；图例10/400、行高15、实测宽度流动排布及按词换行。数值轴友好刻度、最长标签预留列宽、排名刻度避碰；横轴最多5个标签，部分双面板共享底部横轴。适配趋势、追踪、代际双轴、榜单流动、市场销量分层及兼容的品牌增长图。
- [8c98035](https://github.com/muinocriz/smartphoneSellOut/commit/8c98035)：修复公共图例高度累计的 `reduce()` 初始值误用未定义的 `sum` 导致多个专题生成失败；生成入口捕获异常、提示原因、防重复提交、失败禁用相关导出并恢复按钮。
- [d2fb4ee](https://github.com/muinocriz/smartphoneSellOut/commit/d2fb4ee) / [d526318](https://github.com/muinocriz/smartphoneSellOut/commit/d526318)：价格带、芯片平台、新老代际及品牌结构等时间堆叠图接入公共横纵轴样式，同年自然周使用 WXX，跨年保留年份；兼容双市场多周流向、竞争热力图和排名矩阵同步周次格式，密集布局仍保留局部约束。
- [15dc4bc](https://github.com/muinocriz/smartphoneSellOut/commit/15dc4bc) / [af2c1b1](https://github.com/muinocriz/smartphoneSellOut/commit/af2c1b1)：图内说明、来源与底部声明统一8/400；底置图例与X轴按字形及标记高度预留8逻辑单位净间距，适配堆叠图、散点图、长尾气泡图及双市场多周流向图。
- [faddc86](https://github.com/muinocriz/smartphoneSellOut/commit/faddc86)：多维产品热力矩阵改为实测行标签宽度加4单位间距，长标签按词换行，列标题按实际行数预留高度；行列标签12/400，单元格数字12/500，色阶图例10/400。独立PNG随行列数扩展画幅，密集矩阵仍有局部适配与阻断提示。
- [e37949a](https://github.com/muinocriz/smartphoneSellOut/commit/e37949a) / [3e5236c](https://github.com/muinocriz/smartphoneSellOut/commit/3e5236c)：已有堆叠内部数字（含百分号）统一10/400、IBM Plex Mono；修复旧柱宽无法容纳新字号导致整图数值消失的问题，优先按文字扩宽柱子至槽宽90%以内，再减小内边距并局部适配至8–10号，低于8号才隐藏并提示。单个双周品牌流向图保留引导标注；原本没有柱内数字的销量分层图不新增标签。

本轮未改变原始数据、统计分母、主题、水印、安全区与导出分辨率；主要针对热销机型与榜单研究模块海报及独立PNG，网页研究区不整体套用海报字号，但部分共用周次显示规则已同步。未执行测试、构建或部署验收。待办：公共横轴仍按等分取整抽样，可能出现 W40/W42/W43/W45/W46；改为固定自然周整数步长（如 W40/W42/W44/W46）尚未实现。密集专题仍需人工验收。最终视觉基准见 [维护与设计指南](docs/MAINTAINER_GUIDE.md)，实现及维护边界见 [热销机型与榜单研究模块架构](docs/MODULE3_ARCHITECTURE.md)。

### 第一轮移动端海报与字体修复

- [d379166](https://github.com/muinocriz/smartphoneSellOut/commit/d379166) / [8624fab](https://github.com/muinocriz/smartphoneSellOut/commit/8624fab) / [c60f086](https://github.com/muinocriz/smartphoneSellOut/commit/c60f086) / [fac16ba](https://github.com/muinocriz/smartphoneSellOut/commit/fac16ba) / [a69e458](https://github.com/muinocriz/smartphoneSellOut/commit/a69e458) / [e4ae402](https://github.com/muinocriz/smartphoneSellOut/commit/e4ae402) / [0b29afc](https://github.com/muinocriz/smartphoneSellOut/commit/0b29afc) / [3f17ac5](https://github.com/muinocriz/smartphoneSellOut/commit/3f17ac5)：热销机型与榜单研究模块第一轮移动端海报排版：1080参考坐标保留，等效400px逻辑设计；标题72、副标题43、核心40、图例及坐标轴36、附注33，低于阅读目标提示。趋势/追踪/代际双轴图例换行、周次疏化，独立趋势PNG按系列增加高度，页眉页脚自动换行，直接表格增大字号与行高；新增320/360/390/400px展示预览。密集矩阵、多面板及部分榜单局部尺寸仍有空间限制，未完成所有专题的独立重排。原比例、分辨率、安全区、水印及统计数据保留。未执行测试或构建。

- [e90a663](https://github.com/muinocriz/smartphoneSellOut/commit/e90a6634996fa27402817efcccbf1cccdaa74ea0) / [238a97c](https://github.com/muinocriz/smartphoneSellOut/commit/238a97cf275d5179e373af2f6d063bdd7dfb4084)：热销机型与榜单研究模块研究海报及直接 PNG 统一普通趋势、代际双轴、机型追踪、市场规模与销量分层、品牌增长贡献及品牌份额变化贡献的坐标轴字体规则。公共标题 19px/600、刻度 19px/550、周次 18px/550；独立数值及百分比使用 IBM Plex Mono，周次和标题使用思源黑体，密集子图保留尺寸约束。网页研究预览、图表数据与刻度计算不变。未执行测试或构建。

- [af6adac](https://github.com/muinocriz/smartphoneSellOut/commit/af6adacbd10b9eee9d7f112540cabc9039c561d1)：修复热销机型与榜单研究模块 Canvas 海报复合数值字体不一致；支持 `·`、`•` 分隔的独立数值组合（如 `116.4 万台 · 45.3%`），数字及紧随数字的百分号使用 IBM Plex Mono，单位与分隔符保持正文字体，机型名及普通说明不切换字体。未修改字号、布局、数据口径，未执行测试。

## 2026-11-24

- [c0ad1bb](https://github.com/muinocriz/smartphoneSellOut/commit/c0ad1bb)：销量数据处理模块新增本地宽表增量同步，项目与本地共用预览及应用逻辑，显示来源，保留现有长表冲突保护；一次确认同步支持整体撤销/重做，无需先上传 data.csv。未执行测试。

### 销量数据处理模块正式长表读取

- [9c2fc6f](https://github.com/muinocriz/smartphoneSellOut/commit/9c2fc6f) / [7f6a30d](https://github.com/muinocriz/smartphoneSellOut/commit/7f6a30d)：经用户授权公开根路径 sales-long.csv，保留 /studio/ 授权副本。销量数据处理模块默认读取项目长表和主数据，手动重读长表取代原宽表读取按钮；宽表仅用于手动增量同步或本地导入。草稿优先，旧宽表草稿提示备份后切换；读取失败不自动退回宽表。热销机型与榜单研究模块及原始榜单访问权限不变，模块间独立，无自动上传。未执行测试、构建或部署验收。

### 跟踪数据正式开售日期校正

- [eac4147](https://github.com/muinocriz/smartphoneSellOut/commit/eac4147) / [9f677b7](https://github.com/muinocriz/smartphoneSellOut/commit/9f677b7)：对照55个跟踪产品与机型主数据，针对差异及部分待核实日期查阅首销报道，修正宽表10行及长表对应99条日期；系列合计按已纳入统计组的首款成员正式开售日期，成员仍保留各自开售日。Pura 90系列 2026/5/9→2026/4/29；小米17系列 2026/3/6→2025/9/27；17 Ultra 2026/3/6→2025/12/27；17T系列 2026/6/8→2026/6/9；OPPO Find X9系列 2025/10/16→2025/10/22；Find X9 Ultra 2026/4/21→2026/4/24；Reno 16系列 2026/5/25→2026/5/29；荣耀 Magic 8系列 2026/1/19→2025/10/23；一加15T 2026/3/24→2026/3/25；iQOO Z11系列 2026/3/26→2026/1/15（Turbo首销）。
- [1230be1](https://github.com/muinocriz/smartphoneSellOut/commit/1230be1)：同步更正 Find X9 Ultra 和一加15T 主数据日期，并更新相关核实备注及来源。其他45个跟踪产品日期沿用原值，本轮不是全量逐型号独立来源认证。未修改销量、机型统计组、价格、配置或业务代码，未执行测试。

### 销量数据处理模块数据核查与日期修正

- [e4013cf](https://github.com/muinocriz/smartphoneSellOut/commit/e4013cf) / [46fb723](https://github.com/muinocriz/smartphoneSellOut/commit/46fb723) / [1e315cf](https://github.com/muinocriz/smartphoneSellOut/commit/1e315cf)：荣耀 WIN 正式开售日统一为2025/12/26（荣耀官方证实12/16为媒体沟通会、12/26发布即开售）；REDMI K100 依据既有核实记录统一为2026/10/31。宽表、长表日期同步，不修改销量。用户确认小米17系列统计组为标准版、Pro、Pro Max，17 Ultra及徕卡版独立；更新主数据备注。保留 Pura X Max 合并榜单别名并记录统计粒度已确认。
- [2d39b10](https://github.com/muinocriz/smartphoneSellOut/commit/2d39b10)：销量数据处理模块合并/特殊版本名称警告仅在已明确标记「统计粒度已确认」且当前销量表名称直接匹配标准机型时不重复触发，仍保留歧义、重复ID和日期检查。无机型专用算法，未执行测试或构建。旧本地草稿须由维护者按需重新导入最新项目文件，不自动覆盖。

- [ae9e2a0](https://github.com/muinocriz/smartphoneSellOut/commit/ae9e2a0)：销量数据处理模块取消宽表整50倍数筛除选项及导入、同步、删除统计逻辑；无显式运算符的有效数值均按精确累计记录保留，特殊记录冲突仍需人工确认。旧版销量追踪模块里程碑规则和既有CSV不变，未执行测试。

### 销量数据处理模块增量同步

- [ba083f2](https://github.com/muinocriz/smartphoneSellOut/commit/ba083f2)：新增「从项目宽表增量同步」，先导入已有长表，预览新增、相同、冲突、旧里程碑及人工核查项，确认后追加缺失精确累计记录，精确冲突仅在逐条勾选后覆盖。保留周增量、特殊记录、空白对应历史值；名称或元数据冲突不自动处理。支持撤销、草稿和长表导出；不自动上传，不改变旧版销量追踪模块、市场份额模块、热销机型与榜单研究模块及访问边界。未运行测试或构建。

### 热销机型与榜单研究模块共用扩展销量研究（新数据层）

- [ad52cbe](https://github.com/muinocriz/smartphoneSellOut/commit/ad52cbe) / [ea79e61](https://github.com/muinocriz/smartphoneSellOut/commit/ea79e61) / [93af1ac](https://github.com/muinocriz/smartphoneSellOut/commit/93af1ac)：主数据升级至 V3.3（110 条、20 列，新增 tracking_group），解析器升级 model-master-v2；由当时 data.csv 迁移 2026W34–W46 的 480 条累计销量记录至 sales-long.csv 八列长表，55 个跟踪产品、234 个空白单元格不生成记录，Mate 80系列 W46 的 1000 万台旧里程碑不迁移，待人工补录。保留宽表及原榜单 CSV，二者不随长表自动同步。
- [46bab4a](https://github.com/muinocriz/smartphoneSellOut/commit/46bab4a) / [62800f0](https://github.com/muinocriz/smartphoneSellOut/commit/62800f0) / [89f7e6f](https://github.com/muinocriz/smartphoneSellOut/commit/89f7e6f)：新增统一累计/周增量计算及融合引擎。直接精确周增量优先、可靠累计差分其次、完整前30名榜单估算补充；覆盖范围去重，合计项不拆分，缺失不补零，特殊运算符作为约束或近似观测而非精确值。先接入机型销量趋势。
- [f42066a](https://github.com/muinocriz/smartphoneSellOut/commit/f42066a) / [31c8edf](https://github.com/muinocriz/smartphoneSellOut/commit/31c8edf) / [47c6408](https://github.com/muinocriz/smartphoneSellOut/commit/47c6408) / [3463487](https://github.com/muinocriz/smartphoneSellOut/commit/3463487)：融合升级 fusion-v2，缓存按输入数据对象及榜单来源管理，公共口径切换覆盖14专题中的10项（机型销量、代际、产品结构、同档、价格带、品牌定位、芯片、新老产品、多维、品牌结构）。默认原始榜单；原始排名/矩阵、长尾、流动、跨市场品牌竞争及TOP30覆盖率不使用融合结果。固定组要求完整覆盖，重叠提示调整；自动属性组仅按有效去重样本汇总。扩展模式禁用插补、覆盖率淘汰和固定TOP K筛选，统计项计数不等于SKU数。
- [07475d9](https://github.com/muinocriz/smartphoneSellOut/commit/07475d9)：同步工作台、专题 CSV 与发布快照的扩展口径、来源及公众说明；机型 CSV 保留逐条来源和覆盖成员，聚合专题记录所选区间筛选前来源概况。完整融合核查明细界面尚未实现。旧版销量追踪模块、市场份额模块、销量数据处理模块业务逻辑未随本阶段融合改动。

### 销量数据处理模块 V3.3

- [fd5b2fb](https://github.com/muinocriz/smartphoneSellOut/commit/fd5b2fb)–[b8d83f9](https://github.com/muinocriz/smartphoneSellOut/commit/b8d83f9)：新增公开独立页面 sales-data-editor.html，首页在热销机型与榜单研究模块右侧增加「销量数据处理」标签（#sales-data-editor），iframe 隔离，不改变原模块的业务逻辑。
- [e2fc7ea](https://github.com/muinocriz/smartphoneSellOut/commit/e2fc7ea) / [b85df84](https://github.com/muinocriz/smartphoneSellOut/commit/b85df84)：默认读取项目 data.csv 和 model-master.csv，本地草稿优先恢复，保留手动导入/重新读取。累计及周增量分开编辑，旧宽表可选清除隐式整50里程碑，支持特殊运算符、自动推导预览、检查、主数据补录合并、Excel 粘贴、撤销/重做、本地草稿和长表/主数据导出。无服务器写入权限，正式更新须维护者提交 Git。
- 按维护者要求根路径 model-master.csv 公开；sales-long.csv、sales-estimates.csv、融合引擎和热销机型与榜单研究模块研究仍仅按 /studio/ 白名单发布。详见部署指南。

### 旧版销量追踪模块临时数据编辑与完整导出

- [ce874e2](https://github.com/muinocriz/smartphoneSellOut/commit/ce874e2)：累计模式双击或 Enter 编辑原始累计单元格；支持临时新增最多52周、撤销单元格修改及重置全部临时数据。同一标签页 sessionStorage 恢复；正式源观测变化时不恢复旧覆盖值。不改写仓库数据。
- [2841d9a](https://github.com/muinocriz/smartphoneSellOut/commit/2841d9a)：临时数据默认追加「含本标签页临时数据，仅供参考」，允许编辑，正式附注与临时附注分开保存。
- [1558e45](https://github.com/muinocriz/smartphoneSellOut/commit/1558e45)：导出完整原始宽表 data.csv，合并显式临时修改与新增周列，保留全部产品、原列顺序及未修改值，不导出插补或拟合结果。

### 数据维护

- [7711030](https://github.com/muinocriz/smartphoneSellOut/commit/7711030)：维护者更正小米自研芯片供应商名称为玄戒，后续 V3.3 主数据保留该归类。
- [b21baa7](https://github.com/muinocriz/smartphoneSellOut/commit/b21baa7)：data.csv 补录 2026W46 累计销量：Pura 90系列 188.47、小米17 Ultra 27.04、小米18系列 48.46、荣耀Magic 9系列 61.72（万台）。
- 本组更新未运行测试、构建或线上验收。记录按 UTC 提交日期；新架构维护章节使用新加坡本地日期 2026-11-25。


- 统一热销机型与榜单研究模块普通主次操作按钮、顶部模块页签及研究专题导航的字体与基础尺寸；工作台返回/切回来源、直接PNG/生成图卡等并列按钮保持同高同字号，模块页签选中仅变色。未执行测试或构建。

- 热销机型与榜单研究模块研究专题导航使用独立按钮样式，选中只切换背景、文字和边框颜色，统一字号、字重、行高与尺寸，消除切换专题时布局跳动；其他操作按钮不变。未执行测试或构建。

### 热销机型与榜单研究模块研究图表直接导出统一

- 全部14项研究专题增加统一的「导出当前图表 PNG」入口，与发布图卡并列；移除机型趋势专属SVG截图导出。直接导出冻结当前视图与数据，复用图卡 Canvas 内容渲染、主题、水印及导出宽度，自适应画布，不使用安全区；长尾表格视图导出完整统计表，无有效结果禁用，超长图安全缩放提示。发布图卡、CSV、ZIP及原始数据不变。未执行测试或构建。

### 热销机型与榜单研究模块跨模块研究重构

- 覆盖率专题升级为「TOP30市场覆盖率与销量分层」：默认上下双图，保留市场总销量情景区间与趋势检查，下图为TOP3、TOP4–10、TOP11–30及榜外的100%堆叠结构。无可行区间不绘制分层，其他诊断视图保留。
- 品牌结构流向更名为「榜内与全市场品牌竞争分析」，保留双周及多周流向，增加六大母品牌3行×2列榜内/榜外及品牌总销量环比贡献组图；共用市场规模情景、SKU和趋势参数，保留榜外增减区间及跨零状态。
- 删除独立品牌头部效应专题、专用参数及发布入口；研究专题由15项减至14项。新图预览、PNG、完整统计、图表CSV、清单同步接入；原始CSV不变。未执行测试、构建或浏览器验收。

### 热销机型与榜单研究模块研究专题清理

- 移除独立系列销量趋势：TOP30不能保证每个系列的全部机型均在榜，删除专题入口、周销量/累计汇总、发布入口及默认文案；仅恢复仍受支持的分组配置，旧专题发布方案不再重建。保留共享系列属性、产品结构分组和代际配对，以及全部原始数据。研究专题剩余15项。未执行测试或构建。

### 热销机型与榜单研究模块代际替代分析

- 代际双轴图的销量数字、替代率百分比、周次及轴标题均改用既有网页 SVG 研究图的系统无衬线字体（常规字重），不再对轴刻度使用 IBM Plex Mono；网页预览与 PNG 同步，其他图表字体不变。
- 双轴图的轴标题、数字刻度与周次采用常规研究图卡的统一字号及字重；网页预览按 UI 尺度绘制，并在数字字体加载完成后重绘。量程及参考线不变。
- 优化左轴自适应量程：按当前有效合计周增量峰值预留5%顶部空间，独立确定刻度步长与轴上限，避免例如52.3万台峰值被粗略扩展至100万台；右轴及两条参考线保持不变。
- 改为自然周柱线双轴图：左轴两代合计周增量（万台），右轴新代周销量占两代合计的比例（0–100%）；50%与80%只画参考虚线，取消逐点、柱顶及参考线附加数值标签。预览及PNG共用绘图，数据表、图表CSV、发布清单同步适配；沿用原缺失与插补口径。未执行测试、构建或浏览器验收。

## 2026-11-23

- [06befe5](https://github.com/muinocriz/smartphoneSellOut/commit/06befe5) / [729aa2c](https://github.com/muinocriz/smartphoneSellOut/commit/729aa2c) / [e51e1fa](https://github.com/muinocriz/smartphoneSellOut/commit/e51e1fa) / [63e35c8](https://github.com/muinocriz/smartphoneSellOut/commit/63e35c8)：热销机型与榜单研究模块统一对外图卡默认文案，移除内部模块号和标定术语，合并图表标题区并保留附注编辑。

- [b973c23](https://github.com/muinocriz/smartphoneSellOut/commit/b973c23) / [f9413dc](https://github.com/muinocriz/smartphoneSellOut/commit/f9413dc) / [89b6df5](https://github.com/muinocriz/smartphoneSellOut/commit/89b6df5) / [eac43c5](https://github.com/muinocriz/smartphoneSellOut/commit/eac43c5)：热销机型与榜单研究模块引入基于苹果份额的 TOP30 市场覆盖率区间，可叠加榜外 SKU 数量约束、进行多周环比核对，并提示约束冲突。

- [0bb6254](https://github.com/muinocriz/smartphoneSellOut/commit/0bb6254) / [5911552](https://github.com/muinocriz/smartphoneSellOut/commit/5911552) / [5a53f0b](https://github.com/muinocriz/smartphoneSellOut/commit/5a53f0b) / [72adf35](https://github.com/muinocriz/smartphoneSellOut/commit/72adf35)：热销机型与榜单研究模块新增自定义首发价筛选和交叉分析价格带，热力图按数值区间排序；价格控件独立排布，以减少筛选时布局跳动。

- [6d5ee1e](https://github.com/muinocriz/smartphoneSellOut/commit/6d5ee1e) / [3048c25](https://github.com/muinocriz/smartphoneSellOut/commit/3048c25) / [299ae14](https://github.com/muinocriz/smartphoneSellOut/commit/299ae14) / [ac810f7](https://github.com/muinocriz/smartphoneSellOut/commit/ac810f7)：热销机型与榜单研究模块新增榜内与全市场品牌结构双流向视图，支持双周份额变化高亮和多周相邻同品牌色带；价格带、芯片和上市年龄等历史堆叠也统一连接样式。

- [b7b7266](https://github.com/muinocriz/smartphoneSellOut/commit/b7b7266) / [651be34](https://github.com/muinocriz/smartphoneSellOut/commit/651be34)：旧版销量追踪模块的桌面与手机 PNG 支持可换行的免责附注，浏览器记住自定义文案并可恢复默认。

- [9cfa327](https://github.com/muinocriz/smartphoneSellOut/commit/9cfa327) / [63d88c5](https://github.com/muinocriz/smartphoneSellOut/commit/63d88c5) / [e309465](https://github.com/muinocriz/smartphoneSellOut/commit/e309465) / [53ec36a](https://github.com/muinocriz/smartphoneSellOut/commit/53ec36a)：补录 W46 TOP30 榜单，补齐 W38–W41 市场份额，并更新 W46 华为 Mate 90 系列、Pura X View 与苹果 iPhone 18 Pro 系列累计销量。

- [0535907](https://github.com/muinocriz/smartphoneSellOut/commit/0535907) / [0930114](https://github.com/muinocriz/smartphoneSellOut/commit/0930114)：补充华为 Mate 80 Pro Max 的主数据，以及 Pura X Max 和典藏版的榜单名称别名。

## 2026-11-22

- [ca7e1aa](https://github.com/muinocriz/smartphoneSellOut/commit/ca7e1aa) / [0f4d6e6](https://github.com/muinocriz/smartphoneSellOut/commit/0f4d6e6)：将 W40 历史榜单由 TOP29 扩展为 TOP40，保留原 29 项销量估算；补充荣耀 Magic9 超能版及华为 nova 16 Pro 主数据。

### 热销机型与榜单研究模块机型销量与原始排名联合追踪

- [0e55546](https://github.com/muinocriz/smartphoneSellOut/commit/0e55546) / [f62d30f](https://github.com/muinocriz/smartphoneSellOut/commit/f62d30f) / [396a194](https://github.com/muinocriz/smartphoneSellOut/commit/396a194) 新增原始榜单排名折线、销量与排名双图、历史排名矩阵，排名轴按所选实际名次范围自适应，较高名次在上；双图联动查看同周销量及名次。排名不插补、不因筛选重排，缺榜与无排名记录区分。当前图表支持带工作台水印的独立 PNG 导出，不应用安全区裁切。
- [0925e7c](https://github.com/muinocriz/smartphoneSellOut/commit/0925e7c) / [c534803](https://github.com/muinocriz/smartphoneSellOut/commit/c534803) / [bc1ed3e](https://github.com/muinocriz/smartphoneSellOut/commit/bc1ed3e) 四种追踪视图接入图文工作台冻结快照；组合图的图表 CSV 与发布清单同时保留显示销量、原始排名及对应统计口径。
- [8cf1766](https://github.com/muinocriz/smartphoneSellOut/commit/8cf1766) 机型折线统一母品牌识别色，按已知机型身份排序分配12档深浅变化；不随当前勾选顺序重新配色。
- [a77d2b0](https://github.com/muinocriz/smartphoneSellOut/commit/a77d2b0) / [5cb9171](https://github.com/muinocriz/smartphoneSellOut/commit/5cb9171) / [ba9d390](https://github.com/muinocriz/smartphoneSellOut/commit/ba9d390) 新增18种数据点形状及空心/实心组合，按当前机型顺序分配、超出循环；同一选择下销量与排名共用标记。原生 SVG/Canvas 共用几何逻辑，网页图例、独立 PNG、工作台图卡图例同步适配；虚线仍表达销量插补，空心不再单独代表插补。标记并非永久机型属性，选机变化可能重新分配。
- 本轮新增追踪与标记功能未做浏览器或导出验收；研究配置仍为 v8、发布方案 v10、视觉配置 v2。

### 热销机型与榜单研究模块图卡文案、布局及来源导航

- [7e44e50](https://github.com/muinocriz/smartphoneSellOut/commit/7e44e50) 存档字段标签简化为“系列（区分同周期不同口径）”。
- [6b097a1](https://github.com/muinocriz/smartphoneSellOut/commit/6b097a1) 对比图 A/B 标签改为“参考机型／对比机型”；空/null 角标水印隐藏，双空回收顶部72px。该提交此前完成语法及模拟布局检查，未做浏览器实测或部署验证。
- [2ad0f38](https://github.com/muinocriz/smartphoneSellOut/commit/2ad0f38) / [a814b61](https://github.com/muinocriz/smartphoneSellOut/commit/a814b61) / [9900dd5](https://github.com/muinocriz/smartphoneSellOut/commit/9900dd5) 研究图表内附注与页脚免责说明独立编辑，空文案隐藏并回收空间；展示编辑不改变冻结统计口径。
- [e776cb0](https://github.com/muinocriz/smartphoneSellOut/commit/e776cb0) / [aea29de](https://github.com/muinocriz/smartphoneSellOut/commit/aea29de) / [036c6a7](https://github.com/muinocriz/smartphoneSellOut/commit/036c6a7) 新增独立图表主标题、副标题编辑，默认主标题为统计区间、副标题为空，保存编辑并移除硬编码图表头部；空行不占空间。
- [ee5d8c8](https://github.com/muinocriz/smartphoneSellOut/commit/ee5d8c8) / [a2f44ae](https://github.com/muinocriz/smartphoneSellOut/commit/a2f44ae) / [2030ba4](https://github.com/muinocriz/smartphoneSellOut/commit/2030ba4) 统一历史榜单生成图卡入口；工作台新增返回来源操作，根据当前发布来源返回历史榜单或专题研究，不重置冻结发布内容与来源控件。
- 文案及导航改动未做浏览器或线上验收。

### 旧版销量追踪模块跨期累计观测研究

- 新增原始/线性/趋势约束模式，最近3/4/6/8个断更前连续真实周增量估计趋势，以新累计端点守恒；不足或趋势不明显退回线性，累计下降不估算。真实与估算在图表及 PNG 区分，原始 CSV 不变。
- 区分本周与跨期里程碑，达到（≥）50万整数倍，按历史最高真实值识别新门槛；跨期提示确认区间及可选估计达成周。整列缺周按 ISO 补空白，真实周增量默认选机不使用估算。未运行测试或构建。

### 更正畅享 100 历史统计项

- 按维护者确认，W44 原名称「华为 畅享100m」为录入错误，W44 与 W45 均更名为「华为 畅享 100（含100m）」，统一永久 ID `华为-畅享-100`。删除冗余主数据记录，保留两种旧称为明确别名。主数据由53条降为52条；销量、排名及标定字段不变。
- 研究配置 v8、发布方案 v10，旧配置不迁移，视觉配置保留。未运行构建或测试。

### 含其他版本的统计项命名与价格口径

- 修改两个华为统计项的标准显示名称为括号含版本描述，永久 ID 不含描述，保留旧榜单名称为明确别名；独立畅享 100m 保持独立。历史销量 CSV 不变。
- 取消合并项价格和 RAM/ROM 排除，使用主数据代表性数值，统一价格带筛选及统计。研究配置 v7、发布方案 v9 不迁移旧值，视觉偏好不变。未运行构建或测试。

## 2026-11-21

### 旧版销量追踪模块里程碑下限与导出修正

- [795928e](https://github.com/muinocriz/smartphoneSellOut/commit/795928e) data.csv 新增 2026W46，华为 Mate 80 系列填入 1000 万台里程碑下限，其他未提供 W46 的机型留空。
- [76190f9](https://github.com/muinocriz/smartphoneSellOut/commit/76190f9) / [3396e73](https://github.com/muinocriz/smartphoneSellOut/commit/3396e73) / [6a8a468](https://github.com/muinocriz/smartphoneSellOut/commit/6a8a468) 正数恰为50万台整数倍视为虚拟累计下限，与间隔无关；允许作为估算区间任一端点（含两端均为虚拟点），不参与真实周增量及历史趋势样本；含虚拟左端点的差额仅为参考。
- [b9cb8f2](https://github.com/muinocriz/smartphoneSellOut/commit/b9cb8f2) PNG 副标题按宽度自动换行并预留绘图区顶部空间，保留估算及里程碑说明；[375452d](https://github.com/muinocriz/smartphoneSellOut/commit/375452d) 删除桌面及手机 PNG 底部网址水印。
- 未运行测试或构建。

### 热销机型与榜单研究模块研究发布收尾（P5）

- 统一十四专题冻结快照与发布清单，ZIP 补充标题轮播、精确图表数据 CSV、JSON 配置及原完整统计 CSV；保留有效自然周、主数据版本及生命周期原始周映射。
- 统计附注不可被旧专题或自定义内容覆盖，账号水印保留，切回榜单恢复原内容；图表过密及无效结果防护、完整发布签名。研究配置 v6 不变，发布方案 v8，视觉偏好保留。维护者验收清单已更新，未执行构建、测试或部署。

### 热销机型与榜单研究模块新老产品与多维竞争研究

- 新增新老产品结构分析与多维产品竞争分析，现有十四个专题、五个分类。年龄按当周开售周龄分段，新品贡献分母包含未知；多维交叉支持末周/有效周汇总、销量及项次、全样本/行内/列内销量占比。
- 新增共享热力图渲染，图表合并次要类别，完整交叉表及覆盖率随 CSV 与发布快照导出；研究配置 v6、发布方案 v7。未修改原始 CSV，未运行构建或测试。

### 热销机型与榜单研究模块产品属性竞争研究

- 新增价格带竞争、品牌产品定位与芯片平台竞争，统一原始观测、TOP K、属性筛选、覆盖率及发布快照；研究共十二项。首发价不等于 ASP，合并项价格为未知，芯片归类按主数据。
- 新增自定义价格带、历史结构/趋势、末周矩阵和排名、品牌加权首发价及高价贡献。研究配置 v5、发布方案 v6；原始 CSV 不变，未运行测试或构建。

### 热销机型与榜单研究模块生命周期研究

- 机型及同档代际支持完整销售周对齐、W1 起累计及原始自然周映射；长尾增加上市年龄、保持率、末周销量散点；榜单流动区分新品首次观测、老机首次观测、回榜及未知年龄。
- 研究配置 v4、发布方案 v5；原始 CSV、既有插补算法与访问控制不变。未执行构建或测试。

### 热销机型与榜单研究模块属性筛选与自动分组

- 删除促销区间对比及活动区间参数、统计、发布入口，现有研究九项。
- 新增受保护的 `product-research.js`，共享属性筛选及自动分组；系列/结构支持固定成员和当期原始入榜，代际按前代关系选择单机或系列，保留手动编辑。机型 CSV 与图卡使用相同筛选后选择。
- 研究配置 v3、发布方案 v4，旧版不迁移，视觉偏好保留。原始 CSV 不变，未运行构建或测试。

### 热销机型与榜单研究模块统一机型主数据关联

- 新增受保护的 `model-master.js`，浏览器与 Node 共用解析、索引、标准名称/别名精确关联、属性查询及审计。主数据独立加载，失败不阻塞历史记录；未匹配机型保留独立标识，同榜重复身份不合并也不重复计量。
- 研究序列使用永久 `model_id`；派生面板改用 `sequence_id` 与 `model_id`，保留 `raw_model`，移除旧名称主键及 iPhone 硬编码预设。默认机型、系列/版本和前代关系从当前数据生成，手动分组保留。
- 派生算法升级 weekly-panel-v2，生成清单 schema v2 记录主数据与关联算法哈希；研究配置升至 v2、发布方案 v3，无旧版迁移。原始 CSV 不变，未执行测试、构建或部署验收。

### 热销机型与榜单研究模块机型主数据准备

- 新增 `model-master.csv`，初始版本包含 53 个机型及合并统计项、19 个字段，保存机型固定标识、别名、系列、正式开售日期、代际、首发价、芯片归类、起售 RAM/ROM 与来源备注。主数据独立维护，暂未接入网页研究计算。
- 文件仅列入 `protectedFiles`，构建复制到 `/studio/model-master.csv`，沿用热销机型与榜单研究模块 Access 与 Worker JWT 校验；不在公开根路径发布。实际部署与访问权限尚待维护者验收。
- [4f95eaf](https://github.com/muinocriz/smartphoneSellOut/commit/4f95eaf) 将 `data.csv` 的 iPhone 17 系列日期由预购日 2025/9/12 修正为正式开售日 2025/9/19；`date` 字段按正式开售日维护。

### 市场份额模块公开访问

- [8480289](https://github.com/muinocriz/smartphoneSellOut/commit/8480289) 旧版销量追踪模块、市场份额模块无需登录，市场份额页面、CSV 和依赖由根路径公开提供；热销机型与榜单研究模块及历史销量、衍生数据继续受 /studio/* Access 与 Worker JWT 校验保护。
- 保留 /studio/market-share.csv 等兼容副本供热销机型与榜单研究模块跨模块研究使用，原始 CSV 仍统一在仓库根目录维护。
- 更新中英文 README、维护与部署指南；未执行构建、测试及线上验收。

### 销量追踪、数据与图卡体验

- [bcfd732](https://github.com/muinocriz/smartphoneSellOut/commit/bcfd732) 修正历史 CSV 中小米 18 系列名称的空格写法，不改变估算销量。截至本次文档基线，W38–W45 共 8 期、239 条源记录（W40 为 TOP29，其余各 30 条）；此为文件行数统计，不代表运行验收。
- [b1c5da4](https://github.com/muinocriz/smartphoneSellOut/commit/b1c5da4) 旧版销量追踪模块禁用鼠标滚轮及触控板滚动缩放。
- [ab235e0](https://github.com/muinocriz/smartphoneSellOut/commit/ab235e0) / [e7166ab](https://github.com/muinocriz/smartphoneSellOut/commit/e7166ab) 市场份额模块移除区块编号，PNG 导出独立为 CSV 数据区之后的同级面板。
- [e4b5b42](https://github.com/muinocriz/smartphoneSellOut/commit/e4b5b42) / [33b5e40](https://github.com/muinocriz/smartphoneSellOut/commit/33b5e40) 两个图卡工作台统一抖音安全区控件和独立规避行为，右侧默认 13%、底部默认 10%，参考线仅供预览。
- [be331ee](https://github.com/muinocriz/smartphoneSellOut/commit/be331ee) 共用 `poster-export.js`：分辨率、作业状态、字体等待、Blob 导出和下载重试集中管理；模块各自保留 SVG／Canvas 渲染和发布数据。
- [5294e24](https://github.com/muinocriz/smartphoneSellOut/commit/5294e24) / [2868eee](https://github.com/muinocriz/smartphoneSellOut/commit/2868eee) 导出按钮统一静态文案“导出”；启用安全区时新增“多版本导出”，同一发布快照输出规避版、完整版两张 PNG，串行渲染，提供分别下载入口。
- [f0a1423](https://github.com/muinocriz/smartphoneSellOut/commit/f0a1423) / [40a9836](https://github.com/muinocriz/smartphoneSellOut/commit/40a9836) / [7341917](https://github.com/muinocriz/smartphoneSellOut/commit/7341917) 精简预览说明、标题、附注及状态标签；质量提示仅在有实际问题时展示，调整专题和图卡编辑文案。

### 热销机型与榜单研究模块历史 CSV 初始化回归修复

- [7341917](https://github.com/muinocriz/smartphoneSellOut/commit/7341917) 精简提示元素后遗留 `trackerParameterHint` 和 `.panel-desc` 两处 DOM 依赖，可能导致脚本初始化中断。
- [e55eded](https://github.com/muinocriz/smartphoneSellOut/commit/e55eded) 删除残留文本操作；历史 CSV 读取先启动，专题研究与估算存档改为独立初始化函数；研究、工作台同步及估算控件更新分别捕获异常，避免研究失败阻断历史读取。历史榜单显示不再依赖专题初始化或工作台销量格式化函数。仍保留单文件、共享历史状态和现有业务接口，不是完整物理模块拆分。
- [2cb2c2f](https://github.com/muinocriz/smartphoneSellOut/commit/2cb2c2f) 将专题导航挂载到保留的标题 `h2` 后方，移除已删除说明的筛选引用。上述修复未执行自动或线上运行测试。

## 2026-11-20

### 热销机型研究与图文工作台（热销机型与榜单研究模块）

- [437fead](https://github.com/muinocriz/smartphoneSellOut/commit/437fead) 旧版销量追踪模块导出图的网址水印更新为 Cloudflare Workers 生产域名。
- [f2d4225](https://github.com/muinocriz/smartphoneSellOut/commit/f2d4225) 补充 W38 起历史榜单数据，为 iPhone 17 系列同期销量研究提供估算依据。
- [0d471b9](https://github.com/muinocriz/smartphoneSellOut/commit/0d471b9) / [e98bd84](https://github.com/muinocriz/smartphoneSellOut/commit/e98bd84) / [5b3ff4d](https://github.com/muinocriz/smartphoneSellOut/commit/5b3ff4d) 新增热销机型追踪、归一化机型标识、连续 ISO 周面板；支持不同规模榜单（含 TOP29）、短期缺失插补与动态末名门槛；四个功能 Tab 独立切换。
- [8047605](https://github.com/muinocriz/smartphoneSellOut/commit/8047605) / [09a6d49](https://github.com/muinocriz/smartphoneSellOut/commit/09a6d49) 支持研究区间、覆盖率分母、原始／插补模式、最大缺失周数、整周缺榜及末周估算开关；自定义机型分组、同档代际配对与固定 TOP K 原始样本比较。
- [7d93e72](https://github.com/muinocriz/smartphoneSellOut/commit/7d93e72) / [682bb6e](https://github.com/muinocriz/smartphoneSellOut/commit/682bb6e) / [c46b770](https://github.com/muinocriz/smartphoneSellOut/commit/c46b770) 研究专题接入图文工作台，支持高清图卡与专题 CSV、文案打包；新增跨模块品牌头部效应、全市场对比、品牌份额堆叠、双周流向及 CR／HHI 集中度分析。
- [de39b5e](https://github.com/muinocriz/smartphoneSellOut/commit/de39b5e) / [623b6ed](https://github.com/muinocriz/smartphoneSellOut/commit/623b6ed) 统一母品牌聚合、各专题独立分组、有效统计区间和附注；发布数据以冻结快照为准。专题按产品销量研究、榜单生态研究、跨模块研究分类，共十项。
- [f5827d4](https://github.com/muinocriz/smartphoneSellOut/commit/f5827d4) / [cf13b6a](https://github.com/muinocriz/smartphoneSellOut/commit/cf13b6a) / [0ae61dd](https://github.com/muinocriz/smartphoneSellOut/commit/0ae61dd) 安全区改为独立横纵留白而非整体缩放；移除工作台步骤编号、调整设定位置、修复安全区焦点滚动。

### 共用实现、代码清理与发布基础设施

- [74120cd](https://github.com/muinocriz/smartphoneSellOut/commit/74120cd) 修复公共品牌工具的私有部署白名单及市场份额模块 CSV 初始化错误提示；[0cf6297](https://github.com/muinocriz/smartphoneSellOut/commit/0cf6297) 极简纯白主题改为红涨绿跌。
- [dd36f96](https://github.com/muinocriz/smartphoneSellOut/commit/dd36f96) 拆分热销机型与榜单研究模块标定、图卡渲染、工作台、数据引擎与图表；新增版本化研究／视觉／发布方案、本地配置和可复现派生数据构建。浏览器与 Node 共用 `sales-series.js`，构建生成受保护的周销量面板与元数据清单。
- [99e047b](https://github.com/muinocriz/smartphoneSellOut/commit/99e047b) / [50125ca](https://github.com/muinocriz/smartphoneSellOut/commit/50125ca) 移除过时界面、仓库根目录派生快照及 `tests/`，清理旧兼容并保留可编辑文案；市场份额模块不再内置示例份额。
- [b2fa4f4](https://github.com/muinocriz/smartphoneSellOut/commit/b2fa4f4) / [475856f](https://github.com/muinocriz/smartphoneSellOut/commit/475856f) / [d66291b](https://github.com/muinocriz/smartphoneSellOut/commit/d66291b) / [11d7601](https://github.com/muinocriz/smartphoneSellOut/commit/11d7601) 精简市场份额模块、热销机型与榜单研究模块标题、说明及状态标签，统一主题 ID、渲染入口与按版本读取本地配置，移除旧配置迁移。
- [f4043ce](https://github.com/muinocriz/smartphoneSellOut/commit/f4043ce) / [e5a9c01](https://github.com/muinocriz/smartphoneSellOut/commit/e5a9c01) / [0b200f4](https://github.com/muinocriz/smartphoneSellOut/commit/0b200f4) / [112bf13](https://github.com/muinocriz/smartphoneSellOut/commit/112bf13) 统一水印默认值、控件和渲染参数，复用份额 SVG 组件、涨跌样式、双周堆叠几何、海报主卡几何和数字字体分词，合并共享表单 CSS 及清理覆盖声明。

### Cloudflare 分模块访问部署

- 新增 Cloudflare Workers 资产白名单构建、独立 /studio/ 受保护路径及服务端 Access JWT 校验；旧版销量追踪模块保持公开，市场份额模块、热销机型与榜单研究模块页面及 CSV 只在授权路径提供。缺少配置时私有路径默认拒绝。
- 首页保留原标签并增加授权状态检查和顶层登录入口；本地开发操作不受影响。保留三个 CSV 原始维护路径，部署不包含开发文档和测试。
- 新增 Cloudflare 部署指南；部署代码提交时尚未执行线上验收。
- **部署迁移完成（维护者确认）**：生产入口更新为 [Cloudflare Workers](https://smartphonesellout.zirconium.workers.dev/)；GitHub 仓库已确认转为 Private，旧 GitHub Pages 由维护者关闭。维护者确认公开首页正常、两个 `/studio/` 私有 CSV 在无痕未登录状态下要求认证，并确认指定邮箱 Access 验证成功。同步更新中英文 README、维护指南及部署指南。此次文档更新未独立取得线上 HTTP 响应，也未执行完整的历史部署／会话过期验收。

### 榜单估算历史数据库与图文复用（热销机型与榜单研究模块）

- [908cebc](https://github.com/muinocriz/smartphoneSellOut/commit/908cebc86dafc975e8e325ff7e1c115ec1c570ac) **正式历史存档**：新增 `sales-estimates.csv` 与 `sales-estimate-archive.js`；支持周榜、月榜、自定义日期范围及非固定 TOP 规模（截图识别支持 2–100 条柱条），区分标称 TOP 数和实收条数。按来源、榜单系列、周期类型和周期标识整期数据，不补零；同一期修订须确认整期替换。
- 自动读取仓库历史、导入本地标准 CSV、合并并导出完整历史文件；维护者提交同名 CSV 后实现跨设备读取。仓库读取失败时不视为空数据库，防止覆盖历史。本期明细、原标定报告、派生分析继续独立导出，发布 ZIP 新增标准销量 CSV。
- [de18b80](https://github.com/muinocriz/smartphoneSellOut/commit/de18b80362d0b0942d3b5cfca476bebf65879e6f) / [3545ca4](https://github.com/muinocriz/smartphoneSellOut/commit/3545ca4a3b616136f08f3be0d871162873c0a0fd) **可读榜单 ID**：保留中文名称，仅转义分隔符与转义字符；开发阶段不再兼容旧 URL 编码 ID。
- [84e4ded](https://github.com/muinocriz/smartphoneSellOut/commit/84e4ded0ce8a983ec5f060db063d4be5abbe63cc) **修复历史加载失败**：按实际日期和数值校验，接受表格软件保存的斜线日期及省略末尾零的万台数，重新规范化导出；增加异常行提示、刷新仓库历史按钮、缓存规避与下拉框加载状态。
- [ddae03a](https://github.com/muinocriz/smartphoneSellOut/commit/ddae03a2e3ada61899c2aad5d949378dcc00c8e9) / [e5b6487](https://github.com/muinocriz/smartphoneSellOut/commit/e5b648759af95946f362c30811d4891bd353f560) **历史榜单直接出图**：选择历史记录即可使用已存档销量、柱长、品牌系列及标定状态生成四类图卡、文案、派生 CSV 和 ZIP，无需再次上传截图或标定。历史 ZIP 保留载入并规范化后的存档字段与原保存时间；当前截图标定编辑器保持独立，可切回当前榜单。

### 榜单导入与图卡体验（热销机型与榜单研究模块）

- [2169659](https://github.com/muinocriz/smartphoneSellOut/commit/2169659ed5c809adcb1d7063dce3995b901170e1) **机型名称录入校验**：按原行号匹配排名，忽略尾部空行但保留中间空行，提示缺失、超出范围及未识别品牌的条目；刷新双机 PK 选项。
- [4f1d212](https://github.com/muinocriz/smartphoneSellOut/commit/4f1d212338e834d1cf6547a2546d7f0094c66850) / [be5b0ef](https://github.com/muinocriz/smartphoneSellOut/commit/be5b0ef0d4d1bc693b7e5b0f4e33983a8bb55d90) **展示精度统一**：结果表、历史榜单、四类图卡、概览与分析文案的估算销量统一以万台保留一位小数；差值和合计先计算后舍入，底层拟合、排名及 CSV 存储精度不变。
- [abcc4da](https://github.com/muinocriz/smartphoneSellOut/commit/abcc4da3bf870384482a377cd993fb658941d55c) / [a959ad4](https://github.com/muinocriz/smartphoneSellOut/commit/a959ad4d10943a27eb717d91d41a5948e97f46b6) **移除示例榜单**：删除两张 Base64 内嵌截图、原图查看区域、TOP40／TOP30 预设柱长数据及顶部三个旧标签；页面从空白标定编辑器启动，将唯一截图入口放在左侧上方。图片识别后释放临时 URL；历史数据从 CSV 读取。
- [a405927](https://github.com/muinocriz/smartphoneSellOut/commit/a40592735ea2c00c30ce62651646adadd03820b6) **可编辑榜单标签**：主视觉文案区在副标题下新增标签输入框，默认取历史规范榜单名或上传文件去除图片后缀的名称；换榜自动更新，可手动覆盖、清空或恢复默认，四类预览和导出共用。
- [731d5ba](https://github.com/muinocriz/smartphoneSellOut/commit/731d5ba9024c18352e2b042e6b72367e9e0ce8bf) **品牌图卡安全区**：将“系列归并”说明移至免责附注横线上方，与独立页脚同步避让底部和右侧安全区，主体图表预留说明空间。

### 市场份额与共用导出（市场份额模块、热销机型与榜单研究模块）

- [22289cb](https://github.com/muinocriz/smartphoneSellOut/commit/22289cbf72966e7a3b7d63ce241032628406e279) **规模比例堆叠图（市场份额模块）**：独立堆叠图和双图组合的堆叠部分采用大盘规模指数；基准周为 100，对比周按有明确方向和百分比的环比趋势估算，否则按持平处理。按基准周份额降序排列，拆分子品牌后独立排序；实际份额数值不变。
- [d9f9fde](https://github.com/muinocriz/smartphoneSellOut/commit/d9f9fdeffeecce1603daf2a3fb1a84800a2bcdae) **可选 PNG 分辨率**：两个出图台增加 1080／1620／2160／3240px 四档宽度（默认 2160px）；独立控制导出尺寸，不改变预览与排版。热销机型与榜单研究模块单图和 ZIP 同步使用选择的分辨率。
- [d94e479](https://github.com/muinocriz/smartphoneSellOut/commit/d94e47900801240f50f7c02a4cce7956f18c6b08) / [a55345b](https://github.com/muinocriz/smartphoneSellOut/commit/a55345bb9852b3167ce3027b3dba32ca084c02b9) 默认图片水印更新为“归零return0”，热销机型与榜单研究模块左上角账号默认文案同步更新；数据来源声明保持独立。市场份额模块调整页面标题和趋势文字颜色。

### 数据及文档

- `market-share.csv` 更新至 2026W46；`sales-estimates.csv` 首次录入 2026-W44、W45 榜单，后补充 W43，截至该日共 3 期 TOP30、90 条记录。
- 中英文 README 与维护指南同步补充历史 CSV、图文复用、展示精度和新截图导入流程。
- [4db512b](https://github.com/muinocriz/smartphoneSellOut/commit/4db512beed9c0fa45387d985676b03a2491435f7) / [8373a8e](https://github.com/muinocriz/smartphoneSellOut/commit/8373a8e7d71753fb50589a84d7a2876ecc8ed9b8) / [8b1c741](https://github.com/muinocriz/smartphoneSellOut/commit/8b1c741fa56957108566a77a6bfe6d3881b7b1d7) **文档集中校准**：按当前源码更新中英文 README 的功能与操作入口、维护指南的数据契约和长期设计规则，纠正旧堆叠图、固定导出尺寸及水印说明等过时描述；历史变更仍归本文件记录。

## 2026-11-19

### 销量追踪与完整销售周（旧版销量追踪模块）

- [d234c54](https://github.com/muinocriz/smartphoneSellOut/commit/d234c543a69232257ccffcae5ed7ae70be9fdb9c) **统一生命周期横轴**：按首个完整 7 天 ISO 自然周定义 W1；周一上市则当周为 W1，否则上市不足一周的部分为 P0。图表与表格共用完整销售周计算，缺失周不折算、不补零。
- [9515366](https://github.com/muinocriz/smartphoneSellOut/commit/9515366ae8ef5431634c1d89caa849f52aceaa0a) 提取共用 `iso-sales-week.js`，校验重复或无效 ISO 周；生命周期表新增 P0 天数和 P0 周末累计销量，后者不是 P0 单周增量。
- [7ffae29](https://github.com/muinocriz/smartphoneSellOut/commit/7ffae29e0470190376e6f0d87d99510daafec673) **近12周新机**：默认选择以 CSV 最新有效销量周为截止、近 12 个 ISO 周内上市且有销量记录的机型；可调整选择并保存为自定义列表快照。

### 市场份额数据化（市场份额模块）

- [#22](https://github.com/muinocriz/smartphoneSellOut/pull/22) 新增独立 `market-share.csv`、数据解析及导入模块；支持仓库自动读取、历史相邻周选择、最新周跟随、本地 CSV 导入、手动编辑与读取失败回退。OPPO、vivo 集团与子品牌统一去重口径，其他份额按差额补足；不与旧版销量追踪模块的累计销量混用。
- [f7e59a6](https://github.com/muinocriz/smartphoneSellOut/commit/f7e59a685421ec97f2d1ecda61ed96b1e55954c1) 切换统计周时，大盘趋势卡片始终同步当前选择的 CSV 数据，避免旧编辑内容残留。
- [8e6a6d1](https://github.com/muinocriz/smartphoneSellOut/commit/8e6a6d1b1b374650542988e8ff2e9a16c9a98ac4) 哑铃图隐藏子品牌附注，简化图表标签。

### 操作台共享样式与维护（市场份额模块、热销机型与榜单研究模块）

- [#23](https://github.com/muinocriz/smartphoneSellOut/pull/23) / [#24](https://github.com/muinocriz/smartphoneSellOut/pull/24) 引入 `studio-ui.css` 作为共用操作台样式；统一面板标题、表单、选择按钮、色卡、水印与 12／14／16／24px 四档字号；修正中英文混排、指标字重和色卡间距。
- [#25](https://github.com/muinocriz/smartphoneSellOut/pull/25) 移除市场份额模块 Tailwind CDN 及工具类，改用语义化 `market-share.css`，保留 SVG 海报、CSV 交互和 PNG 导出逻辑。
- [#26](https://github.com/muinocriz/smartphoneSellOut/pull/26) 两个出图台控件和首页导航统一系统 UI 字体，IBM Plex Mono 限定独立数值字段，海报和 ECharts 各自的字体规格不变。
- 补充完整销售周、CSV 数据契约、共享样式与按风险选择验收范围的维护规范；仓库增加相应日期、份额解析与样式检查代码。
- `data.csv` 补充 2026W45 七项折叠机型累计销量。

### 主题视觉系统统一（市场份额模块、热销机型与榜单研究模块）
- 采用 `poster-themes.js` 共用六套主题，市场份额模块 SVG 与热销机型与榜单研究模块 Canvas 的主题背景、文字、边框、主辅强调色完全对应；移除热销机型与榜单研究模块独立主题色字面量和 HTML 色卡硬编码。
- 两模块统一为主题色渐变外底、白色圆角主卡、白色图表内卡，并使用共用留边／圆角／点阵规格；各自业务图表和品牌识别色保留。
- 「编辑部米白」统一为新用户默认主题；已有浏览器本地选项仍被保留。详见 [维护与设计指南](docs/MAINTAINER_GUIDE.md)。


### 文档整理
- 精简中英文 README，只保留项目入口、功能概览、快速使用与重要数据限制。
- 将详细更新记录迁移至本文件，CSV 与设计约定迁移至 `docs/MAINTAINER_GUIDE.md`。

### 图文编辑与海报

- [#19](https://github.com/muinocriz/smartphoneSellOut/pull/19) **市场份额模块、热销机型与榜单研究模块图片水印**：新增斜向平铺与中心单个水印；可编辑文案、透明度、字号和间距；两种模式互斥，支持本地保存、实时预览和 PNG 导出，热销机型与榜单研究模块的 ZIP 图片也包含水印。
- [#18](https://github.com/muinocriz/smartphoneSellOut/pull/18) **市场份额模块战报文案编辑**：将两周趋势卡片的标签与趋势描述移入文案编辑区；新增底部数据口径、补充说明的独立输入框。
- [#17](https://github.com/muinocriz/smartphoneSellOut/pull/17) **热销机型与榜单研究模块白色卡片式海报**：浅灰蓝外底、圆角白色主卡、细边框和柔和阴影；TOP10 另有内层数据卡片。
- [#16](https://github.com/muinocriz/smartphoneSellOut/pull/16) **统一操作面板视觉**：市场份额模块、热销机型与榜单研究模块的安全区和主题设置从旧深色面板改为浅色卡片，保留蓝色选中态和红／橙安全区语义色。
- [#15](https://github.com/muinocriz/smartphoneSellOut/pull/15) **热销机型与榜单研究模块底部安全区**：免责声明独立定位于安全线附近，减少整体缩放导致的过度底部留白。
- [#14](https://github.com/muinocriz/smartphoneSellOut/pull/14) **热销机型与榜单研究模块滚动布局**：桌面端左侧操作栏独立滚动，右侧图卡预览保持可见；移动端改为上下排列。
- [#11](https://github.com/muinocriz/smartphoneSellOut/pull/11) **双机销量 PK**：机型名称优先单行，放不下时移除可识别的品牌前缀并自适应字号；优化卡片与倍数分析间距。

### 字体与界面

- [#13](https://github.com/muinocriz/smartphoneSellOut/pull/13) **数值字段专用字体**：纠正混排文本的过度数字拆分。现仅独立数据字段优先使用 IBM Plex Mono；日期、机型名称与普通说明文字保持正文字体。
- [#12](https://github.com/muinocriz/smartphoneSellOut/pull/12) **数字字体基础支持**：在市场份额模块、热销机型与榜单研究模块接入 IBM Plex Mono，并优化 SVG／Canvas 数字测量和数值左对齐。最终适用范围以 #13 为准。
- [#10](https://github.com/muinocriz/smartphoneSellOut/pull/10) **市场份额模块视觉统一**：将旧深色控制台改为浅色网页界面，改善输入区、图表选择与预览舞台的视觉层级；设置面板后续由 #16 进一步统一。

### 模块集成

- [#9](https://github.com/muinocriz/smartphoneSellOut/pull/9) **新增热销机型与榜单研究模块**：上线榜单截图柱长测量、销量标定、异常校验、品牌系列分析、四类发布图卡、安全区预览，以及 PNG／CSV／ZIP 导出；首页新增第三个标签和直达链接。

### 本次开发阶段已有的基础功能

- **销量追踪**：累计销量和周增量折线、横轴切换、机型筛选、自动里程碑、我的列表、桌面／手机 PNG。
- **市场份额**：两周品牌／子品牌占比对比、五种图表、六套配色、3:4 海报和抖音安全区。
- **榜单推算**：单机或最多五机合计销量标定；支持 `782.87-689.03` 形式的累计差值输入，异常标定提示与不同榜单独立计算。

> 以上列出重要变化而非逐行代码差异。具体实现、已有测试记录及当时的限制，请参阅对应 PR 或提交；常规数据维护合并记录，不逐条列出机型销量。

### 旧版销量追踪模块虚拟里程碑下限

- 正数且为50万台整数倍即识别为虚拟点，不判断间隔；累计视图、表格及导出标明 ≥，允许确认里程碑，不作为精确差分或拟合端点/样本。虚拟点阻断跨期估算。不修改 data.csv，未运行构建或测试。

### 恢复里程碑下限情景估算

- 修正虚拟点阻断线性与趋势模式的问题：前一精确点到虚拟下限可按到达门槛的最小累计增量进行情景估算，累计虚线连接至空心菱形、周增量含结束周且均标≈。不同区间独立绘制；虚拟点不可作下一段起点，原始模式、真实差分、真实选机及里程碑确认口径不变。未运行构建或测试。

### 放宽虚拟点估算端点

- 真实点及虚拟里程碑均可作为估算左右端点；恢复虚拟到真实、虚拟到虚拟的插值和估算周增量（含相邻周）。历史趋势仍仅使用左端点结束的连续真实样本，不足回退线性；含虚拟左端点的端点差额仅作参考，非实际增量下限。保留原始观测、≥及≈标记、真实销量选机和原始 CSV。未运行构建或测试。

### 修复旧版销量追踪模块 PNG 副标题裁切

- 移动端导出将指标元数据和估算/里程碑说明分行，桌面导出按宽度换行；根据副标题实际行数预留绘图区顶部空间，保持导出尺寸和字号不变。未运行构建或测试。

## 2026-11-18

- [df38417](https://github.com/muinocriz/smartphoneSellOut/commit/df38417)：宽表补充 5 项 2026-W45 机型累计销量。


## 2026-11-17

- [3a6ea6b](https://github.com/muinocriz/smartphoneSellOut/commit/3a6ea6b)：宽表补充 14 项 2026-W45 机型累计销量。


## 2026-11-16

- [1925ab8](https://github.com/muinocriz/smartphoneSellOut/commit/1925ab8)：宽表补充 8 项 2026-W45 机型累计销量。


## 2026-11-15

- [3178fa8](https://github.com/muinocriz/smartphoneSellOut/commit/3178fa8) / [e42ed82](https://github.com/muinocriz/smartphoneSellOut/commit/e42ed82)：旧版销量追踪模块将最新周列移到开售日期后；PNG 文件名优先使用已选列表名，并区分桌面与手机。

- [5a5023a](https://github.com/muinocriz/smartphoneSellOut/commit/5a5023a)：宽表新增 2026-W45，补充 5 项机型累计销量。


## 2026-11-14

- [473505d](https://github.com/muinocriz/smartphoneSellOut/commit/473505d)：宽表补充 5 项 2026-W44 折叠机型累计销量。


## 2026-11-13

- [cd7d2da](https://github.com/muinocriz/smartphoneSellOut/commit/cd7d2da)：宽表补充 5 项 2026-W44 机型累计销量。


## 2026-11-12

- [31b692a](https://github.com/muinocriz/smartphoneSellOut/commit/31b692a) / [49ed9c3](https://github.com/muinocriz/smartphoneSellOut/commit/49ed9c3)：同步 14 项 2026-W44 累计销量并新增 2 个机型行；另补录一加 Ace 7 系列和 iQOO Neo 12 的数据。


## 2026-11-11

- [9ee974e](https://github.com/muinocriz/smartphoneSellOut/commit/9ee974e) / [3aaafe0](https://github.com/muinocriz/smartphoneSellOut/commit/3aaafe0) / [7fdb1d5](https://github.com/muinocriz/smartphoneSellOut/commit/7fdb1d5) / [c144299](https://github.com/muinocriz/smartphoneSellOut/commit/c144299)：旧版销量追踪模块恢复触屏上自然滚动，新增日间与深色切换和「本周里程碑」合集；默认按近期周增量选机，折线按品牌分配色系。

- [014993a](https://github.com/muinocriz/smartphoneSellOut/commit/014993a) / [87095ac](https://github.com/muinocriz/smartphoneSellOut/commit/87095ac) / [33db06c](https://github.com/muinocriz/smartphoneSellOut/commit/33db06c)：旧版销量追踪模块统一机型短名及移动端图表展示，推出桌面／手机 PNG；用线尾机型标签或序号和下方排行取代顶部图例。

- [ad6db2a](https://github.com/muinocriz/smartphoneSellOut/commit/ad6db2a)：宽表补充 7 项 2026-W44 机型累计销量。


## 2026-11-10

- [82c9e2f](https://github.com/muinocriz/smartphoneSellOut/commit/82c9e2f)：宽表新增 2026-W44 并补录 4 项机型累计销量。


## 2026-11-07

- [83a52b2](https://github.com/muinocriz/smartphoneSellOut/commit/83a52b2)：宽表补录 iPhone Duo 的 2026-W43 累计销量。


## 2026-11-06

- [3f1d288](https://github.com/muinocriz/smartphoneSellOut/commit/3f1d288)：宽表补充 12 条 2026-W43 机型累计销量。


## 2026-11-05

- [21edb98](https://github.com/muinocriz/smartphoneSellOut/commit/21edb98)：旧版销量追踪模块调整网页中文正文字体优先级。

