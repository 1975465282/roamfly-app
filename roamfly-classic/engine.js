/* 绕飞 RoamFly · 多玩法比价引擎
 * 说明：这里的价格由内置“示例运价模型”生成，用于验证产品流程与排序逻辑，
 * 不是任何航司或 OTA 的实时报价。接入真实运价时，替换 getFlights / 运价部分即可。
 */
(function (global) {
  'use strict';

  const DATA = global.RoamFlyData;
  const CITIES = DATA.cityMap;
  const AIRLINES = DATA.airlines;
  const GROUND = DATA.groundLinks;
  const DAY = 86400000;
  const DOMESTIC_CODES = ['CA', 'MU', 'CZ', 'HU', 'MF', '3U', 'ZH', 'HO', '9C', 'PN', 'AQ'];
  const DOMESTIC_SET = {};
  DOMESTIC_CODES.forEach(function (c) { DOMESTIC_SET[c] = true; });
  // 航司归属地：直飞航班只由出发地/目的地所属国家或地区的航司执飞（示例规则）
  const HOME = {
    CA: '中国', MU: '中国', CZ: '中国', HU: '中国', MF: '中国', '3U': '中国', ZH: '中国', HO: '中国',
    '9C': '中国', PN: '中国', AQ: '中国',
    NH: '日本', JL: '日本', KE: '韩国', OZ: '韩国', '7C': '韩国',
    CX: '中国港澳台', UO: '中国港澳台', BR: '中国港澳台', CI: '中国港澳台',
    SQ: '新加坡', TR: '新加坡', AK: '马来西亚', GA: '印度尼西亚', TG: '泰国', VN: '越南', PR: '菲律宾', AI: '印度',
    EK: '阿联酋', QR: '卡塔尔', TK: '土耳其',
    LH: '德国', AF: '法国', KL: '荷兰', BA: '英国', AY: '芬兰', SK: '瑞典', LX: '瑞士', IB: '西班牙', AZ: '意大利',
    UA: '美国', DL: '美国', AA: '美国', AC: '加拿大',
    QF: '澳大利亚', JQ: '澳大利亚', NZ: '新西兰',
    LA: '南美', ET: '非洲', SA: '非洲', MS: '非洲'
  };

  // ---------- 基础工具 ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return fmtDate(d); }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / DAY); }
  function fmtDateMD(s) { const d = parseDate(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function fmtTime(min) { min = ((min % 1440) + 1440) % 1440; return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function fmtDur(min) {
    min = Math.max(0, Math.round(min));
    const h = Math.floor(min / 60), m = min % 60;
    if (h === 0) return m + '分钟';
    return h + '小时' + (m ? pad(m) + '分' : '');
  }
  function round10(n) { return Math.round(n / 10) * 10; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function haversine(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  const TODAY = fmtDate(new Date());

  // ---------- 示例运价模型 ----------
  function dateFactor(dateStr) {
    const d = parseDate(dateStr), dow = d.getDay();
    let f = 1;
    if (dow === 5) f = 1.08; else if (dow === 0 || dow === 6) f = 1.05; else if (dow === 2 || dow === 3) f = 0.95;
    const ahead = diffDays(TODAY, dateStr);
    if (ahead < 3) f *= 1.18; else if (ahead < 7) f *= 1.08; else if (ahead > 60) f *= 0.95;
    return f;
  }
  function baseOneWay(from, to, dateStr) {
    const km = haversine(from, to);
    let p = km < 800 ? 260 + km * 0.52 : 220 + km * 0.43;
    if (from.country !== to.country) p *= 1.08;
    return p * dateFactor(dateStr);
  }
  function getPool(from, to) {
    if (from.region === '中国大陆' && to.region === '中国大陆') {
      return AIRLINES.filter(function (a) { return DOMESTIC_SET[a.code]; });
    }
    const keys = [from.country, to.country, from.region, to.region];
    // 西部航空 / 九元航空按国内航线处理，不参与国际直飞示例
    let pool = AIRLINES.filter(function (a) {
      return keys.indexOf(HOME[a.code]) >= 0 && a.code !== 'PN' && a.code !== 'AQ';
    });
    if (!pool.length) {
      const regs = {}; regs[from.region] = true; regs[to.region] = true;
      pool = AIRLINES.filter(function (a) { return a.regions.some(function (r) { return regs[r]; }); });
    }
    if (!pool.length) pool = AIRLINES;
    return pool;
  }
  function hasDirect(from, to) {
    if (from.id === to.id) return false;
    const km = haversine(from, to);
    if (km <= 4800) return true;
    if (km > 12500) return false;
    return !!(from.hub || to.hub);
  }

  const flightCache = new Map();
  function getFlights(fromId, toId, dateStr) {
    const key = fromId + '>' + toId + '@' + dateStr;
    if (flightCache.has(key)) return flightCache.get(key);
    const from = CITIES[fromId], to = CITIES[toId];
    if (!from || !to || fromId === toId || !hasDirect(from, to)) { flightCache.set(key, []); return []; }

    const km = haversine(from, to);
    const rng = mulberry32(hashStr(key));
    const pool = getPool(from, to);
    const full = pool.filter(function (a) { return !a.lcc; });
    const lcc = pool.filter(function (a) { return a.lcc; });
    const picked = [];
    if (full.length) {
      picked.push(full[Math.floor(rng() * full.length)]);
      if (lcc.length && km < 4200 && rng() < 0.72) {
        picked.push(lcc[Math.floor(rng() * lcc.length)]);
      } else {
        const others = full.filter(function (a) { return a !== picked[0]; });
        if (others.length) picked.push(others[Math.floor(rng() * others.length)]);
        else if (lcc.length) picked.push(lcc[Math.floor(rng() * lcc.length)]);
      }
    } else if (lcc.length) {
      picked.push(lcc[Math.floor(rng() * lcc.length)]);
      const others = lcc.filter(function (a) { return a !== picked[0]; });
      if (others.length) picked.push(others[Math.floor(rng() * others.length)]);
    }

    const base = baseOneWay(from, to, dateStr);
    const durBase = Math.round(km / 13.6 + 35 + (km > 6000 ? 35 : 10));
    const slots = km > 7000 ? [11 * 60 + 10, 21 * 60 + 20] : [8 * 60 + 10, 15 * 60 + 20];
    const out = [];
    picked.forEach(function (al, i) {
      const dep = clamp(slots[i % 2] + Math.floor(rng() * 40) - 15, 300, 1380);
      const dur = Math.round(durBase * (0.96 + rng() * 0.08));
      const price = round10(base * al.factor * (0.94 + rng() * 0.12));
      const flightNo = al.code + (100 + Math.floor(rng() * 8900));
      const arrAbs = dep + dur;
      out.push({
        airline: al, flightNo: flightNo, from: fromId, to: toId, date: dateStr,
        depMin: dep, arrMin: arrAbs % 1440, arrDayOffset: Math.floor(arrAbs / 1440),
        durationMin: dur, price: price
      });
    });
    out.sort(function (a, b) { return a.price - b.price; });
    flightCache.set(key, out);
    return out;
  }
  function cheapest(fromId, toId, dateStr) { return getFlights(fromId, toId, dateStr)[0] || null; }
  function nextFlightAfter(fromId, toId, dateStr, minDepMin) {
    const opts = getFlights(fromId, toId, dateStr).filter(function (f) { return f.depMin >= minDepMin; });
    opts.sort(function (a, b) { return a.price - b.price; });
    return opts[0] || null;
  }
  function hubCandidates(A, B) {
    const dAB = Math.max(1, haversine(A, B));
    const list = DATA.cities.filter(function (c) { return c.hub && c.id !== A.id && c.id !== B.id; })
      .map(function (c) { return { c: c, ratio: (haversine(A, c) + haversine(c, B)) / dAB }; })
      .sort(function (x, y) { return x.ratio - y.ratio; });
    const good = list.filter(function (x) { return x.ratio <= 1.55; }).slice(0, 4);
    return (good.length ? good : list.slice(0, 2)).map(function (x) { return x.c; });
  }
  function connectVia(fromId, toId, viaId, dateStr) {
    const f1s = getFlights(fromId, viaId, dateStr);
    if (!f1s.length) return null;
    function find(wMin, wMax) {
      let best = null;
      f1s.forEach(function (f1) {
        const arrDate = addDays(dateStr, f1.arrDayOffset);
        const f2s = getFlights(viaId, toId, arrDate).concat(getFlights(viaId, toId, addDays(arrDate, 1)));
        f2s.forEach(function (f2) {
          const lay = (parseDate(f2.date) - parseDate(arrDate)) / DAY * 1440 + f2.depMin - f1.arrMin;
          if (lay >= wMin && lay <= wMax) {
            const sum = f1.price + f2.price;
            if (!best || sum < best.sum || (sum === best.sum && lay < best.lay)) best = { f1: f1, f2: f2, lay: lay, sum: sum };
          }
        });
      });
      return best;
    }
    return find(70, 320) || find(45, 720);
  }

  // ---------- 行程构造 ----------
  let planSeq = 0;
  function flightLeg(f, label, unused) { return { kind: 'flight', flight: f, label: label || '', unused: !!unused }; }
  function stayLeg(city, nights, startDate, endDate) { return { kind: 'stay', city: city, nights: nights, startDate: startDate, endDate: endDate }; }
  function groundLeg(from, to, link) { return { kind: 'ground', from: from, to: to, mode: link.mode, minutes: link.minutes, cost: link.cost }; }
  function layoverLeg(city, minutes) { return { kind: 'layover', city: city, minutes: minutes }; }

  // 机建费 + 燃油附加费（成人 / 单航段，示例估算）
  // 国内：机建 50 元；燃油按 2026-12-05 起标准：≤800 公里 80 元，>800 公里 150 元。
  // 国际/港澳台：机建 90 元；燃油按航段距离估算（各航司实际标准不同，仅供比价参考）。
  function flightFee(f) {
    const from = CITIES[f.from], to = CITIES[f.to];
    const domestic = from.region === '中国大陆' && to.region === '中国大陆';
    const km = haversine(from, to);
    let airport, fuel;
    if (domestic) {
      airport = 50;
      fuel = km <= 800 ? 80 : 150;
    } else {
      airport = 90;
      fuel = km <= 1500 ? 150 : km <= 3500 ? 300 : km <= 7000 ? 500 : 700;
    }
    return { airport: airport, fuel: fuel, total: airport + fuel };
  }

  function makePlan(opts) {
    const legs = opts.legs;
    let inTransitMin = 0, groundCost = 0, groundMinutes = 0;
    const fees = { airport: 0, fuel: 0, total: 0 };
    legs.forEach(function (leg) {
      if (leg.kind === 'flight') {
        if (!leg.unused) {
          inTransitMin += leg.flight.durationMin;
          const fee = flightFee(leg.flight);
          fees.airport += fee.airport;
          fees.fuel += fee.fuel;
          fees.total += fee.total;
        }
      }
      else if (leg.kind === 'ground') { inTransitMin += leg.minutes; groundCost += leg.cost; groundMinutes += leg.minutes; }
      else if (leg.kind === 'layover') { inTransitMin += leg.minutes; }
    });
    const airfare = Math.round(opts.airfare);
    return {
      id: 'p' + (++planSeq), type: opts.type, typeLabel: opts.typeLabel, title: opts.title,
      legs: legs, airfare: airfare, groundCost: groundCost, groundMinutes: groundMinutes,
      fees: fees, price: Math.round(airfare + groundCost + fees.total), inTransitMin: inTransitMin,
      extraCities: opts.extraCities || [], risk: !!opts.risk, notes: opts.notes || [],
      score: 0, scoreParts: { price: 0, time: 0, extra: 0 }, meta: opts.meta || {}
    };
  }

  function buildDirect(q) {
    const A = q.A, B = q.B, D = q.D, R = q.R;
    const out = cheapest(A.id, B.id, D);
    if (!out) return [];
    if (!q.roundTrip) {
      return [makePlan({
        type: 'direct', typeLabel: '直飞', title: '直飞 · ' + A.name + ' → ' + B.name,
        legs: [flightLeg(out, '去程')], airfare: out.price,
        notes: ['示例票面价；机建费与燃油附加费已按成人标准计入总价，不含行李、选座等附加费。']
      })];
    }
    const ret = cheapest(B.id, A.id, R);
    if (!ret) return [];
    const start = addDays(D, out.arrDayOffset);
    const nights = diffDays(start, R);
    const legs = [flightLeg(out, '去程')];
    if (nights > 0) legs.push(stayLeg(B.id, nights, start, R));
    legs.push(flightLeg(ret, '回程'));
    return [makePlan({
      type: 'direct', typeLabel: '直飞往返', title: '直飞往返 · ' + A.name + ' ⇄ ' + B.name,
      legs: legs, airfare: (out.price + ret.price) * 0.86,
      notes: ['往返同票，通常比两张单程更省；行李直挂、退改规则以航司出票时为准。']
    })];
  }

  function buildConnecting(q) {
    const A = q.A, B = q.B, D = q.D, R = q.R;
    const plans = [];
    hubCandidates(A, B).forEach(function (H) {
      const out = connectVia(A.id, B.id, H.id, D);
      if (!out) return;
      if (q.roundTrip) {
        const ret = connectVia(B.id, A.id, H.id, R);
        if (!ret) return;
        const legs = [flightLeg(out.f1, '去程 · 第1段'), layoverLeg(H.id, out.lay), flightLeg(out.f2, '去程 · 第2段')];
        const start = addDays(out.f2.date, out.f2.arrDayOffset);
        const nights = diffDays(start, R);
        if (nights > 0) legs.push(stayLeg(B.id, nights, start, R));
        legs.push(flightLeg(ret.f1, '回程 · 第1段'), layoverLeg(H.id, ret.lay), flightLeg(ret.f2, '回程 · 第2段'));
        plans.push(makePlan({
          type: 'connecting', typeLabel: '中转往返', title: '中转往返 · 经' + H.name,
          legs: legs, airfare: (out.sum + ret.sum) * 0.72,
          notes: ['去程与回程均在' + H.name + '中转，属于同一张联程票；行李是否直挂以航司为准。',
            '示例中转时间约 ' + fmtDur(out.lay) + ' / ' + fmtDur(ret.lay) + '，实际以出票时刻为准。'],
          meta: { hub: H.id }
        }));
      } else {
        const legs = [flightLeg(out.f1, '去程 · 第1段'), layoverLeg(H.id, out.lay), flightLeg(out.f2, '去程 · 第2段')];
        plans.push(makePlan({
          type: 'connecting', typeLabel: '中转单程', title: '中转单程 · 经' + H.name,
          legs: legs, airfare: out.sum * 0.72,
          notes: ['中转时间约 ' + fmtDur(out.lay) + '；联程票须按顺序乘坐，行李是否直挂以航司为准。'],
          meta: { hub: H.id }
        }));
      }
    });
    return plans.sort(function (a, b) { return a.price - b.price; }).slice(0, 2);
  }

  function buildStopovers(q) {
    const A = q.A, B = q.B, D = q.D, R = q.R, tripNights = q.tripNights;
    if (q.roundTrip && tripNights < 2) return [];
    const dAB = Math.max(1, haversine(A, B));
    const cands = DATA.cities.filter(function (c) {
      if (!c.hub || !c.tourist || c.id === A.id || c.id === B.id) return false;
      // 停留城市应是真正的“多玩一程”，而不是出发地/目的地旁边的短途跳点
      return haversine(A, c) >= 350 && haversine(c, B) >= 350;
    })
      .map(function (c) { return { c: c, ratio: (haversine(A, c) + haversine(c, B)) / dAB }; })
      .filter(function (x) { return x.ratio <= 1.7 + 300 / dAB; })
      .sort(function (x, y) { return x.ratio - y.ratio; })
      .slice(0, 6);
    const plans = [];
    cands.forEach(function (x) {
      const C = x.c;
      const f1 = cheapest(A.id, C.id, D);
      if (!f1) return;
      const s = q.roundTrip ? (tripNights >= 4 ? 2 : 1) : 1;
      const f2Date = addDays(D, s + f1.arrDayOffset);
      const f2 = cheapest(C.id, B.id, f2Date);
      if (!f2) return;
      const cStart = addDays(D, f1.arrDayOffset);
      if (q.roundTrip) {
        const bStart = addDays(f2Date, f2.arrDayOffset);
        const bNights = diffDays(bStart, R);
        if (bNights < 1) return;
        const f3 = cheapest(B.id, A.id, R);
        if (!f3) return;
        const legs = [flightLeg(f1, '去程 · 第1段'), stayLeg(C.id, s, cStart, f2Date), flightLeg(f2, '去程 · 第2段'), stayLeg(B.id, bNights, bStart, R), flightLeg(f3, '回程')];
        plans.push(makePlan({
          type: 'stopover', typeLabel: '多玩一程', title: '多玩一程 · 经停' + C.name + ' ' + s + ' 晚',
          legs: legs, airfare: (f1.price + f2.price) * 0.62 + f3.price * 0.88, extraCities: [C.id],
          notes: ['在' + C.name + '停留 ' + s + ' 晚，再去' + B.name + '玩 ' + bNights + ' 晚；停留期间需按规定入境/过境，托运行李通常需提取。',
            '联程票须按顺序乘坐，停留天数、改签与退改规则以出票时票规为准。'],
          meta: { stopCity: C.id, stopNights: s }
        }));
      } else {
        const legs = [flightLeg(f1, '去程 · 第1段'), stayLeg(C.id, s, cStart, f2Date), flightLeg(f2, '去程 · 第2段')];
        plans.push(makePlan({
          type: 'stopover', typeLabel: '多玩一程', title: '多玩一程 · 经停' + C.name + ' ' + s + ' 晚',
          legs: legs, airfare: (f1.price + f2.price) * 0.62, extraCities: [C.id],
          notes: ['在' + C.name + '停留 ' + s + ' 晚，再去' + B.name + '；停留期间需按规定入境/过境，托运行李通常需提取。',
            '联程票须按顺序乘坐，停留天数与退改规则以出票时票规为准。'],
          meta: { stopCity: C.id, stopNights: s }
        }));
      }
    });
    return plans.sort(function (a, b) { return a.price - b.price; }).slice(0, 2);
  }

  function buildBoomerangs(q) {
    if (!q.roundTrip || q.tripNights < 1) return [];
    const A = q.A, B = q.B, D = q.D, R = q.R;
    const f1 = cheapest(A.id, B.id, D);
    if (!f1) return [];
    const bStart = addDays(D, f1.arrDayOffset);
    const bNights = diffDays(bStart, R);
    if (bNights < 1) return [];
    const plans = [];
    GROUND.filter(function (l) { return l.a === A.id || l.b === A.id; }).forEach(function (link) {
      const Cid = link.a === A.id ? link.b : link.a;
      if (Cid === B.id) return;
      const C = CITIES[Cid];
      if (!C) return;
      const f2 = cheapest(B.id, Cid, R);
      if (!f2) return;
      const seed = hashStr(A.id + B.id + Cid + 'boomerang');
      const factor = 0.64 + (seed % 100) / 100 * 0.08;
      const legs = [flightLeg(f1, '去程'), stayLeg(B.id, bNights, bStart, R), flightLeg(f2, '回程 · 飞往' + C.name), groundLeg(Cid, A.id, link)];
      plans.push(makePlan({
        type: 'boomerang', typeLabel: '回旋镖', title: '回旋镖 · 玩' + B.name + '，' + C.name + '落地回' + A.name,
        legs: legs, airfare: (f1.price + f2.price) * factor,
        groundCost: link.cost, groundMinutes: link.minutes, extraCities: [Cid],
        notes: ['回程落在' + C.name + '后，自行乘' + link.mode + '回' + A.name + '（约 ' + fmtDur(link.minutes) + '，¥' + link.cost + '，已计入总价）。',
          '这是完整的 A→B→C 联程票 + 地面接驳，不是弃程；两段航程都须实际乘坐。',
          '地面接驳与航班之间的衔接时间请自行留足；跨城/跨境请预留通关与换乘时间。'],
        meta: { exitCity: Cid }
      }));
    });
    return plans.sort(function (a, b) { return a.price - b.price; }).slice(0, 2);
  }

  function buildOpenJaws(q) {
    if (!q.roundTrip || q.tripNights < 2) return [];
    const A = q.A, B = q.B, D = q.D, R = q.R, tripNights = q.tripNights;
    const f1 = cheapest(A.id, B.id, D);
    if (!f1) return [];
    const plans = [];
    GROUND.filter(function (l) { return l.a === B.id || l.b === B.id; }).forEach(function (link) {
      const Cid = link.a === B.id ? link.b : link.a;
      if (Cid === A.id) return;
      const C = CITIES[Cid];
      if (!C) return;
      const f2 = cheapest(Cid, A.id, R);
      if (!f2) return;
      const bStart = addDays(D, f1.arrDayOffset);
      const bNights = Math.max(1, Math.round(tripNights / 2));
      const cStart = addDays(bStart, bNights);
      const cNights = diffDays(cStart, R);
      if (cNights < 1) return;
      const legs = [flightLeg(f1, '去程 · 飞往' + B.name), stayLeg(B.id, bNights, bStart, cStart), groundLeg(B.id, Cid, link), stayLeg(C.id, cNights, cStart, R), flightLeg(f2, '回程 · 从' + C.name + '起飞')];
      plans.push(makePlan({
        type: 'openjaw', typeLabel: '开口程', title: '开口程 · ' + B.name + '进，' + C.name + '出',
        legs: legs, airfare: (f1.price + f2.price) * 0.90,
        groundCost: link.cost, groundMinutes: link.minutes, extraCities: [Cid],
        notes: [B.name + '→' + C.name + ' 的地面交通自行安排（' + link.mode + '，约 ' + fmtDur(link.minutes) + '，¥' + link.cost + '，已计入总价）。',
          '开口程是 A→B 与 C→A 两段票的组合，不是一张往返票；两段均须按票面使用。'],
        meta: { exitCity: Cid }
      }));
    });
    return plans.sort(function (a, b) { return a.price - b.price; }).slice(0, 2);
  }

  // 高风险：甩尾（默认不参与推荐位，仅用户显式开启后展示）
  function buildThrowaways(q) {
    const A = q.A, B = q.B, D = q.D, R = q.R;
    const fAB = cheapest(A.id, B.id, D);
    if (!fAB) return [];
    let baseline = fAB.price;
    if (q.roundTrip) {
      const out = cheapest(A.id, B.id, D), ret = cheapest(B.id, A.id, R);
      baseline = out && ret ? (out.price + ret.price) * 0.86 : Infinity;
    }
    const near = DATA.cities.filter(function (c) { return c.id !== A.id && c.id !== B.id && hasDirect(B, c); })
      .map(function (c) { return { c: c, km: haversine(B, c) }; })
      .sort(function (x, y) { return x.km - y.km; }).slice(0, 6);
    const plans = [];
    near.forEach(function (x) {
      const C = x.c;
      const arrDate = addDays(D, fAB.arrDayOffset);
      let fBC = nextFlightAfter(B.id, C.id, arrDate, fAB.arrMin + 75);
      if (!fBC) fBC = nextFlightAfter(B.id, C.id, addDays(arrDate, 1), 0);
      if (!fBC) return;
      if (q.roundTrip && diffDays(fBC.date, R) < 0) return;
      const seed = hashStr(A.id + B.id + C.id + 'throw');
      const factor = 0.50 + (seed % 100) / 100 * 0.12;
      const throwPrice = (fAB.price + fBC.price) * factor;
      if (throwPrice >= fAB.price * 0.97) return;
      if (!q.roundTrip) {
        plans.push(makePlan({
          type: 'throwaway', typeLabel: '甩尾 · 高风险', title: '甩尾 · ' + A.name + ' → ' + B.name + '（放弃后段）',
          legs: [flightLeg(fAB, '实际乘坐 · ' + A.name + ' → ' + B.name), flightLeg(fBC, '弃程 · ' + B.name + ' → ' + C.name + ' 不乘坐', true)],
          airfare: throwPrice, risk: true,
          notes: ['仅乘坐 ' + A.name + '→' + B.name + '，' + B.name + '→' + C.name + ' 段主动放弃。该做法违反多数航司运输合同，可能被取消后续航段、作废里程、追偿差价或列入黑名单。',
            '行李不能托运至 ' + B.name + ' 之后；不要为后续段值机。国际行程风险更高，不建议使用。',
            '本工具仅作信息展示，不协助规避航司规则。'], meta: { unusedTo: C.id }
        }));
      } else {
        const ret = cheapest(B.id, A.id, R);
        if (!ret) return;
        const total = throwPrice + ret.price;
        if (total >= baseline * 0.97) return;
        const bNights = diffDays(arrDate, R);
        if (bNights < 1) return;
        plans.push(makePlan({
          type: 'throwaway', typeLabel: '甩尾 · 高风险', title: '甩尾（高风险） · ' + A.name + ' → ' + B.name + '，回程单买',
          legs: [flightLeg(fAB, '实际乘坐 · ' + A.name + ' → ' + B.name), flightLeg(fBC, '弃程 · ' + B.name + ' → ' + C.name + ' 不乘坐', true), stayLeg(B.id, bNights, arrDate, R), flightLeg(ret, '回程 · 单独购票')],
          airfare: throwPrice + ret.price, risk: true,
          notes: ['去程买 ' + A.name + '→' + B.name + '→' + C.name + ' 联程票，只飞 ' + A.name + '→' + B.name + '，' + B.name + '→' + C.name + ' 弃程；回程 ' + B.name + '→' + A.name + ' 单独购票。该做法违反多数航司运输合同，可能被取消后续航段、作废里程、追偿差价或列入黑名单。',
            '行李不能托运至 ' + B.name + ' 之后；不要为后续段值机。国际行程风险更高，不建议使用。',
            '本工具仅作信息展示，不协助规避航司规则。'], meta: { unusedTo: C.id }
        }));
      }
    });
    return plans.sort(function (a, b) { return a.price - b.price; }).slice(0, 2);
  }

  // ---------- 搜索入口 ----------
  function search(params) {
    const A = CITIES[params.from], B = CITIES[params.to];
    if (!A || !B) throw new Error('请选择有效的出发地和目的地');
    if (A.id === B.id) throw new Error('出发地和目的地不能相同');
    const roundTrip = !!params.roundTrip;
    const D = params.departDate, R = roundTrip ? params.returnDate : D;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(D || '')) throw new Error('请选择出发日期');
    if (roundTrip) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(R || '')) throw new Error('请选择返程日期');
      if (diffDays(D, R) < 1) throw new Error('返程日期必须晚于出发日期');
    }
    if (diffDays(TODAY, D) < 0) throw new Error('出发日期不能早于今天');

    planSeq = 0;
    const q = { A: A, B: B, D: D, R: R, roundTrip: roundTrip, tripNights: roundTrip ? diffDays(D, R) : 0 };
    let plans = [];
    plans = plans.concat(buildDirect(q), buildConnecting(q), buildStopovers(q), buildBoomerangs(q), buildOpenJaws(q));
    if (params.showRisky) plans = plans.concat(buildThrowaways(q));

    const seen = {};
    plans = plans.filter(function (p) {
      const key = p.type + '|' + p.legs.filter(function (l) { return l.kind === 'flight'; })
        .map(function (l) { return l.flight.flightNo + '@' + l.flight.date; }).join('|');
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });

    if (plans.length) {
      const prices = plans.map(function (p) { return p.price; });
      const times = plans.map(function (p) { return p.inTransitMin; });
      const minP = Math.min.apply(null, prices), maxP = Math.max.apply(null, prices);
      const minT = Math.min.apply(null, times), maxT = Math.max.apply(null, times);
      plans.forEach(function (p) {
        const ps = maxP === minP ? 1 : (maxP - p.price) / (maxP - minP);
        const ts = maxT === minT ? 1 : (maxT - p.inTransitMin) / (maxT - minT);
        const es = Math.min(1, p.extraCities.length / 2);
        p.score = Math.round(100 * (0.55 * ps + 0.30 * ts + 0.15 * es));
        p.scoreParts = { price: Math.round(ps * 100), time: Math.round(ts * 100), extra: Math.round(es * 100) };
      });
    }

    const safe = plans.filter(function (p) { return !p.risk; });
    const directSafe = safe.filter(function (p) { return p.type === 'direct'; });
    function minBy(arr, fn) { return arr.length ? arr.reduce(function (a, b) { return fn(b) < fn(a) ? b : a; }) : null; }
    const baseline = directSafe.length ? minBy(directSafe, function (p) { return p.price; }) : (safe.length ? minBy(safe, function (p) { return p.price; }) : null);
    const highlights = {
      cheapest: minBy(safe, function (p) { return p.price; }),
      fastest: minBy(safe, function (p) { return p.inTransitMin; }),
      bestValue: minBy(safe, function (p) { return -p.score; })
    };

    return {
      query: { from: A.id, to: B.id, roundTrip: roundTrip, departDate: D, returnDate: roundTrip ? R : null, tripNights: q.tripNights, showRisky: !!params.showRisky },
      plans: plans, baseline: baseline, highlights: highlights, today: TODAY
    };
  }

  global.RoamFlyEngine = {
    search: search,
    getFlights: getFlights,
    hasDirect: hasDirect,
    flightFee: flightFee,
    haversine: haversine,
    fmtDur: fmtDur,
    fmtTime: fmtTime,
    fmtDateMD: fmtDateMD,
    addDays: addDays,
    diffDays: diffDays,
    TODAY: TODAY
  };
})(typeof window !== 'undefined' ? window : globalThis);
