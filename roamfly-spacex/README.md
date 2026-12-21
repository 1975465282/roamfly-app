# ROAMFLY — SpaceX-inspired single-file design study

把「绕飞 RoamFly」旅行比价网站，改成 **SpaceX 品牌官网式**的深色单文件页面：纯黑画布、白色大号全大写展示字、满幅程序化太空视觉、极少量文字与遥测式数据。主文件只有一个 `index.html`，CSS / JS / SVG / 数据全部内联，不引用外部字体、CDN 或图片外链。

## 直接打开

- **离线看设计稿**：双击 [`index.html`](index.html) 即可（`file://` 下全部功能可用，高铁与天气显示离线示例/季节参考）。
- **看实时数据**：在 `F:\乱` 运行 `node server.js`，打开 <http://localhost:8080>。
  - 12306 高铁实时价（`/api/trains`）与 Open-Meteo 实时天气（`/api/weather`）需要本地服务。
- **旧版多文件网站**（青柠色 + 地图弹窗 + 12306 面板）保留在 [`roamfly-classic/index.html`](roamfly-classic/index.html)，本地服务下访问 <http://localhost:8080/roamfly-classic/>。

## 设计规范落实

- **色彩**：只用给定 token —— `#000000` 画布、`#111111` 表面、`#242424` 描边、`#ffffff` 正文、`#6b6b6b` 次级文字、`#101114` 强调色上的文字，以及辅助 token `#f0f0fa` / `#0a0a0a` / `#3a3a3f` / `#e0e0e8` / `#5a5a5f`。没有品牌彩色，所有图表、地图、按钮均为黑白灰。
- **字体**：展示字体栈 `D-DIN-Bold → DIN Alternate → Bahnschrift → Arial Narrow → Helvetica Neue`，700 字重、字距 1.6px、行高 0.96、全大写；正文 16px 系统无衬线。因为要求不引用外部字体，D-DIN 不可用时自动回退到系统 DIN 风格字体（Windows 上是 Bahnschrift）。
- **圆角与间距**：卡片 16px、按钮 / 胶囊 32px；间距使用 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 等 8px 倍数。
- **满幅视觉**：首屏 100svh 的纯黑星空 + 星球地平线 + 白色虚线航迹；宣言区（Manifesto）同样为满幅太空场景；全部为内联 SVG 程序化绘制，无外链图片。没有渐变蒙层、没有投影。
- **深色默认 + 亮色切换**：右上角太阳/月亮按钮切换 `data-theme`，写入 `localStorage`；亮色主题按 token 反转（白底、黑字、`#f0f0fa` 表面、`#e0e0e8` 描边）。首屏与宣言区保留黑色影像带。也可用 `?theme=light` / `?theme=dark` 直接预览。
- **单一 CTA**：首屏只保留一个 ghost 按钮 `PLAN YOUR ROUTE →`；其余为滚动内容。
- **打印 / 导出 PDF**：右上角与页脚均有 `PRINT / PDF` 按钮，调用 `window.print()`；`@media print` 中隐藏吸顶导航、按钮与交互控件，保留黑色品牌头图，内容切换为白底黑字、卡片 `break-inside: avoid`，并设置 `@page { size: A4 portrait; margin: 12mm }` 与 `print-color-adjust: exact`。

## 页面结构

1. **Hero** — `TURN EVERY LAYOVER INTO A JOURNEY.` / 把中转，变成旅程。 + 星图、地平线、航迹与遥测数字（05 PLAYS / 20 CITIES / 03 PICKS）。
2. **Manifesto** — `STOP FLYING DIRECT.` 别只买直飞；一个 ghost 链接到玩法说明。
3. **Mission Planner（可交互）**
   - 出发地 / 目的地（20 个城市，含天津、济南、南京等接驳城市）、往返/单程、日期、交换按钮。
   - 结果：推荐方案 + 方案卡片（直飞、多玩一程、回旋镖、开口程；单程为直飞 + 中转），展示票面、机建、燃油、地面、合计。
   - **内联 SVG 柱状图**：各玩法总价对比，数据标签 12px 贴在柱顶，轴/网格用 hairline，只有黑白灰；标注「示例数据 · 含机建燃油」。
   - **LIVE RAIL / 12306**：通过本地服务访问时实时查询并显示前 5 趟高铁（车次、时刻、历时、二等座票价）；离线时显示标注清楚的离线示例。
   - 示例定价：机票 `120 + 公里 × 0.35`（国际 ×1.35，按航线哈希 0.86–1.11 浮动，取整到 10）；国内机建 ¥50/段 + 燃油 ≤800km ¥80、>800km ¥150；国际/港澳台机建 ¥90/段 + 燃油按距离 ¥150–¥700 估算。每个实际航段各计一次；地面接驳另计。
4. **Destination File（可交互）**
   - 6 个目的地：北京、上海、成都、西安、杭州、东京（每个 6 个景点）。
   - 左侧：内联 SVG 示意图（相对位置，非导航）+ 编号路线；点击圆点或下方标签可加入/移除景点（至少 1 个、最多 8 个）。
   - 右侧：建议天数 / 最佳季节 / 已选统计、实时天气（Open-Meteo，本地服务下）或季节气候参考、自动排成的 Day 1…Day N 行程（含时刻、时长、门票、提示与出片提示）、**出片指南**、**特产 & 特色小吃**。
   - `SEARCH THIS DESTINATION` 可把该目的地送回 Planner 并重新搜索。
5. **Playbook** — 五种玩法结构说明（Direct / Connecting / Stopover / Boomerang / Open-jaw）；甩尾/弃程默认隐藏、不推荐。
6. **Data & Limits** — 明示机票为示例模型、机建燃油规则、高铁与天气的真实/离线边界。
7. **Footer** — 品牌、打印按钮、返回顶部。

## 已验证

- `node --check` 检查内联脚本语法通过；在 Chrome 中打开 `http://localhost:8080/` 与 `file:///F:/乱/index.html` 均无 JS 报错。
- 交互实测：SHA⇄PEK 默认搜索生成 4 个方案 + 4 根柱；SHA⇄TYO 国际线 4 个方案且隐藏高铁面板；单程生成 2 个方案 + 2 根柱；同城提交显示错误且不刷新结果。
- 12306 实时数据：2026-12-25 上海→北京返回 G532 06:31–12:18 二等座 ¥576 等 5 趟；SHA⇄CTU 亦返回 5 趟。离线时显示 3 趟离线示例并带说明。
- 天气：北京 -3°C 阴、5 日预报；成都 6°C 阴、5 日预报（Open-Meteo 经本地 `/api/weather`）。
- 目的地：切换成都、点选第 5 个景点后地图选中数由 4→5；`SEARCH THIS DESTINATION` 把 Planner 切到 SHA⇄CTU 并带出高铁面板。
- 主题切换：dark ⇄ light，写入 `localStorage`；亮色下文字、图表、地图与卡片均清晰。
- 390px 视口：`document.documentElement.scrollWidth === window.innerWidth`，无横向滚动；移动端首屏、Planner、目的地布局正常。
- 打印样式：以 `Emulation.setEmulatedMedia({media:'print'})` 检查，导航/按钮/表单隐藏，黑色品牌头图保留，卡片不跨页，图表与地图保留。
- 旧版 `roamfly-classic/index.html` 实测 4 个旅行节奏卡、9 条方案、24 趟实时高铁、8 张攻略卡正常。

## 文件

| 文件 | 说明 |
|---|---|
| `index.html` | **主交付**：单文件 SpaceX 风格页面（内联 CSS/JS/SVG/数据） |
| `preview.png` | 首屏深色预览 |
| `preview-planner.png` | Planner 与柱状图 / 实时高铁预览 |
| `preview-destinations.png` | 目的地行程（地图 + 天气 + 行程 + 出片/小吃）预览 |
| `preview-light.png` | 亮色主题 Planner 预览 |
| `server.js` | 可选本地服务：静态托管 + `/api/trains`（12306）+ `/api/weather`（Open-Meteo） |
| `data.js` / `cities-extra.js` | `server.js` 的城市坐标与车站电报码数据（新页面不直接引用） |
| `roamfly-classic/` | 旧版多文件网站完整备份（可单独运行） |
| `README.md` | 本文件 |

## 数据边界

- 机票、方案价格、部分高铁行与行程为**示例数据**，用于设计演示与原型验证，不是实时报价、不构成购票建议。
- 高铁实时价仅在 `node server.js` 启动后查询 12306；仅支持中国内地城市与约 15 天预售期；该接口不是正式开放 API，请勿高频请求或商用。
- 天气实时数据仅在本地服务下从 Open-Meteo 获取；离线时为季节气候参考，出发前请查官方预报。
- 景点开放时间、预约、门票与交通以官方为准；地图是相对位置示意图，不是精确导航。
- 飞猪 FlyAI Skill 尚未并入本单文件稿（需要后端与 API key）；如果后续要接，建议在 `server.js` 里新增 `/api/flights`、`/api/hotels`、`/api/poi` 代理，前端保持不暴露 key。本次对话里收到的 key 已被系统脱敏为 `<KEY_1>`，没有明文可用。
