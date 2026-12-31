# 销量增量追踪模块 · 数据计算与展示逻辑

本文档描述销量增量追踪模块（`sales-increment.html` / `js/sales-increment.js`）从原始长表到图表与导出的完整计算与渲染规则，作为 AI 智能体与维护者理解该模块数据口径的主参考文档。

- 分区源码见 [js/increment/](../js/increment/)，依次为 core、series、lists、chart、export、editor。生产构建按此顺序合并，最后执行数据加载入口。
- 入口代码：[sales-increment.html](../sales-increment.html)、[js/sales-increment.js](../js/sales-increment.js)
- 长期业务约定：[DECISIONS.md](ai/DECISIONS.md)
- 当前验收与变更状态：[STATE.md](ai/STATE.md)

---

## 1. 输入与基础数据结构

1. **原始记录（`records`）**：每条记录为 `[key, period, kind, value, op]`，遵循 `SalesLongData.COLUMNS`。
   - `kind`：`cumulative`（累计销量）或 `weekly`（直接周销量）。
   - `op`：`=`（精确值）、`≈`（约数）、`>=`（下限/里程碑）、`<`（上限）。
2. **周历（`periods`）**：从所有记录的最早 ISO 周到最晚 ISO 周按 7 天连续补齐，并与 `sourcePeriods` 取并集排序。
3. **横轴映射**：
   - 自然周（`iso`）：按 `period` 对齐。
   - 完整销售第 N 周（`life`）：由 `IsoSalesWeek.firstFullWeekMonday` 与 `lifecycleWeekIndex` 计算，仅显示完整周。
   - 销售第 N 周（`launch`）在完整周前增加「开售当周」（内部索引 0），只映射 `partialWeek` 命中的自然周。周一开售直接从第 1 周开始。图表、对比表与导出均不标天数。

---

## 2. 核心计算管道（`seriesRows`）

`seriesRows(key, grouped)` 按以下三个有序阶段生成逐周行 `{ period, cumulative, direct, weekly, life }`。所有估算、递推与误差带均为**纯视图层计算**，不修改原始 `records` 与导出 CSV。

### 阶段 1：原始观测构建（所有缺失周模式均执行）

对 `periods` 中每一周 `i`：
- `cumulative`：直接取当周原始 `cumulative` 记录。
- `direct`：直接取当周原始 `weekly` 记录。
- `diff`：仅当本周 `cumulative.op === '='` **且**前一周 `previous.op === '='` 时，计算 `{ value: cumulative.value - previous.value, op: '=' }`；否则为 `null`。
- 开售日期所在 ISO 周（含周一开售）使用 `direct || cumulative`。开售前累计视为零，保留原值及运算符，不写入虚拟记录。三个横轴共用此规则。
- 其他周或开售日期无效时使用 `diff || direct`。首次披露晚于开售周时，不能把首条累计作为单周销量。

> 若「缺失周」控件为 **仅原始观测（`raw`）**，`seriesRows` 在此直接返回，不执行阶段 2 和阶段 3。

### 阶段 2：累计区间插值与非精确累计差分（`linear` / `fit` 执行）

按时间顺序扫描存在 `cumulative` 的周次，形成相邻累计锚点区间 `[start, i]`：

1. **准入条件**（任一不满足则跳过该区间）：
   - 区间不能从开售前跨入开售周或之后，以免覆盖开售周增量。
   - 两端运算符均在 `['=', '>=', '≈']` 中（`<` 不参与）；
   - `right.value >= anchor.value`（非负总增量）；
   - 若为相邻两周（`i - start === 1`），至少一端为 `>=` 或 `≈`（双 `=` 已在阶段 1 计算精确差）；
   - 区间 `(start, i]` 内**不存在**任何直接周记录 `direct`（避免覆盖或干扰直接周记录约束）。
2. **权重分配**：
   - **线性插值（`linear`）**：区间内每周等权均分总差 `right.value - anchor.value`。
   - **历史趋势约束（`fit`）**：调用 `trendSlope(rows, start)`，取 `start` 左侧历史窗口（默认 6 周）内连续 `=` 精确累计差做对数线性回归；需至少 3 个正增量且 $R^2 \ge 0.2$ 才启用非零斜率，斜率钳制在 $\pm\ln(1.25)$ 内，按指数权重分配。
3. **输出结果**：
   - 区间内每周写入 `row.weekly = { value: delta, op: '≈', estimated: true, lowerBound }`；
   - 区间中间缺失周（`j < count - 1`）写入 `row.cumulative = { value: cumulative, op: '≈', estimated: true, lowerBound }`；
   - 终点 `i` 保留原始 `cumulative`，不覆写。

### 阶段 2.5：短缺口夹逼周增量插补（`linear` / `fit` 执行，`fillWeeklyGaps`）

当两个可信非负周增量（阶段 1 原始 `=`/`≈` 直接周记录、开售当周的 `=`/`≈` 累计或相邻双 `=` 精确累计差，不含估算值）之间连续缺失 **1～3 周**，且缺口内部既无周记录也无原始累计时：

1. **内插先验**：
   - **线性插值（`linear`）**：按两侧可信周增量做算术线性内插；
   - **历史趋势约束（`fit`）**：两侧均大于 0 时做对数内插 $\exp((1-u)\ln d_L + u\ln d_R)$，任一端为 0 时退回算术线性内插。
2. **锚点总量校正**：若该缺口恰好唯一夹在两侧原始 `=`/`≈` 累计锚点之间（其余周均为可信周增量），按剩余总量 $C_{\text{右}} - C_{\text{左}} - \sum d_{\text{已知}}$ 对先验权重归一化（剩余量为负表示原始数据矛盾，跳过插补）。
3. **输出结果**：写入 `row.weekly = { value, op: '≈', estimated: true, gapFill: true }`（不修改原始 `direct`），不在最后一条观测之后外推。

### 阶段 3：周增量向后递推累计、交替断点反算与误差带（`linear` / `fit` 执行）

从 `i = 1` 到末尾顺序扫描 `rows`，维护当前连续递推的误差累积量 `linearErr` 与 `sqErr`：

1. **本周已有 `row.cumulative`**：
   - **交替断点周反算**：若 `!row.weekly`、本周 `cumulative` 为原始录入（`!row.cumulative.estimated`）且 `op` 为 `=` 或 `≈`、前一周 `prev` 为递推累计（`prev?.derivedFromWeekly === true`），且 `row.cumulative.value >= prev.value`，则补出：
     `row.weekly = { value: row.cumulative.value - prev.value, op: '≈', estimated: true }`。
   - **锚点重置**：无论是否触发反算，均将 `linearErr = 0; sqErr = 0`，不覆写原始 `cumulative`。
2. **本周无 `row.cumulative`**：
   - **向后递推条件**：前一周 `prev` 存在且为原始 `=`/`≈` 累计或上一步递推累计（排除阶段 2 缺失周插值结果，即不允许 `prev.estimated && !prev.derivedFromWeekly`），且本周存在直接周记录 `direct` 或阶段 2.5 夹逼插补增量（`weekly.gapFill`）满足 `['=', '≈'].includes(step.op)` 与 `step.value >= 0`。
   - 任一条件不满足（如遇 `>=`、`<` 或超过 3 周缺口/尾部缺失）：停止递推并归零 `linearErr`、`sqErr`。
   - 满足时生成参考累计：
     `row.cumulative = { value: prev.value + step.value, op: '≈', estimated: true, derivedFromWeekly: true }`。
3. **可选误差带累积**：
   - 仅当 `step.op === '≈'`（含原始 `≈` 周增量及阶段 2.5 夹逼插补周）时累积单周误差 `stepErr = errorRate * step.value`（`step.op === '='` 不增加误差）：
     - `linear`（线性累加）：`linearErr += stepErr`，`err = linearErr`；
     - `sqrt`（随机独立）：`sqErr += stepErr²`，`err = √sqErr`；
     - `off`（关闭，默认）：`err = 0`。
   - 若 `err > 0`，附加 `next.error = err`。

---

## 3. 典型混合场景对照表

以抽象序列 `W+0` 至 `W+4` 为例，假设「缺失周」处于 **线性插值** 或 **历史趋势约束** 模式：

| 场景 | 输入序列 | 累计销量视图 | 周销量增量视图 |
| --- | --- | --- | --- |
| 连续约数累计 | `W+0: 累=1000`, `W+1: 累≈1030`, `W+2: 累≈1065` | `1000`（实心）→ `≈1030`（空心虚线）→ `≈1065`（空心虚线） | `W+1: ≈30`, `W+2: ≈35`（空心点 + 虚线） |
| 累计转周增量 | `W+0: 累=1000`, `W+1: 周≈10`, `W+2: 周=20` | `1000`（实心）→ `≈1010`（空心虚线）→ `≈1030`（空心虚线） | `W+1: ≈10`（空心）→ `W+2: 20`（实心，虚线连接） |
| 累计与周增量交替 | `W+0: 累=1000`, `W+1: 周≈10`, `W+2: 周≈20`, `W+3: 累≈1040`, `W+4: 周≈10` | `1000` → `≈1010` → `≈1030` → `≈1040`（原始锚点重置）→ `≈1050` | `W+1: ≈10` → `W+2: ≈20` → `W+3: ≈10`（断点反算）→ `W+4: ≈10` |
| 递推后遇下限/上限 | `W+0: 累=1000`, `W+1: 周≈10`, `W+2: 周>=15` | `1000` → `≈1010`，`W+2` 起停止递推 | `W+1: ≈10` → `W+2: ↑15`（虚线连接） |

> 在 **仅原始观测（`raw`）** 模式下，上述场景均不执行插值、递推与断点反算：累计视图仅显示原始 `cumulative`，周增量视图仅显示双 `=` 累计差分与原始 `direct`。

---

## 4. 视觉编码、纵轴与多出口一致性

所有展示出口（网页 SVG `plot`、桌面 PNG `renderChartBlob`、手机 PNG `mobileExportSeries` / `exportMobileChart`、多机对比表 `#matrix`、悬停读数 `#hoverReadout`）共享同一套 `current.sets` 点序列：

1. **可见性**：`point != null && (!log || point.value > 0)`。
2. **点标记**：
   - `op === '=' && !estimated`：实心圆点（●）；
   - `op === '≈'` 或估算点：空心圆环（○）；
   - `op === '>='`：向上箭头（↑）；
   - `op === '<'`：向下箭头（↓）。
3. **连线规则**：
   - 仅连接**相邻周次**的可见点，不跨越缺失周连线；
   - 相邻两点均为 `op === '=' && !estimated` 时用**实线**；
   - 任一端为特殊值（`≈` / `>=` / `<`）或估算点（`estimated: true`）时用**虚线**。
4. **误差带渲染**（`errorBandActive()` 仅在 `metric === 'cumulative' && gap !== 'raw' && errorBand !== 'off'` 时生效）：
   - 由 `errorBandSpans(points, visible)` 找出连续 `error > 0` 区间，并自动吸附前后紧邻的可见锚点（左锚点形成张开起点，右锚点形成收口终点）；
   - 使用与曲线同色、`0.14` 透明度的无描边多边形绘制在折线下方，不参与数值标签避让；
   - 开启误差带时，上下界纳入纵轴范围计算（线性轴下界不低于 `0`，对数轴钳制在 `axis.low`）；关闭时完全不影响原有纵轴刻度；
   - 悬停读数附带 `（下界~上界）`，桌面 PNG 副标题与手机 PNG 附注同步追加当前误差带口径说明。
5. **纵轴刻度**：
   - 线性纵轴：`SalesChartLayout.integerAxis`（含 0 基准动态整数步长）；
   - 对数纵轴：`SalesChartLayout.logAxis`（1 / 2 / 5 倍刻度）。

---

## 5. 与衍生统计及数据存储的边界

- **里程碑列表（`milestoneLists`）**：直接读取原始 `records`，不受图表「缺失周」模式切换影响；除原始 `cumulative`（`=` / `>=`）外，当某机型已建立原始 `cumulative`（`=` / `>=` / `≈`）基准且后续周次仅有非负 `weekly`（`=` / `>=` / `≈`）时，在筛选内部按时间顺序累加递推（遇新原始 `=` / `≈` 累计重置基准、遇 `>=` 取较大值，历史峰值同步计入递推值以防跨周重复提醒）。仅相邻两周均为原始精确 `cumulative =` 跨过门槛时归入「本周里程碑」，其余（含所有由周增量递推达标的情形）归入「跨期里程碑」。
- **每品牌最高（`brandTops`）**：仅检索 `seriesRows` 中 `weekly.op === '='` 的记录，估算周增量（`≈`）不参与排行。
- **数据写入边界**：草稿（`persistDraft`）与长表导出（`longCSV`）只读写原始 `records`，绝不将视图层估算值写回数据源。
