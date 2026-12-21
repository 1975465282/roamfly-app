/* 绕飞 RoamFly · 页面交互 */
(function () {
  'use strict';

  const DATA = window.RoamFlyData;
  const ENG = window.RoamFlyEngine;
  const city = function (id) { return DATA.cityMap[id]; };
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return '¥' + Math.round(n).toLocaleString('zh-CN'); }
  function dur(min) { return ENG.fmtDur(min); }
  function md(s) { return ENG.fmtDateMD(s); }
  function dateLong(s) {
    const d = new Date(s + 'T12:00:00');
    const wd = '日一二三四五六'[d.getDay()];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + wd;
  }
  function time(min) { return ENG.fmtTime(min); }

  const ICON = {
    plane: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 2.5 2.8 10.2l6.6 2.4 2.4 6.6 2.9-6.3 6.8-10.4Z"/><path d="m9.4 12.6 4.8-4.8"/></svg>',
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a.6.6 0 0 0-.8-.7 9.6 9.6 0 1 0 12.2 12.2.6.6 0 0 0-.7-.8Z"/></svg>',
    train: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="14" rx="3"/><path d="M5 10h14M8.5 21l2-3.5M15.5 21l-2-3.5M9 14h.01M15 14h.01"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>',
    ban: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17.5h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>',
    city: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V9l5-3v15M9 21V4l6 3v14M15 21V10l5 2v9M2 21h20"/><path d="M12 8v.01M12 12v.01M12 16v.01"/></svg>',
    food: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 3c-2 2-3 4.5-3 8h3v10M17 3v8"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4C10 4 4 8 4 15c0 2 1 4 2 5 1-8 6-11 12-12-5 2-9 6-10 12 8 0 12-5 12-16Z"/></svg>',
    camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    bed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="10" r="2"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="7" width="14" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 12v4M15 12v4"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14h2"/></svg>',
    route: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h5a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z"/></svg>'
  };

  // ---------- 静态内容：旅行节奏与攻略 ----------
  const STYLES = [
    {
      id: 'citywalk', name: 'Citywalk 城市漫游', days: 2, range: '1–2 天', icon: 'city',
      desc: '老街、独立小店、咖啡馆、文创店、夜市，随便走走，不用早起。',
      bestFor: '第一次去、想放松、不想做攻略', difficulty: '难度最低 · 容错率最高',
      tips: ['住在老城/市中心，步行能到的地方最好', '一天只安排 1–2 个片区，别跨城打卡', '把咖啡馆和夜市当作“景点”，不用赶路']
    },
    {
      id: 'food', name: '美食干饭之旅', days: 3, range: '2–3 天', icon: 'food',
      desc: '小吃街、本地老店、隐藏苍蝇馆子，目标是吃遍当地特色。',
      bestFor: '吃货、愿意为一口吃的排队', difficulty: '难度低 · 适合周末加一天',
      tips: ['本地早餐老店 + 正餐特色菜 + 夜市小吃', '往景区外围、居民区走，别在景区里买小吃', '网红店排队超 40 分钟谨慎考虑']
    },
    {
      id: 'nature', name: '治愈自然轻徒步', days: 4, range: '3–4 天', icon: 'leaf',
      desc: '海边、湖泊、森林、小山，看日出日落、露营吸氧。',
      bestFor: '想逃离城市、需要充电的人', difficulty: '中等 · 看天气和体力',
      tips: ['把日出、日落各留一个完整时段', '穿舒服防滑的鞋，带薄外套', '行程留白，天气不好就换室内备选']
    },
    {
      id: 'deep', name: '深度打卡旅行', days: 5, range: '4–5 天', icon: 'camera',
      desc: '热门地标 + 小众秘境，拍照、游玩、美食平衡。',
      bestFor: '第一次去、想把经典和小众都拿下', difficulty: '中等 · 行程要取舍',
      tips: ['热门地标早上去，或换侧面、远景、仰拍', '一天不超过 3 个点位，预留 1 小时随机发呆', '日落前 1 小时是拍照黄金期']
    }
  ];

  const UNIVERSAL_TEMPLATE = [
    ['Day 1 · 抵达日', '中午/下午抵达，入住休整；下午逛 1–2 个轻松点位；傍晚看日落；晚上夜市 + 本地美食。'],
    ['Day 2 · 主力游玩日', '9:30 左右出发；上午 1 个重点景点；中午本地人常去的餐馆；下午小众点位 + 咖啡馆；黄昏拍照黄金期；晚上清吧或散步。'],
    ['Day 3 · 松弛收尾', '睡到自然醒，吃当地早餐；查漏补缺没吃到的、没逛到的；按车票时间从容返程。']
  ];

  const GUIDE_CARDS = [
    { icon: 'train', title: '交通攻略', points: [
      '跨城：高铁优先；机票提前 20–30 天蹲低价。',
      '市内：城市大、点位散选网约车/共享电动车；成熟市区选地铁 + 步行；古城老街全程步行。',
      '避坑：不坐景区门口拉客三轮车/黑车；节假日傍晚高峰打车难，优先地铁。'
    ] },
    { icon: 'bed', title: '住宿怎么选', points: [
      '首选位置，再看星级。优先顺序：地铁口/市中心老城区 ＞ 古城商圈民宿 ＞ 海边湖边（预算充足再选）。',
      '结伴选民宿、一人行选连锁酒店、情侣选特色民宿（落地窗/浴缸/观景位）。',
      '省钱：周内比周末便宜，节假日前一个月订。',
      '避雷：下单前多看最新差评，重点看隔音、卫生、是否近酒吧。'
    ] },
    { icon: 'food', title: '美食指南', points: [
      '景区内小吃慎买，往景区外围、居民区走。',
      '看点评别只看高分，重点看本地人日常打卡的店。',
      '问老板、摊主：“本地人平时去哪吃？”',
      '搭配：本地早餐老店 + 正餐特色菜 + 夜市小吃 + 氛围感咖啡馆。',
      '网红店排队超 40 分钟谨慎考虑，很多是营销大于口味。'
    ] },
    { icon: 'camera', title: '拍照出片秘籍', points: [
      '黄金时间：日出前后 1 小时、日落前 1 小时，光线柔和自带滤镜。',
      '避开人潮：热门点早上去，或换侧面、远景、仰拍。',
      '氛围感构图：背影、侧脸、走路抓拍，比僵硬比耶自然。',
      '免费背景板：街边小店、斑马线、路灯、水面反光、小巷光影。',
      '穿搭：浅色系、纯色最百搭，带一件亮色外套或帽子增加层次。'
    ] },
    { icon: 'warning', title: '重点避雷清单', points: [
      '路边推销玉石、银饰、特产、低价一日游，直接婉拒。',
      '不买路边“低价门票”，认准官方渠道。',
      '景区有偿写真/租汉服，先问清全套价格（妆造、押金、超时费）。',
      '一人出行，晚上不去偏僻江边、小巷。',
      '行程别排太满，留缓冲时间。',
      '特产优先线上官方店，景区溢价严重。'
    ] },
    { icon: 'bag', title: '行李打包清单', points: [
      '证件：身份证、学生证（超多景点半价）。',
      '电子：充电宝、充电线、耳机。',
      '衣物：薄外套、舒服防滑的鞋。',
      '护肤：防晒、墨镜、帽子、便携洗护。',
      '药品：肠胃药、创可贴、过敏药、布洛芬。',
      '其他：少量现金、便携雨伞。'
    ] },
    { icon: 'wallet', title: '预算参考（人均）', points: [
      '周末短途 1–2 天（高铁城市）：¥500–1,000。',
      '省内 3 天美食漫游：¥1,000–1,800。',
      '省外 4–5 天毕业旅行：¥2,000–3,500（机票浮动大）。',
      '省钱：拼房分摊、少吃高价网红餐厅、优先免费景点。'
    ] }
  ];

  const PLAYS = [
    { no: '01', name: '直飞 / 中转往返', en: 'BASELINE', tone: 'green',
      desc: '最省心的基准答案。直飞省时间，中转省预算；同一张联程票，行李可直挂（以航司为准）。',
      best: '适合：时间紧、不想折腾、第一次带家人出门。',
      caution: '注意：中转时间至少留 2 小时；跨航司、跨机场中转要留更多。' },
    { no: '02', name: '多玩一程', en: 'STOPOVER', tone: 'lime',
      desc: '买 A→C→B 的联程票，在中转城市 C 停留 1–3 天再去 B。联程价常比直飞便宜，部分机场还提供免费中转住宿。',
      best: '适合：假期够、想一次玩两城、愿意做一点规划的人。',
      caution: '注意：停留涉及入境/过境许可；托运行李通常要提取；停留天数与退改以票规为准。' },
    { no: '03', name: '回旋镖', en: 'BOOMERANG', tone: 'coral',
      desc: '买 A→B→C 的联程票：B 是真正想玩的城市（停留 20–48 小时甚至几天），C 是离 A 很近的城市；玩完从 C 落地，再坐高铁/城际回 A。常比同城往返便宜。',
      best: '适合：时间充足、预算有限、愿意做规划、不怕折腾的人。',
      caution: '注意：两段航程都要实际乘坐，不是弃程；地面接驳时间要留足；回旋镖也建议优先随身行李。' },
    { no: '04', name: '开口程', en: 'OPEN-JAW', tone: 'blue',
      desc: 'A→B 进、C→A 出，不走回头路。适合一次玩多个城市，B→C 之间自己安排地面交通。',
      best: '适合：多城联游、不想走回头路、时间比较宽裕的人。',
      caution: '注意：这是两张票的组合，不是一张往返票；两段都要按票面使用。' },
    { no: '05', name: '甩尾 / 弃程', en: 'THROWAWAY · HIGH RISK', tone: 'risk',
      desc: '买 A→B→C 联程票，只飞 A→B，放弃 B→C。因为长段联程价有时低于短段直飞，可能便宜不少；但这是把风险留给自己的玩法。',
      best: '不建议作为常规选择。只适合完全理解规则、愿意承担后果的人。',
      caution: '高风险：违反航司运输合同，可能被取消后续航段、作废里程、追偿差价或拉黑；行李不能直挂；国际行程风险更高。本工具默认隐藏，仅作信息展示。' },
    { no: '06', name: '其他省钱方式', en: 'BEYOND THIS DEMO', tone: 'green',
      desc: '航司次卡 / 随心飞、会员日促销、尾单与 Bug 票、往返打包 vs 分开买、跨城比价（高铁 + 异城起飞）。这些依赖实时活动与库存，暂未纳入自动比价。',
      best: '适合：时间灵活、愿意多平台比价、有耐心蹲活动的人。',
      caution: '注意：Bug 票可能被航司取消订单并退款；尾单退改严格；第三方平台下单前核对默认勾选的保险/优惠券，看到手总价。' }
  ];

  // ---------- 状态 ----------
  const state = {
    roundTrip: true,
    pref: 'value',
    filter: 'all',
    activeStyle: 'citywalk',
    lastResult: null,
    lastQuery: null,
    expanded: new Set(),
    railLeg: 'out'
  };

  // ---------- 初始化下拉与日期 ----------
  function buildCityOptions() {
    const groups = [
      { label: '热门', test: function (c) { return c.hot; } },
      { label: '中国内地', test: function (c) { return c.region === '中国大陆' && !c.hot; } },
      { label: '中国港澳台', test: function (c) { return c.region === '中国港澳台' && !c.hot; } },
      { label: '亚洲', test: function (c) { return ['日本', '韩国', '东南亚', '南亚', '中东', '中亚'].indexOf(c.region) >= 0 && !c.hot; } },
      { label: '欧洲', test: function (c) { return c.region === '欧洲' && !c.hot; } },
      { label: '美洲', test: function (c) { return (c.region === '北美' || c.region === '南美') && !c.hot; } },
      { label: '大洋洲 / 非洲', test: function (c) { return (c.region === '大洋洲' || c.region === '非洲') && !c.hot; } }
    ];
    const html = groups.map(function (g) {
      const list = DATA.cities.filter(g.test).sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });
      if (!list.length) return '';
      return '<optgroup label="' + g.label + '">' + list.map(function (c) {
        return '<option value="' + c.id + '">' + esc(c.name) + ' ' + c.code + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    ['#from-select', '#to-select'].forEach(function (sel) { $(sel).innerHTML = html; });
    $('#from-select').value = 'SHA';
    $('#to-select').value = 'PEK';
  }

  function setDefaultDates() {
    const today = ENG.TODAY;
    const dep = ENG.addDays(today, 7);
    const ret = ENG.addDays(dep, 5);
    $('#depart-date').value = dep;
    $('#return-date').value = ret;
    $('#depart-date').min = today;
    $('#return-date').min = ENG.addDays(dep, 1);
  }

  function syncReturnMin() {
    const dep = $('#depart-date').value;
    if (!dep) return;
    const min = ENG.addDays(dep, 1);
    $('#return-date').min = min;
    if ($('#return-date').value && ENG.diffDays(dep, $('#return-date').value) < 1) {
      $('#return-date').value = ENG.addDays(dep, 5);
    }
  }

  // ---------- 结果区 ----------
  function getQuery() {
    return {
      from: $('#from-select').value,
      to: $('#to-select').value,
      roundTrip: state.roundTrip,
      departDate: $('#depart-date').value,
      returnDate: state.roundTrip ? $('#return-date').value : null,
      showRisky: $('#show-risky').checked,
      pref: state.pref
    };
  }

  function runSearch(opts) {
    opts = opts || {};
    const q = getQuery();
    let res;
    try {
      res = ENG.search(q);
    } catch (err) {
      showToast(err.message || '搜索条件有误，请检查后再试', true);
      return;
    }
    state.lastResult = res;
    state.lastQuery = q;
    state.filter = 'all';
    state.expanded.clear();
    state.railLeg = 'out';
    renderResults(res, q);
    loadRail();
    if (opts.scroll) {
      $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function baseLabel(res) {
    return res.baseline && res.baseline.type === 'direct' ? '直飞' : '基准';
  }

  function renderResults(res, q) {
    const A = city(q.from), B = city(q.to);
    $('#results').hidden = false;
    $('#results-title').textContent = A.name + (q.roundTrip ? ' ⇄ ' : ' → ') + B.name;
    let sub = dateLong(q.departDate) + ' 出发';
    if (q.roundTrip) sub += ' · ' + dateLong(q.returnDate) + ' 返回 · 共 ' + res.query.tripNights + ' 晚';
    sub += ' · 机票为示例预估（含机建燃油）';
    $('#results-sub').textContent = sub;

    const types = {};
    res.plans.forEach(function (p) { types[p.type] = (types[p.type] || 0) + 1; });
    const typeCount = Object.keys(types).filter(function (t) { return t !== 'throwaway'; }).length;
    $('#results-meta').innerHTML = '找到 <strong>' + res.plans.length + '</strong> 条路线 · 覆盖 ' + typeCount + ' 种玩法<br>' + (q.showRisky ? '已显示高风险玩法（不参与推荐位）' : '默认隐藏甩尾等高危玩法');

    renderHighlights(res);
    renderFilters(res, types);
    renderPlans();
  }

  function renderHighlights(res) {
    const base = res.baseline;
    const bl = baseLabel(res);
    const items = [
      { label: '最便宜', cls: 'hl-cheap', icon: 'wallet', plan: res.highlights.cheapest },
      { label: '最快', cls: 'hl-fast', icon: 'clock', plan: res.highlights.fastest },
      { label: '最划算', cls: 'hl-value', icon: 'spark', plan: res.highlights.bestValue }
    ];
    $('#highlights').innerHTML = items.map(function (it) {
      const p = it.plan;
      if (!p) return '';
      const delta = base ? base.price - p.price : 0;
      let sub = p.typeLabel + ' · 在途 ' + dur(p.inTransitMin);
      if (delta > 20) sub += ' · 比' + bl + '省 ' + money(delta);
      else if (delta < -20) sub += ' · 比' + bl + '贵 ' + money(-delta);
      return '<button type="button" class="highlight ' + it.cls + '" data-jump="' + p.id + '">' +
        '<span class="hl-label">' + ICON[it.icon] + it.label + '</span>' +
        '<span class="hl-price">' + money(p.price) + '<small>/人 含机建燃油</small></span>' +
        '<span class="hl-title">' + esc(p.title) + '</span>' +
        '<span class="hl-sub">' + esc(sub) + '</span>' +
        '<span class="hl-cta">查看方案 ' + ICON.arrow + '</span>' +
        '</button>';
    }).join('');
  }

  const FILTER_LABELS = { direct: '直飞', connecting: '中转', stopover: '多玩一程', boomerang: '回旋镖', openjaw: '开口程', throwaway: '甩尾 · 高风险' };

  function renderFilters(res, types) {
    const order = ['all', 'direct', 'connecting', 'stopover', 'boomerang', 'openjaw', 'throwaway'];
    const present = order.filter(function (t) { return t === 'all' || types[t]; });
    $('#filters').innerHTML = present.map(function (t) {
      const label = t === 'all' ? '全部' : FILTER_LABELS[t];
      const count = t === 'all' ? res.plans.length : types[t];
      return '<button type="button" class="chip' + (t === 'throwaway' ? ' risk-chip' : '') + (state.filter === t ? ' active' : '') + '" data-filter="' + t + '" aria-pressed="' + (state.filter === t) + '">' + label + '<span class="count">' + count + '</span></button>';
    }).join('');
  }

  function sortedFilteredPlans() {
    const res = state.lastResult;
    if (!res) return [];
    let list = res.plans.filter(function (p) { return state.filter === 'all' || p.type === state.filter; });
    list = list.slice();
    if (state.pref === 'price') list.sort(function (a, b) { return a.price - b.price || a.inTransitMin - b.inTransitMin; });
    else if (state.pref === 'time') list.sort(function (a, b) { return a.inTransitMin - b.inTransitMin || a.price - b.price; });
    else list.sort(function (a, b) { return b.score - a.score || a.price - b.price; });
    return list;
  }

  function sortNote() {
    if (state.pref === 'price') return '按价格从低到高排序';
    if (state.pref === 'time') return '按在途时间从短到长排序';
    return '按划算指数排序（价格 55% · 在途 30% · 多玩城市 15%）';
  }

  function renderPlans() {
    const res = state.lastResult;
    if (!res) return;
    const list = sortedFilteredPlans();
    $('#sort-note').textContent = sortNote();
    $('#plans').innerHTML = list.map(function (p) { return renderPlanCard(p, res.baseline); }).join('');
    $('#empty').hidden = list.length > 0;
    // 重新渲染后恢复展开状态
    list.forEach(function (p) {
      if (state.expanded && state.expanded[p.id]) toggleDetail(p.id, true);
    });
  }

  function airlineNames(p) {
    const names = [];
    p.legs.forEach(function (l) {
      if (l.kind === 'flight' && !l.unused) {
        if (names.indexOf(l.flight.airline.name) < 0) names.push(l.flight.airline.name);
      }
    });
    return names.join(' · ');
  }

  function renderPlanCard(p, base) {
    const badges = [];
    badges.push('<span class="badge badge-type">' + esc(p.typeLabel) + '</span>');
    if (p.extraCities.length) {
      badges.push('<span class="badge badge-extra">+' + p.extraCities.length + ' 城 · ' + esc(p.extraCities.map(function (c) { return city(c).name; }).join('、')) + '</span>');
    }
    if (p.risk) {
      badges.push('<span class="badge badge-risk">' + ICON.warning + '违反票规风险</span>');
    } else if (base && p !== base) {
      const d = base.price - p.price;
      const bl = base.type === 'direct' ? '直飞' : '基准';
      if (d > 20) badges.push('<span class="badge badge-save">比' + bl + '省 ' + money(d) + '</span>');
      else if (d < -20) badges.push('<span class="badge badge-more">比' + bl + '贵 ' + money(-d) + '</span>');
    }
    const strip = p.legs.map(renderChip).join('');
    const footTags = [];
    const names = airlineNames(p);
    if (names) footTags.push(names);
    footTags.push('机建 ¥' + p.fees.airport + ' + 燃油 ¥' + p.fees.fuel);
    if (p.groundCost) footTags.push('含地面交通 ' + money(p.groundCost));
    footTags.push('示例运价');
    return '<article class="plan" id="plan-' + p.id + '" data-type="' + p.type + '">' +
      '<div class="plan-top"><div class="plan-badges">' + badges.join('') + '</div>' +
      '<div class="plan-price"><span class="price">' + money(p.price) + '</span><span class="unit">/ 人 含机建燃油</span></div></div>' +
      '<div class="plan-title-row"><h3>' + esc(p.title) + '</h3>' +
      '<div class="plan-metrics"><span>在途 <b>' + dur(p.inTransitMin) + '</b></span><span>划算指数 <b>' + p.score + '</b></span></div></div>' +
      '<div class="route-strip">' + strip + '</div>' +
      '<div class="plan-foot"><div class="plan-tags">' + esc(footTags.join(' · ')) + '</div>' +
      '<button type="button" class="detail-btn" data-detail="' + p.id + '" aria-expanded="false" aria-controls="detail-' + p.id + '">查看明细 <span class="chev">▾</span></button></div>' +
      '<div class="plan-detail" id="detail-' + p.id + '" hidden>' + renderDetail(p) + '</div>' +
      '</article>';
  }

  function renderChip(leg) {
    if (leg.kind === 'flight') {
      const f = leg.flight;
      const cls = leg.unused ? 'route-chip unused' : 'route-chip';
      const icon = leg.unused ? ICON.ban : ICON.plane;
      const sub = leg.unused
        ? md(f.date) + ' · 弃程，不乘坐'
        : md(f.date) + ' ' + time(f.depMin) + '–' + time(f.arrMin) + (f.arrDayOffset ? ' +' + f.arrDayOffset : '') + ' · ' + f.flightNo;
      return '<div class="' + cls + '"><span class="chip-icon">' + icon + '</span><span class="chip-text"><strong>' + esc(city(f.from).name) + ' → ' + esc(city(f.to).name) + '</strong><small>' + esc(sub) + '</small></span></div>';
    }
    if (leg.kind === 'stay') {
      return '<div class="route-chip stay"><span class="chip-icon">' + ICON.moon + '</span><span class="chip-text"><strong>' + esc(city(leg.city).name) + ' · 玩 ' + leg.nights + ' 晚</strong><small>' + md(leg.startDate) + ' – ' + md(leg.endDate) + '</small></span></div>';
    }
    if (leg.kind === 'layover') {
      return '<div class="route-chip layover"><span class="chip-icon">' + ICON.clock + '</span><span class="chip-text"><strong>' + esc(city(leg.city).name) + ' · 中转</strong><small>停留 ' + dur(leg.minutes) + '</small></span></div>';
    }
    if (leg.kind === 'ground') {
      return '<div class="route-chip ground"><span class="chip-icon">' + ICON.train + '</span><span class="chip-text"><strong>' + esc(city(leg.from).name) + ' → ' + esc(city(leg.to).name) + '</strong><small>' + esc(leg.mode) + ' · ' + dur(leg.minutes) + ' · ' + money(leg.cost) + '</small></span></div>';
    }
    return '';
  }

  function renderDetail(p) {
    const segs = p.legs.map(function (leg) {
      if (leg.kind === 'flight') {
        const f = leg.flight;
        const tag = leg.unused ? ' <em class="tag-risk">弃程 · 不乘坐</em>' : '';
        return '<li' + (leg.unused ? ' class="unused"' : '') + '><span class="seg-date">' + md(f.date) + '</span><div><strong>' + esc(city(f.from).name) + ' → ' + esc(city(f.to).name) + tag + '</strong><p>' + esc(f.airline.name) + ' ' + f.flightNo + ' · ' + time(f.depMin) + '–' + time(f.arrMin) + (f.arrDayOffset ? '（+' + f.arrDayOffset + ' 天）' : '') + ' · ' + dur(f.durationMin) + ' · 经济舱（示例）</p></div></li>';
      }
      if (leg.kind === 'stay') {
        return '<li><span class="seg-date">' + md(leg.startDate) + '</span><div><strong>' + esc(city(leg.city).name) + ' · 停留 ' + leg.nights + ' 晚</strong><p>' + md(leg.startDate) + ' 入住 – ' + md(leg.endDate) + ' 离开（住宿自理）</p></div></li>';
      }
      if (leg.kind === 'layover') {
        return '<li><span class="seg-date">中转</span><div><strong>' + esc(city(leg.city).name) + ' · 同票中转</strong><p>停留 ' + dur(leg.minutes) + '；行李是否直挂以航司为准</p></div></li>';
      }
      if (leg.kind === 'ground') {
        return '<li><span class="seg-date">地面</span><div><strong>' + esc(city(leg.from).name) + ' → ' + esc(city(leg.to).name) + ' · ' + esc(leg.mode) + '</strong><p>约 ' + dur(leg.minutes) + ' · ' + money(leg.cost) + ' / 人（已计入总价，自行购票）</p></div></li>';
      }
      return '';
    }).join('');
    const costRows = '<div><dt>机票（示例票面）</dt><dd>' + money(p.airfare) + '</dd></div>' +
      '<div><dt>机建费</dt><dd>' + money(p.fees.airport) + '</dd></div>' +
      '<div><dt>燃油附加费（估）</dt><dd>' + money(p.fees.fuel) + '</dd></div>' +
      (p.groundCost ? '<div><dt>地面接驳</dt><dd>' + money(p.groundCost) + '</dd></div>' : '') +
      '<div class="cost-total"><dt>合计 / 人</dt><dd>' + money(p.price) + '</dd></div>';
    const notes = p.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    return '<div class="detail-grid"><div><h4>行程明细</h4><ol class="segments">' + segs + '</ol></div>' +
      '<div><h4>费用与提示</h4><dl class="cost-list">' + costRows + '</dl><ul class="notes">' + notes + '</ul>' +
      '<p class="score-note">划算指数 ' + p.score + '：价格 ' + p.scoreParts.price + ' · 在途时间 ' + p.scoreParts.time + ' · 多玩城市 ' + p.scoreParts.extra + '（权重 55 / 30 / 15）</p></div></div>';
  }

  function toggleDetail(id, open) {
    const btn = document.querySelector('[data-detail="' + id + '"]');
    const panel = document.getElementById('detail-' + id);
    if (!btn || !panel) return;
    const willOpen = open !== undefined ? open : panel.hidden;
    panel.hidden = !willOpen;
    btn.setAttribute('aria-expanded', String(willOpen));
    btn.classList.toggle('open', willOpen);
    if (willOpen) state.expanded.add(id); else state.expanded.delete(id);
  }

  function jumpToPlan(id) {
    let card = document.getElementById('plan-' + id);
    // 如果当前筛选把该方案隐藏了，先切回全部再定位
    if (state.filter !== 'all' && !card) {
      state.filter = 'all';
      renderFilters(state.lastResult, countTypes(state.lastResult));
      renderPlans();
      card = document.getElementById('plan-' + id);
    }
    if (!card) return;
    toggleDetail(id, true);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.add('flash');
    setTimeout(function () { card.classList.remove('flash'); }, 1600);
  }

  function countTypes(res) {
    const types = {};
    res.plans.forEach(function (p) { types[p.type] = (types[p.type] || 0) + 1; });
    return types;
  }

  // ---------- 旅行节奏与攻略 ----------
  function renderStyleCards() {
    $('#style-cards').innerHTML = STYLES.map(function (s) {
      const active = s.id === state.activeStyle;
      return '<button type="button" class="style-card' + (active ? ' active' : '') + '" data-style="' + s.id + '" role="tab" aria-selected="' + active + '" aria-controls="style-detail">' +
        '<span class="style-icon">' + ICON[s.icon] + '</span>' +
        '<span class="style-info"><span class="style-range">' + s.range + '</span><strong>' + s.name + '</strong><small>' + s.desc + '</small></span>' +
        '<span class="style-check">' + ICON.check + '</span></button>';
    }).join('');
  }

  function renderStyleDetail() {
    const s = STYLES.filter(function (x) { return x.id === state.activeStyle; })[0];
    $('#style-detail').innerHTML = '<div class="style-detail-head"><div><p class="eyebrow dark">SELECTED · ' + s.range + '</p><h3>' + s.name + '</h3></div>' +
      '<span class="style-badge">' + ICON[s.icon] + s.difficulty + '</span></div>' +
      '<p class="style-desc">' + s.desc + '</p>' +
      '<div class="style-meta"><div><span>适合谁</span><strong>' + s.bestFor + '</strong></div><div><span>建议天数</span><strong>' + s.range + ' · 按 ' + s.days + ' 天调整返程</strong></div></div>' +
      '<ul class="style-tips">' + s.tips.map(function (t) { return '<li>' + ICON.check + '<span>' + t + '</span></li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn-ghost" id="apply-style">' + ICON.plane + '用「' + s.name + '」的节奏搜机票' + ICON.arrow + '</button>';
  }

  function renderGuideGrid() {
    const templateCard = '<article class="guide-card wide"><div class="guide-head"><span class="guide-icon">' + ICON.route + '</span><h3>万能行程模板</h3></div>' +
      '<p class="guide-sub">核心原则：晚起、少转场、留白时间。一天不超过 3 个点位，预留 1 小时随机发呆。</p>' +
      '<div class="template-days">' + UNIVERSAL_TEMPLATE.map(function (d) {
        return '<div class="tpl-day"><strong>' + d[0] + '</strong><p>' + d[1] + '</p></div>';
      }).join('') + '</div></article>';
    const cards = GUIDE_CARDS.map(function (g) {
      return '<article class="guide-card"><div class="guide-head"><span class="guide-icon">' + ICON[g.icon] + '</span><h3>' + g.title + '</h3></div>' +
        '<ul>' + g.points.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul></article>';
    }).join('');
    $('#guide-grid').innerHTML = templateCard + cards;
  }

  function renderPlaysGrid() {
    $('#plays-grid').innerHTML = PLAYS.map(function (p) {
      return '<article class="play-card tone-' + p.tone + '"><span class="play-no">' + p.no + ' / ' + ('0' + PLAYS.length).slice(-2) + '</span>' +
        '<h3>' + p.name + '<small>' + p.en + '</small></h3><p>' + p.desc + '</p>' +
        '<p class="play-best">' + p.best + '</p><p class="play-caution">' + p.caution + '</p></article>';
    }).join('');
  }

  function applyStyle(id, scroll) {
    state.activeStyle = id;
    const s = STYLES.filter(function (x) { return x.id === id; })[0];
    renderStyleCards();
    renderStyleDetail();
    // 用玩法建议天数调整返程日期（若当前是单程，切换回往返）
    if (!state.roundTrip) setTripMode('round');
    const dep = $('#depart-date').value || ENG.addDays(ENG.TODAY, 21);
    $('#return-date').value = ENG.addDays(dep, s.days);
    $('#return-date').min = ENG.addDays(dep, 1);
    if (state.lastResult) {
      runSearch();
      showToast('已按「' + s.name + '」把行程调整为 ' + s.days + ' 天，并重新搜索');
    } else {
      showToast('已按「' + s.name + '」把返程日期调整为 ' + s.days + ' 天后');
    }
    if (scroll) {
      setTimeout(function () { $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    }
  }

  // ---------- 提示 ----------
  let toastTimer = null;
  function showToast(msg, isError) {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3800);
  }

  // ---------- 模式切换 ----------
  function setTripMode(mode) {
    state.roundTrip = mode === 'round';
    $$('.trip-btn').forEach(function (b) {
      const active = b.dataset.trip === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    $('#return-field').hidden = !state.roundTrip;
    $('#date-pair').classList.toggle('oneway', !state.roundTrip);
    if (state.roundTrip) syncReturnMin();
  }

  function setPref(pref) {
    state.pref = pref;
    $$('.pref-btn').forEach(function (b) {
      const active = b.dataset.pref === pref;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (state.lastResult) renderPlans();
  }

  // ---------- 地图选城 ----------
  const MAP = window.RoamFlyMap || { width: 1000, height: 500, land: '' };
  const MAP_W = 1000, MAP_H = 500;
  const MAP_REGIONS = [
    { id: 'world', label: '世界', bounds: null },
    { id: 'china', label: '中国', bounds: [73, 135, 17, 54] },
    { id: 'asia', label: '亚洲', bounds: [55, 150, -12, 62] },
    { id: 'europe', label: '欧洲', bounds: [-12, 45, 34, 71] },
    { id: 'namerica', label: '美洲', bounds: [-170, -50, -56, 72] },
    { id: 'oceania', label: '大洋洲', bounds: [110, 180, -48, 0] },
    { id: 'africa', label: '非洲', bounds: [-20, 52, -36, 38] }
  ];
  const mapState = {
    open: false, role: 'from', region: 'world', vb: { x: 0, y: 0, w: MAP_W, h: MAP_H }, drag: null
  };

  function mapProject(lng, lat) { return [(lng + 180) / 360 * MAP_W, (90 - lat) / 180 * MAP_H]; }
  function regionViewBox(bounds) {
    if (!bounds) return { x: 0, y: 0, w: MAP_W, h: MAP_H };
    const a = mapProject(bounds[0], bounds[3]), b = mapProject(bounds[1], bounds[2]);
    let w = b[0] - a[0], h = b[1] - a[1];
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
    if (w / h < 2) w = h * 2; else h = w / 2;
    w = Math.min(MAP_W, w * 1.06); h = w / 2;
    let x = Math.max(0, Math.min(MAP_W - w, cx - w / 2));
    let y = Math.max(0, Math.min(MAP_H - h, cy - h / 2));
    return { x: x, y: y, w: w, h: h };
  }

  function renderMapBase() {
    const svg = $('#map-svg');
    let grid = '';
    for (let lng = -150; lng <= 180; lng += 30) {
      const x = mapProject(lng, 0)[0].toFixed(1);
      grid += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + MAP_H + '"/>';
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const y = mapProject(0, lat)[1].toFixed(1);
      grid += '<line x1="0" y1="' + y + '" x2="' + MAP_W + '" y2="' + y + '"/>';
    }
    svg.innerHTML = '<rect width="' + MAP_W + '" height="' + MAP_H + '" fill="#e9f2ef"></rect>' +
      '<g class="map-grid">' + grid + '</g>' +
      '<path class="map-land" d="' + MAP.land + '" fill="#cfe0d5" stroke="#b3cbbd" stroke-width="0.5"></path>' +
      '<g id="map-dots"></g>';
  }

  function renderMapDots() {
    const dotsHost = document.getElementById('map-dots');
    if (!dotsHost) return;
    const vb = mapState.vb, scale = vb.w / MAP_W;
    const fromVal = $('#from-select').value, toVal = $('#to-select').value;
    const labels = [], dots = [], candidates = [];
    DATA.cities.forEach(function (c) {
      const p = mapProject(c.lng, c.lat), x = p[0], y = p[1];
      if (x < vb.x - 6 || x > vb.x + vb.w + 6 || y < vb.y - 6 || y > vb.y + vb.h + 6) return;
      const isFrom = c.id === fromVal, isTo = c.id === toVal;
      const active = mapState.role === 'from' ? isFrom : isTo;
      let r = ((c.hot || c.hub) ? 4.2 : 3.2) * scale;
      if (active) r += 2.4 * scale;
      const cls = 'map-dot' + (c.hot ? ' hot' : '') + (c.hub ? ' hub' : '') + (isFrom ? ' is-from' : '') + (isTo ? ' is-to' : '') + (active ? ' active-role' : '');
      const label = esc(c.name) + (isFrom ? ' · 出发' : '') + (isTo ? ' · 目的地' : '');
      dots.push('<g class="' + cls + '" data-city="' + c.id + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) + '"></circle><title>' + label + '</title></g>');
      // 世界/中国视角只标注热门城市；放大到更近时才显示枢纽与全部城市，避免标签重叠
      const showLabel = c.hot || (c.hub && vb.w < 150) || vb.w < 90;
      if (showLabel) {
        const fs = Math.max(2.2, 11 * scale);
        const lw = c.name.length * fs * 1.05 + 2 * scale;
        const lh = fs * 1.25;
        candidates.push({
          name: c.name, x: x + r + 3 * scale, y: y - lh * 0.55, w: lw, h: lh, fs: fs,
          cls: 'map-label' + (isFrom ? ' is-from' : '') + (isTo ? ' is-to' : ''),
          priority: (isFrom || isTo) ? 4 : (c.hot ? 3 : c.hub ? 2 : 1)
        });
      }
    });
    candidates.sort(function (a, b) { return b.priority - a.priority || a.y - b.y || a.x - b.x; });
    const placed = [];
    candidates.forEach(function (L) {
      const pad = 1.2 * scale;
      const hit = placed.some(function (p) {
        return !(L.x + L.w + pad < p.x || L.x > p.x + p.w + pad || L.y + L.h + pad < p.y || L.y > p.y + p.h + pad);
      });
      if (hit) return;
      placed.push({ x: L.x, y: L.y, w: L.w, h: L.h });
      labels.push('<text class="' + L.cls + '" x="' + L.x.toFixed(1) + '" y="' + (L.y + L.fs * 0.92).toFixed(1) + '" font-size="' + L.fs.toFixed(2) + '">' + esc(L.name) + '</text>');
    });
    dotsHost.innerHTML = dots.join('') + labels.join('');
  }

  function applyMapView() {
    const svg = $('#map-svg');
    const vb = mapState.vb;
    svg.setAttribute('viewBox', vb.x.toFixed(1) + ' ' + vb.y.toFixed(1) + ' ' + vb.w.toFixed(1) + ' ' + vb.h.toFixed(1));
    renderMapDots();
  }

  function updateRegionButtons() {
    $$('#map-regions [data-region]').forEach(function (b) {
      const on = b.dataset.region === mapState.region;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function setMapRegion(id) {
    const r = MAP_REGIONS.filter(function (x) { return x.id === id; })[0] || MAP_REGIONS[0];
    mapState.region = r.id;
    mapState.vb = regionViewBox(r.bounds);
    updateRegionButtons();
    applyMapView();
  }

  function zoomMap(factor, cx, cy) {
    const vb = mapState.vb;
    const newW = Math.max(36, Math.min(MAP_W, vb.w * factor)), newH = newW / 2;
    const sx = cx == null ? vb.x + vb.w / 2 : cx, sy = cy == null ? vb.y + vb.h / 2 : cy;
    let nx = sx - (sx - vb.x) * (newW / vb.w), ny = sy - (sy - vb.y) * (newH / vb.h);
    nx = Math.max(0, Math.min(MAP_W - newW, nx)); ny = Math.max(0, Math.min(MAP_H - newH, ny));
    mapState.vb = { x: nx, y: ny, w: newW, h: newH };
    mapState.region = 'custom';
    updateRegionButtons();
    applyMapView();
  }

  function updateMapRoleButtons() {
    $$('.map-role-btn').forEach(function (b) {
      const on = b.dataset.role === mapState.role;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    updateMapCurrent();
  }

  function updateMapCurrent() {
    const el = $('#map-current');
    if (!el) return;
    const a = city($('#from-select').value), b = city($('#to-select').value);
    el.innerHTML = '当前：出发地 <b>' + esc(a.name) + '</b> · 目的地 <b>' + esc(b.name) + '</b>';
  }

  function renderMapSearch(q) {
    const host = $('#map-search-results');
    const query = (q || '').trim();
    if (!query) { host.hidden = true; host.innerHTML = ''; return; }
    const lower = query.toLowerCase();
    const hits = DATA.cities.filter(function (c) {
      return c.name.indexOf(query) >= 0 || c.id.toLowerCase().indexOf(lower) >= 0;
    }).sort(function (a, b) { return (Number(b.hot) - Number(a.hot)) || a.name.localeCompare(b.name, 'zh-CN'); }).slice(0, 14);
    if (!hits.length) {
      host.innerHTML = '<div class="map-result-empty">没有找到「' + esc(query) + '」，换个关键词试试</div>';
    } else {
      host.innerHTML = hits.map(function (c) {
        return '<button type="button" class="map-result" data-pick="' + c.id + '"><strong>' + esc(c.name) + '</strong><span>' + c.code + ' · ' + esc(c.country) + '</span></button>';
      }).join('');
    }
    host.hidden = false;
  }

  function chooseCity(id) {
    const c = city(id);
    if (!c) return;
    const role = mapState.role;
    const sel = role === 'from' ? '#from-select' : '#to-select';
    const other = role === 'from' ? '#to-select' : '#from-select';
    if ($(other).value === id) {
      showToast('出发地和目的地不能相同，请换一个城市', true);
      return;
    }
    $(sel).value = id;
    closeMap();
    showToast((role === 'from' ? '出发地' : '目的地') + '已设为 ' + c.name + '，正在重新搜索');
    runSearch({ scroll: true });
  }

  function openMap(role) {
    mapState.open = true;
    mapState.role = role || 'from';
    $('#map-modal').hidden = false;
    document.body.classList.add('modal-open');
    updateMapRoleButtons();
    const activeCity = city(mapState.role === 'from' ? $('#from-select').value : $('#to-select').value);
    let init = 'world';
    if (activeCity) {
      if (activeCity.region === '中国大陆') init = 'china';
      else if (['日本', '韩国', '东南亚', '南亚', '中东', '中亚'].indexOf(activeCity.region) >= 0) init = 'asia';
      else if (activeCity.region === '欧洲') init = 'europe';
      else if (activeCity.region === '北美' || activeCity.region === '南美') init = 'namerica';
      else if (activeCity.region === '大洋洲') init = 'oceania';
      else if (activeCity.region === '非洲') init = 'africa';
    }
    setMapRegion(init);
    $('#map-search').value = '';
    renderMapSearch('');
    setTimeout(function () { $('#map-search').focus(); }, 60);
  }

  function closeMap() {
    mapState.open = false;
    mapState.drag = null;
    $('#map-modal').hidden = true;
    document.body.classList.remove('modal-open');
    $('#map-tooltip').hidden = true;
    $('#map-search-results').hidden = true;
  }

  function updateMapTooltip(e) {
    const tip = $('#map-tooltip');
    if (!tip) return;
    if (mapState.drag) { tip.hidden = true; return; }
    let el = e.target;
    if (!el || !el.closest) el = document.elementFromPoint(e.clientX, e.clientY);
    const g = el && el.closest ? el.closest('[data-city]') : null;
    if (!g) { tip.hidden = true; return; }
    const c = city(g.dataset.city);
    if (!c) return;
    const wrap = $('.map-canvas-wrap').getBoundingClientRect();
    tip.textContent = c.name + ' ' + c.code + (c.hot ? ' · 热门' : c.hub ? ' · 枢纽' : '');
    tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(wrap.width - 130, e.clientX - wrap.left + 14)) + 'px';
    tip.style.top = Math.max(8, e.clientY - wrap.top - 34) + 'px';
  }

  function initMap() {
    if (!$('#map-svg')) return;
    $('#map-regions').innerHTML = MAP_REGIONS.map(function (r) {
      return '<button type="button" class="map-region-btn" data-region="' + r.id + '" aria-pressed="false">' + r.label + '</button>';
    }).join('');
    renderMapBase();
    setMapRegion('world');
    updateRegionButtons();
  }

  function bindMapEvents() {
    if (!$('#map-modal')) return;
    $('#open-map').addEventListener('click', function () { openMap('from'); });
    $$('.map-role-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        mapState.role = b.dataset.role;
        updateMapRoleButtons();
        renderMapDots();
      });
    });
    $('#map-regions').addEventListener('click', function (e) {
      const b = e.target.closest('[data-region]');
      if (b) setMapRegion(b.dataset.region);
    });
    $$('[data-close-map]').forEach(function (el) { el.addEventListener('click', closeMap); });
    $('#map-search').addEventListener('input', function () { renderMapSearch(this.value); });
    $('#map-search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const first = $('#map-search-results [data-pick]');
        if (first) chooseCity(first.dataset.pick);
      } else if (e.key === 'Escape') {
        this.value = '';
        renderMapSearch('');
      }
    });
    $('#map-search-results').addEventListener('click', function (e) {
      const b = e.target.closest('[data-pick]');
      if (b) chooseCity(b.dataset.pick);
    });
    $('#map-zoom-in').addEventListener('click', function () { zoomMap(0.72); });
    $('#map-zoom-out').addEventListener('click', function () { zoomMap(1.38); });
    $('#map-reset').addEventListener('click', function () { setMapRegion('world'); });

    const svg = $('#map-svg');
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      const rect = svg.getBoundingClientRect(), vb = mapState.vb;
      const px = vb.x + (e.clientX - rect.left) / rect.width * vb.w;
      const py = vb.y + (e.clientY - rect.top) / rect.height * vb.h;
      zoomMap(e.deltaY > 0 ? 1.16 : 0.86, px, py);
    }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const target = e.target && e.target.closest ? e.target.closest('[data-city]') : null;
      mapState.drag = {
        x: e.clientX, y: e.clientY, vb: { x: mapState.vb.x, y: mapState.vb.y, w: mapState.vb.w, h: mapState.vb.h },
        moved: false, city: target ? target.dataset.city : null, pointerId: e.pointerId
      };
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      $('#map-tooltip').hidden = true;
    });
    svg.addEventListener('pointermove', function (e) {
      const d = mapState.drag;
      if (!d) { updateMapTooltip(e); return; }
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
      if (d.moved) {
        const rect = svg.getBoundingClientRect();
        const nx = Math.max(0, Math.min(MAP_W - d.vb.w, d.vb.x - dx / rect.width * d.vb.w));
        const ny = Math.max(0, Math.min(MAP_H - d.vb.h, d.vb.y - dy / rect.height * d.vb.h));
        mapState.vb = { x: nx, y: ny, w: d.vb.w, h: d.vb.h };
        mapState.region = 'custom';
        updateRegionButtons();
        applyMapView();
      }
    });
    svg.addEventListener('pointerup', function (e) {
      const d = mapState.drag;
      if (!d) return;
      mapState.drag = null;
      try { svg.releasePointerCapture(d.pointerId); } catch (err) { /* ignore */ }
      if (d.moved) { mapState.region = 'custom'; updateRegionButtons(); return; }
      if (d.city) chooseCity(d.city);
    });
    svg.addEventListener('pointercancel', function () { mapState.drag = null; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mapState.open) closeMap();
    });
  }

  // ---------- 12306 高铁实时价 ----------
  let railReqId = 0;

  function railHeadHtml(leg, q, A, B) {
    let tabs = '';
    if (q.roundTrip) {
      tabs = '<div class="rail-tabs" role="tablist" aria-label="选择去程或返程">' +
        '<button type="button" class="rail-tab' + (leg === 'out' ? ' active' : '') + '" data-rail-leg="out" role="tab" aria-selected="' + (leg === 'out') + '">去程 · ' + md(q.departDate) + '</button>' +
        '<button type="button" class="rail-tab' + (leg === 'back' ? ' active' : '') + '" data-rail-leg="back" role="tab" aria-selected="' + (leg === 'back') + '">返程 · ' + md(q.returnDate) + '</button></div>';
    }
    return '<div class="rail-head"><div><p class="eyebrow dark">LIVE · 12306</p><h3>高铁实时价 <span>' + esc(A.name) + ' → ' + esc(B.name) + '</span></h3></div>' + tabs + '</div>';
  }

  function loadRail() {
    const panel = $('#rail-panel');
    if (!panel) return;
    const res = state.lastResult, q = state.lastQuery;
    if (!res || !q) { panel.hidden = true; return; }
    const A = city(q.from), B = city(q.to);
    if (!A || !B || A.region !== '中国大陆' || B.region !== '中国大陆' || !/^https?:$/.test(location.protocol)) {
      panel.hidden = true;
      railReqId++;
      return;
    }
    panel.hidden = false;
    renderRail();
  }

  function renderRail() {
    const panel = $('#rail-panel');
    const res = state.lastResult, q = state.lastQuery;
    if (!panel || !res || !q) return;
    const A = city(q.from), B = city(q.to);
    const leg = state.railLeg === 'back' && q.roundTrip ? 'back' : 'out';
    const date = leg === 'back' ? q.returnDate : q.departDate;
    const fromId = leg === 'back' ? q.to : q.from;
    const toId = leg === 'back' ? q.from : q.to;
    const head = railHeadHtml(leg, q, city(fromId), city(toId));
    const maxDate = ENG.addDays(ENG.TODAY, 14);
    if (date > maxDate) {
      panel.innerHTML = '<div class="rail-card">' + head +
        '<div class="rail-note">12306 目前只开售 15 天内车票（最晚 ' + maxDate + '）。当前' + (leg === 'back' ? '返程' : '出发') + '日期 ' + date + ' 超出预售期，暂时查不到实时票价。</div>' +
        '<button type="button" class="btn-ghost" id="rail-fix-date" data-rail-leg="' + leg + '" data-max-date="' + maxDate + '">把日期调到 15 天内并查询' + ICON.arrow + '</button></div>';
      return;
    }
    const reqId = ++railReqId;
    panel.innerHTML = '<div class="rail-card">' + head + '<div class="rail-loading">正在查询 12306 实时票价…</div></div>';
    fetch('/api/trains?from=' + encodeURIComponent(fromId) + '&to=' + encodeURIComponent(toId) + '&date=' + encodeURIComponent(date))
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (out) {
        if (reqId !== railReqId) return;
        const j = out.j;
        if (!j || j.error) {
          panel.innerHTML = '<div class="rail-card">' + head + '<div class="rail-note">' + esc((j && j.message) || '12306 查询失败，请稍后再试') + '</div></div>';
          return;
        }
        const trains = j.trains || [];
        if (!trains.length) {
          panel.innerHTML = '<div class="rail-card">' + head + '<div class="rail-note">该日期没有查到符合条件的高铁 / 动车票价。</div></div>';
          return;
        }
        const toMin = function (s) { const p = s.split(':').map(Number); return p[0] * 60 + p[1]; };
        const prices = trains.map(function (t) { return t.secondClass != null ? t.secondClass : t.firstClass; });
        const minPrice = Math.min.apply(null, prices);
        const minDur = Math.min.apply(null, trains.map(function (t) { return toMin(t.duration); }));
        const rows = trains.map(function (t) {
          const price = t.secondClass != null ? t.secondClass : t.firstClass;
          const badges = [];
          if (price === minPrice) badges.push('<span class="rail-badge cheap">最低价</span>');
          if (toMin(t.duration) === minDur) badges.push('<span class="rail-badge fast">最快</span>');
          return '<div class="rail-row">' +
            '<div class="rail-train"><strong>' + t.trainNo + '</strong><span>' + t.trainType + '</span></div>' +
            '<div class="rail-stop"><strong>' + t.departTime + '</strong><span>' + esc(t.fromStation) + '</span></div>' +
            '<div class="rail-mid"><span class="rail-line"></span><small>' + t.duration + '</small></div>' +
            '<div class="rail-stop"><strong>' + t.arriveTime + '</strong><span>' + esc(t.toStation) + '</span></div>' +
            '<div class="rail-prices"><div class="rail-price-main"><strong>' + money(price) + '</strong><span>' + (t.secondClass != null ? '二等座' : '一等座') + '</span></div>' +
            (t.firstClass != null && t.secondClass != null ? '<div class="rail-price-sub">一等 ' + money(t.firstClass) + '</div>' : '') +
            '<div class="rail-badges">' + badges.join('') + '</div></div></div>';
        }).join('');
        const d = new Date(j.fetchedAt);
        panel.innerHTML = '<div class="rail-card">' + head +
          '<div class="rail-meta">查询日期 ' + date + ' · 来源 12306 · 更新于 ' + time(d.getHours() * 60 + d.getMinutes()) + ' · 火车票无 机建燃油；价格为二等座 / 一等座 / 商务座</div>' +
          '<div class="rail-list">' + rows + '</div>' +
          '<div class="rail-foot">按出发时间显示前 ' + trains.length + ' 趟；票价为 12306 实时查询结果，实际购票请以 12306 官方为准。</div></div>';
      })
      .catch(function () {
        if (reqId !== railReqId) return;
        panel.innerHTML = '<div class="rail-card">' + head + '<div class="rail-note">高铁实时价需要启动本地服务后访问：在项目目录运行 <code>node server.js</code>，再打开 http://localhost:8080。</div></div>';
      });
  }

  // ---------- 事件绑定 ----------
  function bindEvents() {
    $('#search-form').addEventListener('submit', function (e) {
      e.preventDefault();
      runSearch({ scroll: true });
    });
    $('#swap-btn').addEventListener('click', function () {
      const a = $('#from-select').value;
      $('#from-select').value = $('#to-select').value;
      $('#to-select').value = a;
      if (state.lastResult) runSearch();
    });
    $$('.trip-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        const mode = b.dataset.trip;
        if ((mode === 'round') === state.roundTrip) return;
        setTripMode(mode);
        if (state.lastResult) runSearch();
      });
    });
    $$('.pref-btn').forEach(function (b) {
      b.addEventListener('click', function () { setPref(b.dataset.pref); });
    });
    $('#depart-date').addEventListener('change', function () {
      syncReturnMin();
      const dep = $('#depart-date').value;
      if (dep) $('#depart-date').min = ENG.TODAY;
    });
    $('#show-risky').addEventListener('change', function () {
      if (state.lastResult) {
        runSearch();
        if ($('#show-risky').checked) showToast('已显示高风险玩法：甩尾/弃程不参与“最便宜/最快/最划算”推荐位');
      }
    });
    $('#filters').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-filter]');
      if (!chip) return;
      state.filter = chip.dataset.filter;
      renderFilters(state.lastResult, countTypes(state.lastResult));
      renderPlans();
    });
    $('#plans').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-detail]');
      if (btn) toggleDetail(btn.dataset.detail);
    });
    $('#highlights').addEventListener('click', function (e) {
      const card = e.target.closest('[data-jump]');
      if (card) jumpToPlan(card.dataset.jump);
    });
    $('#style-cards').addEventListener('click', function (e) {
      const card = e.target.closest('[data-style]');
      if (!card) return;
      applyStyle(card.dataset.style, false);
    });
    $('#style-detail').addEventListener('click', function (e) {
      if (e.target.closest('#apply-style')) applyStyle(state.activeStyle, true);
    });
    $('#quick-routes').addEventListener('click', function (e) {
      const b = e.target.closest('[data-quick]');
      if (!b) return;
      const parts = b.dataset.quick.split('-');
      $('#from-select').value = parts[0];
      $('#to-select').value = parts[1];
      setTripMode('round');
      const dep = ENG.addDays(ENG.TODAY, 7);
      $('#depart-date').value = dep;
      $('#return-date').value = ENG.addDays(dep, 5);
      syncReturnMin();
      runSearch({ scroll: true });
    });
    $('#rail-panel').addEventListener('click', function (e) {
      const fix = e.target.closest('#rail-fix-date');
      if (fix) {
        const maxDate = fix.dataset.maxDate;
        if (fix.dataset.railLeg === 'back') {
          $('#return-date').value = maxDate;
        } else {
          const nights = Math.max(1, ENG.diffDays($('#depart-date').value, $('#return-date').value) || 5);
          let dep = ENG.addDays(maxDate, -nights);
          if (dep < ENG.TODAY) dep = ENG.TODAY;
          $('#depart-date').value = dep;
          $('#return-date').value = ENG.addDays(dep, nights);
        }
        syncReturnMin();
        runSearch();
        return;
      }
      const tab = e.target.closest('[data-rail-leg]');
      if (tab && tab.id !== 'rail-fix-date') {
        state.railLeg = tab.dataset.railLeg;
        renderRail();
      }
    });
    bindMapEvents();
  }

  function init() {
    buildCityOptions();
    setDefaultDates();
    renderStyleCards();
    renderStyleDetail();
    renderGuideGrid();
    renderPlaysGrid();
    initMap();
    bindEvents();
    const countEl = document.getElementById('stat-cities');
    if (countEl) countEl.textContent = String(DATA.cities.length);
    runSearch();
    if (location.hash === '#map') setTimeout(function () { openMap('from'); }, 120);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
