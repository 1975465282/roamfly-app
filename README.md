# 绕飞 RoamFly · Apple 风格 × Liquid Glass × FlyAI 实时比价

把中转变成旅程的旅行比价原型：**Apple 官网式亮/暗画布**、**Liquid Glass 按钮**、**Leaflet 真实地图**，以及 **飞猪 FlyAI Skill 实时机票 / 景点 / 住宿** + **12306 高铁** + **Open-Meteo 天气**。

> 本版从「单文件 Apple 风格稿」升级为 React + Vite 应用，因为 Liquid Glass 按钮是 shadcn/React 组件（含 WebGL2 玻璃引擎）。旧单文件稿已完整备份在 `roamfly-apple/`。

## 在线访问（GitHub）

- 作者：Paul（GitHub [@1975465282](https://github.com/1975465282)）
- **GitHub 仓库**：https://github.com/1975465282/roamfly-app
- **GitHub Pages 静态演示**：https://1975465282.github.io/roamfly-app/ （可直接发给朋友）

> GitHub Pages 只能托管静态文件，无法运行 `server.js`（FlyAI CLI / 12306 / 天气代理），所以 Pages 版构建时设置了 `VITE_STATIC_DEMO=1`，自动进入**静态演示模式**：机票为示例模型，景点使用 6 个精选城市的构建时 FlyAI 快照，天气为季节参考；界面、亮暗主题、Liquid Glass 按钮、地图和随便飞入口仍可查看，但实时机票/景点/住宿/高铁/天气/随便飞需要本地运行 `node server.js` 或把后端部署到服务器。页面顶部会有明确提示。
> 构建 Pages 分支：`cd app; $env:VITE_STATIC_DEMO='1'; npx vite build --base=/roamfly-app/ --outDir=dist-pages`，再把 `dist-pages/` 推到 `gh-pages` 分支。

## 快速开始

环境：Node.js ≥ 20（FlyAI CLI 要求 ≥ 18），Windows / macOS 均可。

```powershell
cd F:\乱
node server.js
# 打开 http://localhost:8080
```

`app/dist` 已预构建，直接运行即可。重新构建：

```powershell
cd F:\乱\app
npm install
npm run build
cd ..
node server.js
```

开发模式（Vite HMR，`/api` 自动代理到 8080）：

```powershell
# 终端 1
cd F:\乱
node server.js
# 终端 2
cd F:\乱\app
npm run dev
# 打开 http://localhost:5173
```

### FlyAI API key

- `server.js` 在**服务端运行时**读取 key：优先 `FLYAI_API_KEY` 环境变量；否则读 `FLYAI_KEY_FILE` 指定的文件；默认是你提供的 `C:\Users\CF\Desktop\1.txt`。
- key **不会**写入前端、`app/dist` 或任何页面代码；浏览器只请求同源 `/api/flyai/*`。
- 移动 key 文件后，启动前设置 `FLYAI_KEY_FILE`（或 `FLYAI_API_KEY`）即可，例如：
  ```powershell
  $env:FLYAI_KEY_FILE = 'D:\keys\flyai.txt'; node server.js
  ```
- FlyAI CLI 已作为依赖装在 `app/node_modules/@fly-ai/flyai-cli`；`server.js` 直接 spawn 它的 bundle，不需要全局安装。

## 页面与功能

### 1. 首屏 Hero（亮色）
- Apple 式居中大标题「把中转，变成旅程。」+ 一行 tagline。
- **Liquid Glass 按钮**「开始比价」（tinted blue）+「了解五种玩法」链接。
- 产品渲染 SVG 置于浅灰 stage，带 `rgba(0,0,0,.22) 3px 5px 30px` 产品阴影；整块亮/暗画布交替。

### 2. 比价 Planner（暗色 tile）
- 出发地 / 目的地 / 往返或单程 / 日期；搜索按钮为 Liquid Glass 按钮。
- **机场覆盖**：出发地与目的地改为可搜索的机场选择器，共 **396 个城市 / 机场代码**——中国大陆 199 个、中国港澳台 4 个、国际 193 个（日本 14、韩国 6、东南亚 23、南亚 10、中东 9、中亚 2、欧洲 53、北美 29、南美 6、大洋洲 21、非洲 20）。支持按中文城市名、IATA 代码、英文名、国家或区域搜索（如「武汉」「WUH」「日本」），按 13 个区域分组，常用枢纽置顶。
- **实时机票**：调用 FlyAI `search-flight`（不限定 `journey-type`，一次拿到直飞 + 中转行程），按航段取当前最低票面价；方案总价再另加**机建燃油估算**（国内每段 ¥50 + 燃油 ¥80/¥150，国际按航距估算）和地面接驳估算，卡片上逐项列明「票面 / 机建燃油 / 地面 / 合计」。
  - Direct：A→B（往返含 B→A），要求两段都有直飞
  - Connecting：优先选真实中转行程（A→B 经第三地），展示两段航班号、起降时间与中转机场；往返可分别经不同机场
  - Stopover：A→C（出发日）→ B（出发 +2 天）→ A（返程日）
  - Boomerang：A→B → G，G→A 地面接驳
  - Open-jaw：A→B，B→D 地面接驳，D→A
  - Nearby dep：从 A 的邻近机场 P 进出（如珠海→广州城际），加地面接驳
  - Nearby arr：飞到 B 的邻近机场 Q（如南京←上海/杭州高铁），加地面接驳
  - 每个航段自动选择当前最低的可售行程（直飞或中转）；**只有所有航段都找不到报价时才省略该候选玩法**，不会再因为「直飞缺失」就只剩一个方案。
- 每个方案卡片展示：航司/航班号、起降时间与机场、单段实时价、飞猪「预订 ↗」链接、合计与数据来源徽标。
- 点击方案卡片切换**航线地图**（暗色 OSM 底图 + 航班弧线 + 地面虚线）。
- 直飞实时报价列表（Top 5，按价格）；**12306 实时高铁**（5 趟，二等座/一等座）；数据来源标注清楚。
- 实时查询失败或离线时自动降级为**示例模型**（页面会明确提示），不会白屏。

#### 无目的地 / 随便飞
- 表单顶部新增模式切换：**指定目的地** / **随便飞**。选「随便飞」后不用选目的地，只需选出发地、出发日期与偏好。
- 偏好：**价格优先、随机目的地、雪景优先、度假优先、美食优先、海岛海滨、文化古迹、亲子乐园、购物优先、温泉优先、山水自然**（11 种）。
- **价格优先**：直接调用 FlyAI 的「无目的地」查询（`search-flight --origin 上海 --dep-date 日期`，不传目的地），返回当天最便宜的一批目的地（实测上海 12-25：温州 ¥189、石家庄 ¥200、衡阳 ¥200、十堰 ¥200、遵义 ¥200、恩施 ¥210、安阳 ¥248、太原 ¥248、南京 ¥250、杭州 ¥250 票面价）。
- **随机目的地**：从上述当天有票、价格友好的目的地池里随机抽一个，提供「换一个目的地」重抽。
- **主题偏好**：按人工整理的候选城市清单（如雪景：哈尔滨/长春/沈阳/乌鲁木齐/阿勒泰/长白山/札幌/漠河；度假：三亚/海口/厦门/丽江/大理/巴厘岛/普吉/冲绳等）逐一查 FlyAI 实时机票，有直飞优先选直飞，否则选最低中转；按「票面 + 机建燃油估算」排序展示 Top 6–8。
- 结果卡片展示：目的地、区域/国家、单程含税费估算、航司/航班号、起降时间与机场、时长、直飞/中转标记、票面价 + 机建燃油、飞猪预订链接。点卡片「看看这个目的地」会自动切回指定目的地模式，设为往返（默认停留 4 天）并进入完整多玩法比价，同时同步下方目的地版块。

### 3. 目的地（亮色 tile，暗色主题自动跟随变暗）
- 6 个城市 chips：北京 / 上海 / 成都 / 西安 / 杭州 / 东京。
- **与 Planner 同步**：在比价区选择/搜索目的地后，目的地版块会自动切到同一个城市；非精选城市（如南京、珠海）自动插入为当前 chip，使用 FlyAI 实时景点、天气与住宿，编辑内容用通用模板兜底。
- **FlyAI 实时景点**：`search-poi` 返回真实经纬度；Leaflet + OpenStreetMap.de 地图渲染；点击地图圆点或下方景点胶囊加入/移除，选中点自动按顺序编号并用蓝色虚线连成路线。
- 右侧按选中景点自动生成 1–N 日行程（含时间、建议时长、简介、出片提示）。
- 出片指南 / 特产 & 特色小吃为编辑精选内容；**Open-Meteo 实时天气**（当前 + 5 日预报，离线降级为季节气候参考）。
- **FlyAI 住宿参考**：五星/豪华型按价格排序 Top 4（名称、星级/评分、参考价、飞猪链接）。

### 4. 玩法与数据
- 五种玩法卡片（内联 SVG 路线图）：Direct / Connecting / Stopover / Boomerang / Open-jaw；附高风险玩法（甩尾/弃程）风险提示。
- 数据页明确列出：FlyAI（机票/景点/住宿）、12306（高铁）、Open-Meteo（天气）、Leaflet + OpenStreetMap（地图）及各自边界。
- 顶部导航与页脚均有**打印 / 导出 PDF** 按钮；`@media print` 隐藏导航、表单与按钮，保留亮/暗色块，A4 竖版 12mm 边距，卡片避免跨页。

### 5. 主题
- 首次访问跟随系统 `prefers-color-scheme`；右上「外观」按钮可手动切换并写入 `localStorage['roamfly-app-theme']`；未手动选择时系统切换会跟随。
- 所有 Apple token 保留：canvas `#ffffff`、surface `#fafafc`、hairline `#dfdfe0`、ink `#1d1d1f`、muted `#7e7e7e`、accent `#0066cc`；暗色画布 `#000000`、文字 `#ffffff`；accent 暗色态 `#2997ff`、`#0071e3`。
- 展示字体 600 / -0.28px / 1.07；正文 17px / 1.47 / -0.374px；卡片圆角 11px、按钮胶囊 9999px；8px 基准间距；按钮 active `scale(.95)`。

## Liquid Glass 按钮组件

按你给的命令安装到 `app/`：

```powershell
cd F:\乱\app
npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/button.json
```

实际落盘 4 个文件（原样保留）：

```
app/src/components/liquid-glass/dom-snapshot.ts
app/src/components/liquid-glass/engine.ts
app/src/components/liquid-glass/glass-button.tsx
app/src/components/liquid-glass/glass-layer.tsx
```

依赖：`@ui-sdk/core@0.1.0-beta.13`、`@ui-sdk/react@0.1.0-beta.13`（CLI 自动写入 `package.json`）。另加 `app/src/components/liquid-glass/index.ts` 作为 barrel export。

使用位置：Hero「开始比价」、Planner 头部 CTA、表单「搜索实时航线」、目的地「用这个目的地查机票」、玩法「打开比价工具」、数据「打印 / 导出 PDF」。`material="tinted"` + 蓝色背景，保留玻璃高光、按压形变与标签切换模糊效果；WebGL2 不可用时自动退回 CSS 毛玻璃样式。组件源码未改动，仅通过 props / className 定制。

## 后端接口（`server.js`）

| 路径 | 说明 | 缓存 |
| --- | --- | --- |
| `GET /api/flyai/flights?origin=上海&destination=北京&date=2026-12-25` | FlyAI `search-flight`，返回规范化直飞票面报价（航司、航班号、机场、时间、预订链接） | 3 分钟 |
| `GET /api/flyai/anywhere?origin=上海&date=2026-12-25` | FlyAI `search-flight` 不传目的地，返回当天最便宜的一批目的地（随便飞 / 价格优先 / 随机池） | 3 分钟 |
| `GET /api/flyai/pois?city=北京` | FlyAI `search-poi`，返回真实经纬度景点 Top 10 | 30 分钟 |
| `GET /api/flyai/hotels?city=北京&checkIn=2026-12-25&checkOut=2026-12-28` | FlyAI `search-hotel --hotel-stars 5 --sort price_asc`，返回五星/豪华型参考 | 10 分钟 |
| `GET /api/trains?from=SHA&to=PEK&date=2026-12-25` | 12306 实时高铁查询 | 内存缓存 |
| `GET /api/weather?city=PEK` | Open-Meteo 当前天气 + 5 日预报 | 30 分钟 |

- FlyAI CLI 调用经服务端**并发队列（最多同时 2 个）**，避免 6 个航段并行时触发上游失败；单次超时 30s。
- 飞猪接口偶发返回空列表（常见于并发查询/上游抖动）。服务端对空结果**重试一次且不缓存空结果**，前端也会重试一次；若某航段确实没有直飞报价，该玩法自动省略并在页面说明原因——这些玩法要求全部航段都有直飞实时报价，避免用示例价混入实时总价。全部失败才整体降级为示例模型。
- 前端静态资源由 `app/dist` 提供，SPA 路由回退到 `app/dist/index.html`。

## 数据边界

- **机票**：FlyAI 返回的票面价（直飞与中转行程一起按价格排序），每个航段取当前最低价；机建燃油为按本项目规则估算（国内机场建设费 ¥50 + 燃油附加费 ¥80/¥150，国际机场费 ¥90 + 燃油按航距 ¥150–¥700），FlyAI 返回字段中没有逐项税费，实际金额以航司/飞猪下单页为准。价格与库存实时变化。多玩法由多个单程实时价组合；附近机场方案的地面接驳优先使用项目内置 `groundLinks`（如珠海↔广州城际 ¥70/60min、南京↔上海高铁 ¥135/70min），没有记录时按距离估算，均非实时火车/大巴报价。
- **景点**：FlyAI 景点 Top 10，开放时间、门票与预约以官方为准；出片提示/游览时长为编辑规则估算。
- **住宿**：五星/豪华型按价格排序参考，房型与库存以飞猪页面为准。
- **高铁**：12306 仅支持中国内地城市、约 15 天预售期；查询失败或离线显示示例车次。
- **天气**：Open-Meteo；离线或接口失败显示季节气候参考。
- **地图**：Leaflet 1.9.4 + OpenStreetMap.de 瓦片（需联网加载底图；暗色使用 CSS 滤镜）；航线为示意弧线，不是真实航路。
- **随便飞**：价格优先 / 随机池来自 FlyAI 无目的地查询，只覆盖其当天返回的 Top 10 最便宜目的地，不是全量 396 城；主题偏好基于人工候选清单 + 实时单程票面价（有直飞优先直飞），不是算法个性化推荐。卡片价格为单程含机建燃油估算，点「看看这个目的地」后才进入往返总价。
- **地图底图版权**：© OpenStreetMap contributors · Tiles: openstreetmap.de。

## 目录结构

```
F:\乱\
├─ app\                       React + Vite + Tailwind v4 应用
│  ├─ src\App.tsx             页面骨架、主题、静态板块
│  ├─ src\components\
│  │  ├─ Hero.tsx / Planner.tsx / Destinations.tsx
│  │  ├─ AirportPicker.tsx     可搜索机场选择器（396 个城市 / 机场代码）
│  │  ├─ RouteMap.tsx / PoiMap.tsx     Leaflet 地图
│  │  ├─ heroRender.ts / playArt.ts    内联 SVG
│  │  └─ liquid-glass\         shadcn 安装的 Liquid Glass 组件（4 文件 + index.ts）
│  ├─ src\lib\airports.ts      完整机场数据（396 条，含坐标、枢纽标记、地面接驳）
│  ├─ src\lib\cities.ts        城市索引、距离/地面估算、动态枢纽与示例回退模型
│  ├─ src\lib\flyai.ts         FlyAI 调用与多玩法真实机票编排
│  ├─ src\lib\discover.ts      随便飞：偏好主题、候选城市与实时推荐排序
│  ├─ src\lib\destinations.ts  目的地编辑内容与规则
│  ├─ src\app.css               Apple 风格 + 地图/组件补充样式
│  └─ dist\                    预构建产物（server.js 直接托管）
├─ server.js                  静态托管 + FlyAI / 12306 / 天气代理
├─ data.js / cities-extra.js  12306 查询所需城市与车站映射
├─ roamfly-apple\             上一版单文件 Apple 风格稿（index.html + 预览 + PDF）
├─ roamfly-spacex\            更早的 SpaceX 风格单文件稿
├─ roamfly-classic\           最早的多文件版本
├─ preview*.png               当前版预览截图
└─ README.md
```

## 验证记录（2026-12-18）

- `npm run build` 成功：Vite 8.4.4，产物 `app/dist`；仅有 chunk >500KB 的体积提示（Liquid Glass 引擎 + Leaflet）。
- FlyAI 实时查询：上海→北京 2026-12-25 返回 10 条，最低 `CA8322` 06:40 浦东 → 08:55 大兴 ¥362；北京→上海 2026-12-30 最低 `MU5138` ¥371。
- 默认搜索 SHA⇄PEK 实时方案（价格随查询时间波动）：在加入中转/附近机场后返回 7 个方案，近期一次结果为 Nearby dep ¥1,106、Boomerang ¥1,124、Direct ¥1,132、Connecting ¥1,193、Open-jaw ¥1,205、Stopover ¥1,491、Nearby arr ¥1,552（均已含机建燃油与地面估算）；实时报价 5 条、12306 5 趟、航线/景点两张地图均渲染。
- 景点：北京 Top 10（故宫博物院、环球度假区等，含真实经纬度）；切换成都返回 10 个真实景点；点击景点 4→5 个，行程自动更新。
- 住宿：北京五星/豪华型返回 10 条（隐沫酒店前门大栅栏店等）；成都返回 10 条。
- 目的地 CTA：点击「用这个目的地查机票」后 Planner 变为 SHA⇄CTU、日期 12-25 → 12-28，返回实时 Direct ¥732 / Boomerang ¥782；缺失的重庆→成都、重庆→上海航段自动省略并提示。
- 单程：SHA→CTU 返回 Direct ¥432（当日其他玩法缺少航段时自动省略）；同城校验提示正常。
- 机场覆盖：选择器共 396 个选项、13 个分组；搜索「武汉」「WUH」均定位到武汉 WUH；搜索「URC」定位乌鲁木齐 URC。
- 新城市实时查询：武汉⇄乌鲁木齐（2026-12-25 → 12-30）返回 Direct ¥1,195、Stopover ¥1,317、Boomerang ¥1,390；直飞报价含 UQ2572 19:25 天河 → 00:05 乌鲁木齐天山 ¥478 等；吐鲁番→武汉 缺少报价时该玩法自动省略并提示。
- 缺航段复现：用户反馈的「南京→深圳 2027-01-04」单独查询返回 10 条（金鹏 Y87940 22:20 禄口 → 宝安 ¥320 等）；此前是并发查询时上游瞬时返回空列表被缓存。现在空结果会重试且不缓存，南京⇄深圳（12-28 → 01-04）已正常返回 Direct ¥1,049、Open-jaw ¥1,023；仍缺报价的广州→深圳、深圳→合肥 对应玩法省略并给出原因。
- 搜索按钮：加载中禁用时不再套用 40% 透明度（在深色 tile 上会显得发黑），保持 `#0066cc` 蓝底白字，仅鼠标样式变为 progress；实测 `disabled` 状态下 `opacity: 1`、`background-color: rgb(0, 102, 204)`、`color: rgb(255, 255, 255)`。
- 逻辑升级：FlyAI 单次请求不限定 `journey-type` 会同时返回直飞与中转（如珠海→南京 2027-01-01：MU5388+MU2882 经浦东 ¥400、直飞 MU2952 ¥501）。Planner 现会同时生成 Connecting、Nearby dep、Nearby arr，并在 Stopover/Boomerang/Open-jaw 的航段里自动选用更便宜的中转行程。
- 复测用户截图路线：珠海 ZUH ⇄ 南京 NKG（2027-01-01 → 01-04）返回 6 个实时方案：Boomerang ¥1,119、Nearby dep（广州进出）¥1,132、Open-jaw（南京进上海出）¥1,225、Connecting（经浦东/江北）¥1,300、Direct ¥1,401、Stopover ¥1,918；不再只剩 Direct。
- 目的地同步：Planner 选中南京后，目的地版块自动切到「南京 / NANJING」，chip 插入南京并激活，FlyAI 返回牛首山、总统府、玄武湖、红山森林动物园、明孝陵等真实景点，天气 LIVE；切回精选城市仍使用原有编辑内容。
- 同步边界：手动点目的地 chip 浏览成都后再点 Planner 搜索（目的地仍为南京），目的地版块会重新同步回南京；上海⇄南京（12-25 → 12-30）返回 7 个方案：Direct ¥760、Open-jaw ¥910、Boomerang ¥1,009、Connecting ¥1,026、Nearby arr ¥1,159、Nearby dep ¥1,281、Stopover ¥1,290。
- 随便飞：上海出发 2026-12-25，价格优先返回 10 个目的地（含税费估算：温州 ¥319、南京 ¥380、杭州 ¥380、义乌 ¥380、石家庄 ¥400、衡阳 ¥400、十堰 ¥400、遵义 ¥400 等）；雪景优先返回 7 个（沈阳 ¥600、哈尔滨 ¥650、长春 ¥650、乌鲁木齐 ¥696、长白山 ¥967、阿勒泰 ¥1,015 等）；随机目的地抽到衡阳 ¥400，点「换一个」变为遵义 ¥400。
- 随便飞跳转：点价格优先第一张「温州 WNZ」后自动切回指定目的地模式，上海⇄温州（12-25 → 12-29）返回 6 个实时方案（Direct ¥638、Open-jaw ¥829、Boomerang ¥959、Connecting ¥1,140、Nearby arr ¥1,150、Nearby dep ¥1,373），目的地版块同步为温州并返回雁荡山、温州乐园、江心屿、百丈漈等真实景点。
- 主题：亮/暗切换、`localStorage` 持久化、首次跟随系统均正常；暗色下两套地图与所有 tile 正常。
- 移动端 390px：`scrollWidth === innerWidth`，Planner/目的地网格单列，无横向溢出。
- 打印：沿用 Apple 版的 `@media print` 规则（隐藏导航/按钮/表单，保留色块、A4 12mm、卡片不跨页）；`roamfly-apple/preview-apple.pdf` 为上一版实测导出样本。
- 首屏冷缓存（6 航段并行）加入服务端并发队列后成功返回全部实时方案；无控制台错误。

## 历史备份

- `roamfly-apple/`：Apple 官网风格**单文件**版（内联 CSS/JS/SVG、系统亮暗主题 + 手动切换、打印）；`index.html` 可直接双击离线打开（机票为示例模型，高铁/天气降级为离线参考）。
- `roamfly-spacex/`：SpaceX 风格单文件版。
- `roamfly-classic/`：早期多文件版（需配合根目录 server 使用，当前 server 已改为托管新应用，不再默认提供其路由）。

> 说明：`.env` 文件写入被安全策略拦截，因此 key 没有复制到项目里；`server.js` 直接读取你给的 `C:\Users\CF\Desktop\1.txt`（或 `FLYAI_KEY_FILE` / `FLYAI_API_KEY`）。请勿把 key 提交到版本库或分享给他人。
