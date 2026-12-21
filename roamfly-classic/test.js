/* 绕飞 RoamFly · 引擎最小断言（node test.js） */
'use strict';
globalThis.window = globalThis;
require('./cities-extra.js');
require('./data.js');
require('./engine.js');
const assert = require('node:assert');
const E = globalThis.RoamFlyEngine;
const D = globalThis.RoamFlyData;

const today = E.TODAY;
const dep = E.addDays(today, 21);
const ret = E.addDays(dep, 5);

// 1. 默认往返：覆盖直飞/中转/多玩一程/回旋镖/开口程，且价格、时间、ID 合法
const res = E.search({ from: 'SHA', to: 'TYO', roundTrip: true, departDate: dep, returnDate: ret });
const types = new Set(res.plans.map(p => p.type));
for (const t of ['direct', 'connecting', 'stopover', 'boomerang', 'openjaw']) assert(types.has(t), '缺少玩法 ' + t);
assert.equal(new Set(res.plans.map(p => p.id)).size, res.plans.length, 'plan id 重复');
for (const p of res.plans) {
  assert(p.price > 0 && Number.isFinite(p.price), '价格异常 ' + p.id);
  assert(p.inTransitMin > 0, '在途时间异常 ' + p.id);
  assert(p.score >= 0 && p.score <= 100, '评分越界 ' + p.id);
  assert(p.risk === false, '默认不应出现高风险方案');
}
assert(res.highlights.cheapest && res.highlights.fastest && res.highlights.bestValue, '推荐位缺失');
assert(res.baseline && res.baseline.type === 'direct', '基准应为直飞往返');
assert(res.highlights.cheapest.price <= res.baseline.price, '最便宜不应贵于直飞');

// 2. 回旋镖：最后一段是地面接驳回出发地；总价=机票+地面；含多玩城市
const boom = res.plans.filter(p => p.type === 'boomerang');
assert(boom.length > 0, '应有回旋镖方案');
for (const p of boom) {
  const last = p.legs[p.legs.length - 1];
  assert.equal(last.kind, 'ground');
  assert.equal(last.to, 'SHA');
  assert.equal(p.price, p.airfare + p.groundCost + p.fees.total);
  assert.equal(p.extraCities.length, 1);
  assert(p.legs.filter(l => l.kind === 'flight' && !l.unused).length === 2, '回旋镖应实际乘坐两段航班');
}

// 2.1 机建燃油：每个方案都有费用拆分，合计 = 票面 + 机建 + 燃油 + 地面
for (const p of res.plans) {
  assert(p.fees && p.fees.total === p.fees.airport + p.fees.fuel, '费用拆分不闭合 ' + p.id);
  assert(p.fees.airport > 0 && p.fees.fuel > 0, '机建燃油应大于 0 ' + p.id);
  assert.equal(p.price, p.airfare + p.groundCost + p.fees.total, '总价应包含机建燃油 ' + p.id);
}
// 上海⇄东京：国际段机建 90/段，燃油估算 300/段，往返 2 段 → 780
assert.equal(res.plans.find(p => p.type === 'direct').fees.total, 780, '上海⇄东京直飞往返机建燃油应为 780');
// 国内段：上海→北京 1080km 左右，单程机建 50 + 燃油 150 = 200
const domestic = E.search({ from: 'SHA', to: 'PEK', roundTrip: false, departDate: dep });
assert.equal(domestic.plans.find(p => p.type === 'direct').fees.total, 200, '上海→北京单程机建燃油应为 200');

// 3. 多玩一程：包含停留城市住宿，且 B 地住宿 >= 1 晚
const stop = res.plans.filter(p => p.type === 'stopover');
assert(stop.length > 0, '应有多玩一程方案');
for (const p of stop) {
  const stays = p.legs.filter(l => l.kind === 'stay');
  assert(stays.length === 2, '多玩一程应有停留城市 + 目的地两段住宿');
  assert(stays.every(s => s.nights >= 1), '住宿晚数应 >= 1');
  assert(p.extraCities.length === 1 && p.extraCities[0] === stays[0].city);
}

// 4. 单程：不出现回旋镖/开口程；开启高风险后出现甩尾且不参与推荐位
const one = E.search({ from: 'SHA', to: 'TYO', roundTrip: false, departDate: dep, showRisky: true });
assert(!one.plans.some(p => p.type === 'boomerang' || p.type === 'openjaw'), '单程不应有回旋镖/开口程');
const throwaway = one.plans.filter(p => p.type === 'throwaway');
assert(throwaway.length > 0, '单程开启高风险后应有甩尾方案');
assert(throwaway.every(p => p.risk && p.price < one.baseline.price), '甩尾应为高风险且比基准便宜');
assert(one.highlights.cheapest.risk === false, '高风险方案不应进入推荐位');
assert(one.highlights.fastest.risk === false && one.highlights.bestValue.risk === false);

// 5. 同一查询可复现
const again = E.search({ from: 'SHA', to: 'TYO', roundTrip: true, departDate: dep, returnDate: ret });
assert.deepEqual(again.plans.map(p => [p.type, p.price, p.inTransitMin]), res.plans.map(p => [p.type, p.price, p.inTransitMin]));

// 6. 校验与兜底：同城、返程早于出发应报错；冷门长航线也应返回方案
assert.throws(() => E.search({ from: 'SHA', to: 'SHA', roundTrip: true, departDate: dep, returnDate: ret }));
assert.throws(() => E.search({ from: 'SHA', to: 'TYO', roundTrip: true, departDate: dep, returnDate: dep }));
const remote = E.search({ from: 'LXA', to: 'REK', roundTrip: true, departDate: dep, returnDate: ret });
assert(remote.plans.length > 0, '冷门航线应有兜底方案');
assert(remote.plans.some(p => p.type === 'connecting'), '无直飞时应有中转方案');

console.log('OK · 断言全部通过');
console.log('城市数:', D.cities.length, '| 地面接驳:', D.groundLinks.length, '| 航司:', D.airlines.length);
console.log('默认查询 SHA→TYO:', res.plans.length, '条方案 →', res.plans.map(p => p.typeLabel + ' ' + p.price).join(' / '));
console.log('推荐位:', res.highlights.cheapest.typeLabel, res.highlights.cheapest.price, '|', res.highlights.fastest.typeLabel, res.highlights.fastest.price, '|', res.highlights.bestValue.typeLabel, res.highlights.bestValue.price);
console.log('冷门兜底 LXA→REK:', remote.plans.map(p => p.typeLabel + ' ' + p.price).join(' / '));
