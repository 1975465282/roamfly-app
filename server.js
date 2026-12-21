/* 绕飞 RoamFly · 本地静态服务器 + 12306 高铁实时票价代理
 * 运行：node server.js  →  http://localhost:8080
 * 说明：12306 查询接口无需登录即可查余票与票价；本服务只做只读查询、内存缓存与同源代理，不涉及下单。
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

require('./cities-extra.js');
require('./data.js');
const DATA = globalThis.RoamFlyData;

const PORT = Number(process.env.PORT || 8080);
const ROOT = __dirname;
const STATIC_ROOT = path.join(__dirname, 'app', 'dist');
const FLYAI_BUNDLE = path.join(__dirname, 'app', 'node_modules', '@fly-ai', 'flyai-cli', 'dist', 'flyai-bundle.cjs');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.md': 'text/plain; charset=utf-8'
};

// ---------- 日期工具 ----------
function pad(n) { return (n < 10 ? '0' : '') + n; }
function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function addDays(dateStr, n) { const p = dateStr.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return fmtDate(d); }
function todayStr() { return fmtDate(new Date()); }

// ---------- 12306 ----------
let stationList = null;
let stationByCode = null;
let stationTime = 0;
let cookieJar = '';
let cookieTime = 0;
const trainCache = new Map();

async function getStations() {
  if (stationList && Date.now() - stationTime < 24 * 3600 * 1000) return stationList;
  const r = await fetch('https://kyfw.12306.cn/otn/resources/js/framework/station_name.js', { headers: { 'User-Agent': UA } });
  const txt = await r.text();
  const a = txt.indexOf("'"), b = txt.lastIndexOf("'");
  const body = txt.slice(a + 1, b);
  const list = body.split('@').filter(Boolean).map(function (s) {
    const p = s.split('|');
    return { short: p[0], name: p[1], code: p[2], pinyin: p[3] };
  }).filter(function (s) { return s.name && s.code; });
  stationList = list;
  stationByCode = {};
  list.forEach(function (s) { stationByCode[s.code] = s.name; });
  stationTime = Date.now();
  return list;
}

async function pickStation(cityId) {
  const c = DATA.cityMap[cityId];
  if (!c) return null;
  if (DATA.railCodes && DATA.railCodes[cityId]) return DATA.railCodes[cityId];
  const list = await getStations();
  const cands = list.filter(function (s) { return s.name.indexOf(c.name) === 0; });
  if (!cands.length) return null;
  function score(s) {
    const suffix = s.name.slice(c.name.length);
    if (suffix === '') return 5;
    if (suffix === '虹桥') return 6;
    if (suffix === '南' || suffix === '东') return 4;
    if (suffix === '北') return 3;
    if (suffix === '西') return 2;
    if (suffix === '机场' || suffix === '机场北') return 0;
    return 1;
  }
  cands.sort(function (a, b) { return score(b) - score(a); });
  return cands[0].code;
}

async function ensureCookies(force) {
  if (!force && cookieJar && Date.now() - cookieTime < 5 * 60 * 1000) return cookieJar;
  const r = await fetch('https://kyfw.12306.cn/otn/leftTicket/init', { headers: { 'User-Agent': UA } });
  const arr = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : [];
  cookieJar = arr.map(function (c) { return c.split(';')[0]; }).join('; ');
  cookieTime = Date.now();
  return cookieJar;
}

function parseTrainRow(row, cityFrom, cityTo) {
  const f = row.split('|');
  if (f.length < 40) return null;
  const trainNo = f[3];
  if (!/^[GDC]/.test(trainNo)) return null;
  const prices = {};
  const re = /([0-9A-Z])(\d{4})(\d{5})/g;
  let m;
  while ((m = re.exec(f[39]))) {
    const code = m[1], price = Number(m[2]);
    if (!(code in prices) && price > 0) prices[code] = price;
  }
  const second = prices.O != null ? prices.O : null;
  const first = prices.M != null ? prices.M : null;
  const business = prices['9'] != null ? prices['9'] : (prices.A9 != null ? prices.A9 : null);
  if (second == null && first == null) return null;
  return {
    trainNo: trainNo,
    trainType: trainNo[0] === 'G' ? '高铁' : trainNo[0] === 'D' ? '动车' : '城际',
    fromStation: (stationByCode && stationByCode[f[6]]) || cityFrom,
    toStation: (stationByCode && stationByCode[f[7]]) || cityTo,
    departTime: f[8], arriveTime: f[9], duration: f[10],
    secondClass: second, firstClass: first, businessClass: business,
    priceFrom: Math.min.apply(null, [second, first, business].filter(function (x) { return x != null; }))
  };
}

async function queryTrains(fromId, toId, date) {
  await getStations();
  const fromCode = await pickStation(fromId);
  const toCode = await pickStation(toId);
  if (!fromCode || !toCode) return { error: 'NO_STATION', message: '没有找到对应的 12306 车站' };
  const cacheKey = fromId + '>' + toId + '@' + date;
  const cached = trainCache.get(cacheKey);
  if (cached && Date.now() - cached.time < 2 * 60 * 1000) return cached.value;

  let rows = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const cookies = await ensureCookies(attempt > 0);
    const u = 'https://kyfw.12306.cn/otn/leftTicket/query?leftTicketDTO.train_date=' + encodeURIComponent(date) +
      '&leftTicketDTO.from_station=' + fromCode + '&leftTicketDTO.to_station=' + toCode + '&purpose_codes=ADULT';
    let text = '';
    try {
      const r = await fetch(u, {
        headers: {
          'User-Agent': UA, 'Referer': 'https://kyfw.12306.cn/otn/leftTicket/init',
          'Cookie': cookies, 'Accept': 'application/json, text/javascript, */*; q=0.01'
        }
      });
      text = await r.text();
    } catch (e) { continue; }
    try {
      const j = JSON.parse(text);
      if (j && j.data && Array.isArray(j.data.result)) { rows = j.data.result; break; }
    } catch (e) { /* 非 JSON：可能是预售期外或风控页，重试一次 */ }
  }
  if (rows == null) return { error: 'UPSTREAM', message: '12306 返回异常（可能超出预售期或请求被限制）' };

  const cityFrom = DATA.cityMap[fromId].name, cityTo = DATA.cityMap[toId].name;
  let trains = rows.map(function (r) { return parseTrainRow(r, cityFrom, cityTo); }).filter(Boolean);
  trains.sort(function (a, b) { return a.departTime.localeCompare(b.departTime); });
  if (trains.length > 24) trains = trains.slice(0, 24);
  const value = {
    ok: true, from: { id: fromId, name: cityFrom, station: (stationByCode && stationByCode[fromCode]) || cityFrom },
    to: { id: toId, name: cityTo, station: (stationByCode && stationByCode[toCode]) || cityTo },
    date: date, trains: trains, source: '12306', fetchedAt: new Date().toISOString(),
    note: '票价为 12306 查询到的二等座 / 一等座价格；高铁无 机建燃油。'
  };
  trainCache.set(cacheKey, { time: Date.now(), value: value });
  return value;
}

async function handleTrains(urlObj, res) {
  const from = (urlObj.searchParams.get('from') || '').toUpperCase();
  const to = (urlObj.searchParams.get('to') || '').toUpperCase();
  const date = urlObj.searchParams.get('date') || '';
  function send(status, obj) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(obj));
  }
  const A = DATA.cityMap[from], B = DATA.cityMap[to];
  if (!A || !B) return send(400, { error: 'BAD_CITY', message: '城市代码无效' });
  if (A.id === B.id) return send(400, { error: 'SAME_CITY', message: '出发地和目的地不能相同' });
  if (A.region !== '中国大陆' || B.region !== '中国大陆') return send(400, { error: 'NO_RAIL', message: '高铁实时票价仅支持中国内地城市' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(400, { error: 'BAD_DATE', message: '日期格式应为 YYYY-MM-DD' });
  const today = todayStr();
  const maxDate = addDays(today, 14);
  if (date < today) return send(400, { error: 'PAST_DATE', message: '出发日期不能早于今天' });
  if (date > maxDate) return send(400, { error: 'OUT_OF_WINDOW', message: '12306 目前只开售 15 天内车票；最近可查日期为 ' + maxDate, maxDate: maxDate, today: today });
  try {
    const result = await queryTrains(from, to, date);
    if (result.error) return send(result.error === 'UPSTREAM' ? 502 : 404, result);
    return send(200, result);
  } catch (e) {
    return send(502, { error: 'UPSTREAM', message: '查询 12306 失败：' + (e && e.message ? e.message : '未知错误') });
  }
}

// ---------- 天气（Open-Meteo，无需 key） ----------
const weatherCache = new Map();
async function handleWeather(urlObj, res) {
  function send(status, obj) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(obj));
  }
  const cityId = (urlObj.searchParams.get('city') || '').toUpperCase();
  const c = DATA.cityMap[cityId];
  if (!c) return send(400, { error: 'BAD_CITY', message: '城市代码无效' });
  const cached = weatherCache.get(cityId);
  if (cached && Date.now() - cached.time < 30 * 60 * 1000) return send(200, cached.value);
  const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lng +
    '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5';
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA } });
    const j = await r.json();
    if (!j || !j.daily) return send(502, { error: 'UPSTREAM', message: '天气服务返回异常' });
    const value = {
      ok: true, city: c.id, name: c.name, current: j.current, daily: j.daily,
      source: 'Open-Meteo', fetchedAt: new Date().toISOString()
    };
    weatherCache.set(cityId, { time: Date.now(), value: value });
    return send(200, value);
  } catch (e) {
    return send(502, { error: 'UPSTREAM', message: '天气查询失败' });
  }
}

// ---------- 飞猪 FlyAI Skill（机票 / 景点 / 酒店，经本地 CLI 代理） ----------
const flyaiCache = new Map();

function loadFlyaiKey() {
  if (process.env.FLYAI_API_KEY && process.env.FLYAI_API_KEY.trim()) return process.env.FLYAI_API_KEY.trim();
  var keyFile = process.env.FLYAI_KEY_FILE || 'C:\\Users\\CF\\Desktop\\1.txt';
  try { return fs.readFileSync(keyFile, 'utf8').trim(); } catch (e) { return ''; }
}

function extractJson(text) {
  var start = text.indexOf('{');
  if (start < 0) return null;
  var depth = 0, inStr = false, esc = false, end = -1;
  for (var i = start; i < text.length; i++) {
    var c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  if (end < 0) return null;
  try { return JSON.parse(text.slice(start, end)); } catch (e) { return null; }
}

var flyaiActive = 0;
var flyaiQueue = [];

function runFlyai(args, timeoutMs) {
  return new Promise(function (resolve, reject) {
    flyaiQueue.push({ args: args, timeoutMs: timeoutMs, resolve: resolve, reject: reject });
    pumpFlyai();
  });
}

function pumpFlyai() {
  if (flyaiActive >= 2) return;
  var job = flyaiQueue.shift();
  if (!job) return;
  flyaiActive++;
  runFlyaiNow(job.args, job.timeoutMs).then(job.resolve, job.reject).finally(function () { flyaiActive--; pumpFlyai(); });
}

function runFlyaiNow(args, timeoutMs) {
  return new Promise(function (resolve, reject) {
    var key = loadFlyaiKey();
    if (!key) { reject(new Error('未找到 FlyAI API key')); return; }
    var p = spawn(process.execPath, [FLYAI_BUNDLE].concat(args), {
      env: Object.assign({}, process.env, { FLYAI_API_KEY: key }), windowsHide: true
    });
    var out = '', err = '';
    var timer = setTimeout(function () { try { p.kill(); } catch (e) { /* ignore */ } reject(new Error('FlyAI 查询超时')); }, timeoutMs || 30000);
    p.stdout.on('data', function (d) { out += d; });
    p.stderr.on('data', function (d) { err += d; });
    p.on('error', function (e) { clearTimeout(timer); reject(e); });
    p.on('close', function () {
      clearTimeout(timer);
      var j = extractJson(out);
      if (j) resolve(j); else reject(new Error('FlyAI 返回异常' + (err ? '：' + err.slice(0, 120) : '')));
    });
  });
}

async function cachedFlyai(key, ttlMs, fn) {
  var hit = flyaiCache.get(key);
  if (hit && Date.now() - hit.time < ttlMs) return hit.value;
  var value = await fn();
  // Never cache an empty flight/POI/hotel list: an empty result is usually transient upstream behaviour.
  if (!(value && Array.isArray(value.items) && value.items.length === 0)) flyaiCache.set(key, { time: Date.now(), value: value });
  return value;
}

function normalizeFlights(j) {
  var list = (j && j.data && j.data.itemList) || [];
  return list.map(function (it) {
    var jy = (it.journeys && it.journeys[0]) || {};
    var segs = jy.segments || [];
    var seg = segs[0] || {};
    var last = segs[segs.length - 1] || seg;
    var price = Number(it.ticketPrice);
    var segments = segs.map(function (s) {
      return {
        airline: s.marketingTransportName || '', flightNo: s.marketingTransportNo || '',
        depAirport: s.depStationName || '', arrAirport: s.arrStationName || '', depCode: s.depStationCode || '', arrCode: s.arrStationCode || '',
        depTime: s.depDateTime || '', arrTime: s.arrDateTime || '', duration: Number(s.duration || 0), seatClass: s.seatClassName || ''
      };
    });
    var airlines = [];
    segments.forEach(function (s) { if (s.airline && airlines.indexOf(s.airline) < 0) airlines.push(s.airline); });
    var transfers = [];
    for (var k = 1; k < segs.length; k++) { var mid = segs[k].depStationName || segs[k - 1].arrStationName; if (mid && transfers.indexOf(mid) < 0) transfers.push(mid); }
    return {
      price: isFinite(price) ? price : null, airline: airlines.join(' / '), flightNo: segments.map(function (s) { return s.flightNo; }).filter(Boolean).join(' + '),
      depAirport: seg.depStationName || '', arrAirport: last.arrStationName || '', depCode: seg.depStationCode || '', arrCode: last.arrStationCode || '',
      depTime: seg.depDateTime || '', arrTime: last.arrDateTime || '', duration: Number(it.totalDuration || jy.totalDuration || seg.duration || 0),
      tags: Array.isArray(it.tags) ? it.tags : [], jumpUrl: it.jumpUrl || '', seatClass: seg.seatClassName || '', stops: Math.max(0, segs.length - 1),
      journeyType: jy.journeyType || (segs.length > 1 ? '中转' : '直达'), transfer: transfers, segments: segments,
      depCityName: seg.depCityName || '', arrCityName: last.arrCityName || '', arrCityCode: last.arrCityCode || ''
    };
  }).filter(function (x) { return x.price != null && x.flightNo; });
}

function normalizePois(j) {
  var list = (j && j.data && j.data.itemList) || [];
  return list.map(function (it) {
    var ticket = it.ticketInfo;
    if (ticket && typeof ticket === 'object') ticket = [ticket.ticketName, ticket.price].filter(Boolean).join(' ');
    if (!ticket) ticket = '';
    return {
      id: String(it.id || it.name), name: it.name || '', category: it.category || '', description: it.description || '', address: it.address || '',
      lat: Number(it.latitude), lng: Number(it.longitude), level: it.poiLevel || '', ticketInfo: String(ticket), freeStatus: it.freePoiStatus || '',
      mainPic: it.mainPic || '', jumpUrl: it.jumpUrl || '', listRank: it.listRank || ''
    };
  }).filter(function (x) { return x.name && isFinite(x.lat) && isFinite(x.lng); });
}

function normalizeHotels(j) {
  var list = (j && j.data && j.data.itemList) || [];
  return list.map(function (it) {
    var price = Number(String(it.price || '').replace(/[^\d.]/g, ''));
    return {
      name: it.name || '', price: isFinite(price) ? price : null, rate: it.rate || '', star: it.star || '', brand: it.brandName || '',
      address: it.address || '', lat: Number(it.latitude), lng: Number(it.longitude), near: it.interestsPoi || '', jumpUrl: it.detailUrl || ''
    };
  }).filter(function (x) { return x.name; });
}

function flyaiSend(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

async function handleFlyaiFlights(urlObj, res) {
  var origin = (urlObj.searchParams.get('origin') || '').trim();
  var destination = (urlObj.searchParams.get('destination') || '').trim();
  var date = (urlObj.searchParams.get('date') || '').trim();
  var jtParam = urlObj.searchParams.get('journeyType');
  var journeyType = (jtParam === '1' || jtParam === '2') ? jtParam : 'all';
  var sortType = urlObj.searchParams.get('sortType') || '3';
  if (!origin || !destination) return flyaiSend(res, 400, { ok: false, error: '缺少 origin / destination' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return flyaiSend(res, 400, { ok: false, error: '日期格式应为 YYYY-MM-DD' });
  var key = 'flight|' + origin + '|' + destination + '|' + date + '|' + journeyType + '|' + sortType;
  try {
    var value = await cachedFlyai(key, 3 * 60 * 1000, async function () {
      var items = [];
      for (var attempt = 0; attempt < 2; attempt++) {
        var args = ['search-flight', '--origin', origin, '--destination', destination, '--dep-date', date, '--sort-type', sortType];
        if (journeyType !== 'all') args.push('--journey-type', journeyType);
        var j = await runFlyai(args, 30000);
        items = normalizeFlights(j);
        if (items.length) break;
        await new Promise(function (r) { setTimeout(r, 450); });
      }
      return { ok: true, source: 'FlyAI', origin: origin, destination: destination, date: date, items: items, fetchedAt: new Date().toISOString() };
    });
    return flyaiSend(res, 200, value);
  } catch (e) {
    return flyaiSend(res, 502, { ok: false, error: (e && e.message) || 'FlyAI 机票查询失败' });
  }
}

// No-destination ("随便飞") search: FlyAI returns the cheapest destinations for an origin + date.
async function handleFlyaiAnywhere(urlObj, res) {
  var origin = (urlObj.searchParams.get('origin') || '').trim();
  var date = (urlObj.searchParams.get('date') || '').trim();
  var sortType = urlObj.searchParams.get('sortType') || '3';
  if (!origin) return flyaiSend(res, 400, { ok: false, error: '缺少 origin' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return flyaiSend(res, 400, { ok: false, error: '日期格式应为 YYYY-MM-DD' });
  var key = 'anywhere|' + origin + '|' + date + '|' + sortType;
  try {
    var value = await cachedFlyai(key, 3 * 60 * 1000, async function () {
      var items = [];
      for (var attempt = 0; attempt < 2; attempt++) {
        var j = await runFlyai(['search-flight', '--origin', origin, '--dep-date', date, '--sort-type', sortType], 30000);
        items = normalizeFlights(j);
        if (items.length) break;
        await new Promise(function (r) { setTimeout(r, 450); });
      }
      return { ok: true, source: 'FlyAI', origin: origin, date: date, items: items, fetchedAt: new Date().toISOString() };
    });
    return flyaiSend(res, 200, value);
  } catch (e) {
    return flyaiSend(res, 502, { ok: false, error: (e && e.message) || 'FlyAI 随便飞查询失败' });
  }
}

async function handleFlyaiPois(urlObj, res) {
  var city = (urlObj.searchParams.get('city') || '').trim();
  if (!city) return flyaiSend(res, 400, { ok: false, error: '缺少 city' });
  var key = 'poi|' + city;
  try {
    var value = await cachedFlyai(key, 30 * 60 * 1000, async function () {
      var j = await runFlyai(['search-poi', '--city-name', city], 30000);
      return { ok: true, source: 'FlyAI', city: city, items: normalizePois(j), fetchedAt: new Date().toISOString() };
    });
    return flyaiSend(res, 200, value);
  } catch (e) {
    return flyaiSend(res, 502, { ok: false, error: (e && e.message) || 'FlyAI 景点查询失败' });
  }
}

async function handleFlyaiHotels(urlObj, res) {
  var city = (urlObj.searchParams.get('city') || '').trim();
  var checkIn = (urlObj.searchParams.get('checkIn') || '').trim();
  var checkOut = (urlObj.searchParams.get('checkOut') || '').trim();
  if (!city) return flyaiSend(res, 400, { ok: false, error: '缺少 city' });
  var key = 'hotel|' + city + '|' + checkIn + '|' + checkOut;
  try {
    var value = await cachedFlyai(key, 10 * 60 * 1000, async function () {
      var args = ['search-hotel', '--dest-name', city, '--hotel-stars', '5', '--sort', 'price_asc'];
      if (/^\d{4}-\d{2}-\d{2}$/.test(checkIn) && /^\d{4}-\d{2}-\d{2}$/.test(checkOut)) { args.push('--check-in-date', checkIn, '--check-out-date', checkOut); }
      var j = await runFlyai(args, 30000);
      return { ok: true, source: 'FlyAI', city: city, items: normalizeHotels(j), fetchedAt: new Date().toISOString() };
    });
    return flyaiSend(res, 200, value);
  } catch (e) {
    return flyaiSend(res, 502, { ok: false, error: (e && e.message) || 'FlyAI 酒店查询失败' });
  }
}

// ---------- 静态文件 ----------
function serveStatic(urlObj, res) {
  let rel = decodeURIComponent(urlObj.pathname);
  if (rel === '/') rel = '/index.html';
  else if (rel.endsWith('/')) rel += 'index.html';
  const filePath = path.join(STATIC_ROOT, rel);
  if (!filePath.startsWith(STATIC_ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(filePath, function (err, buf) {
    if (err) {
      if (!path.extname(rel)) {
        fs.readFile(path.join(STATIC_ROOT, 'index.html'), function (err2, html) {
          if (err2) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
          res.end(html);
        });
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

const server = http.createServer(function (req, res) {
  const urlObj = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (urlObj.pathname === '/api/trains') { handleTrains(urlObj, res); return; }
  if (urlObj.pathname === '/api/weather') { handleWeather(urlObj, res); return; }
  if (urlObj.pathname === '/api/flyai/flights') { handleFlyaiFlights(urlObj, res); return; }
  if (urlObj.pathname === '/api/flyai/anywhere') { handleFlyaiAnywhere(urlObj, res); return; }
  if (urlObj.pathname === '/api/flyai/pois') { handleFlyaiPois(urlObj, res); return; }
  if (urlObj.pathname === '/api/flyai/hotels') { handleFlyaiHotels(urlObj, res); return; }
  if (urlObj.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, today: todayStr(), maxTrainDate: addDays(todayStr(), 14) }));
    return;
  }
  serveStatic(urlObj, res);
});

server.listen(PORT, function () {
  console.log('RoamFly 已启动：http://localhost:' + PORT);
  console.log('高铁实时价：GET /api/trains?from=SHA&to=PEK&date=' + addDays(todayStr(), 7));
});
