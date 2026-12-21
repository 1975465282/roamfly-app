import { AIRPORTS, AIRPORT_BY_ID, GROUND_LINKS, type Airport } from './airports'

export type City = Airport & { cn: boolean }

// Full coverage: 396 city / airport codes (199 mainland China, 4 HK/Macau/Taiwan, 193 international).
export const CITIES: Record<string, City> = Object.fromEntries(
  AIRPORTS.map(a => [a.id, { ...a, cn: a.region === '中国大陆' }]),
)

export const CITY_ORDER = AIRPORTS.map(a => a.id)

const groundMap: Record<string, string[]> = {}
GROUND_LINKS.forEach(l => {
  if (!CITIES[l.a] || !CITIES[l.b]) return
  ;(groundMap[l.a] ||= []).push(l.b)
  ;(groundMap[l.b] ||= []).push(l.a)
})

export function getGroundNear(id: string): string[] {
  const c = CITIES[id]
  if (!c) return []
  const linked = groundMap[id] || []
  if (linked.length) return linked.slice().sort((a, b) => (groundInfo(id, a).minutes - groundInfo(id, b).minutes))
  return AIRPORTS
    .filter(a => a.id !== id && (a.region === c.region || (c.cn && a.cn)) && distKm(id, a.id) < 1200)
    .sort((a, b) => distKm(id, a.id) - distKm(id, b.id))
    .slice(0, 2).map(a => a.id)
}

export function getStopHubs(id: string): string[] {
  const c = CITIES[id]
  if (!c) return []
  const same = AIRPORTS.filter(a => a.hub && a.id !== id && a.region === c.region).sort((a, b) => distKm(id, a.id) - distKm(id, b.id)).map(a => a.id)
  const other = AIRPORTS.filter(a => a.hub && a.id !== id && a.region !== c.region).sort((a, b) => distKm(id, a.id) - distKm(id, b.id)).map(a => a.id)
  return same.concat(other).slice(0, 3)
}

export type Trip = 'round' | 'oneway'
export type Query = { from: string; to: string; trip: Trip; depart: string; ret: string }

export type FlightSegment = {
  airline: string
  flightNo: string
  depAirport: string
  arrAirport: string
  depCode: string
  arrCode: string
  depTime: string
  arrTime: string
  duration: number
  seatClass: string
}

export type FlightOffer = {
  price: number
  airline: string
  flightNo: string
  depAirport: string
  arrAirport: string
  depCode: string
  arrCode: string
  depTime: string
  arrTime: string
  duration: number
  tags: string[]
  jumpUrl: string
  seatClass: string
  stops: number
  journeyType?: string
  transfer?: string[]
  segments?: FlightSegment[]
  depCityName?: string
  arrCityName?: string
  arrCityCode?: string
}

export type FlightLeg = { kind: 'flight'; from: string; to: string; date: string; offer: FlightOffer }
export type GroundLeg = { kind: 'ground'; from: string; to: string; cost: number; minutes: number; mode: string }
export type PlanLeg = FlightLeg | GroundLeg
export type Plan = {
  type: string
  typeLabel: string
  title: string
  legs: PlanLeg[]
  total: number
  airfare: number
  fees: number
  ground: number
  minutes: number
  real: boolean
}

export function pad(n: number) { return (n < 10 ? '0' : '') + n }
export function dateStr(d: Date) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }
export function todayStr() { return dateStr(new Date()) }
export function addDays(s: string, n: number) { const p = s.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return dateStr(d) }
export function cnDate(s: string) { if (!s) return ''; const p = s.split('-').map(Number); return p[1] + '月' + p[2] + '日' }
export function fmt(n: number) { return '¥' + Math.round(n).toLocaleString('en-US') }
export function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }

export function distKm(a: string, b: string) {
  const A = CITIES[a], B = CITIES[b], R = 6371, toRad = Math.PI / 180
  const dLat = (B.lat - A.lat) * toRad, dLng = (B.lng - A.lng) * toRad
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * toRad) * Math.cos(B.lat * toRad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}
export function isDomestic(a: string, b: string) { return CITIES[a].cn && CITIES[b].cn }
export function flightMinutes(a: string, b: string) { const km = distKm(a, b); return Math.round(45 + km / 11 + (km > 1500 ? 30 : 0)) }
export function durText(min: number) { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h}h ${m}m` : `${m}m` }
export function groundInfo(a: string, b: string) {
  const link = GROUND_LINKS.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a))
  if (link) return { mode: link.mode, cost: link.cost, minutes: link.minutes }
  const km = distKm(a, b)
  return { mode: km <= 500 ? '高铁' : km <= 1500 ? '高铁/巴士' : '巴士/渡轮', cost: Math.max(60, Math.round((50 + km * 0.28) / 10) * 10), minutes: Math.round(25 + km / 90 * 60) }
}

// ---------- fallback sample pricing (used only when FlyAI is unavailable) ----------
export function flightFee(a: string, b: string) {
  const km = distKm(a, b)
  if (isDomestic(a, b)) { const fuel = km <= 800 ? 80 : 150; return { airport: 50, fuel, total: 50 + fuel } }
  const f = km <= 1500 ? 150 : km <= 3500 ? 300 : km <= 7000 ? 500 : 700
  return { airport: 90, fuel: f, total: 90 + f }
}
export function oneWayFare(a: string, b: string) {
  const km = distKm(a, b), base = (120 + km * 0.35) * (isDomestic(a, b) ? 1 : 1.35)
  const key = [a, b].sort().join('-'), factor = 0.86 + (hash(key) % 26) / 100
  return Math.max(260, Math.round(base * factor / 10) * 10)
}
function sampleOffer(a: string, b: string, fare: number): FlightOffer {
  const mins = flightMinutes(a, b)
  return {
    price: fare, airline: '示例航空', flightNo: 'SAMPLE', depAirport: `${CITIES[a].name}机场`, arrAirport: `${CITIES[b].name}机场`, depCode: a, arrCode: b,
    depTime: `${pad(8 + hash(a + b) % 8)}:00`, arrTime: '', duration: mins, tags: ['示例'], jumpUrl: '', seatClass: '经济舱', stops: 0,
  }
}
function sampleFlightLeg(from: string, to: string, fare: number): FlightLeg {
  return { kind: 'flight', from, to, date: '', offer: sampleOffer(from, to, fare) }
}
function sampleGroundLeg(from: string, to: string): GroundLeg { return { kind: 'ground', from, to, ...groundInfo(from, to) } }

export function buildSamplePlans(q: Query): Plan[] {
  const A = q.from, B = q.to, rt = q.trip === 'round', plans: Plan[] = []
  const make = (type: string, typeLabel: string, title: string, legs: PlanLeg[]): Plan => {
    let airfare = 0, fees = 0, ground = 0, minutes = 0
    legs.forEach(l => {
      if (l.kind === 'flight') { airfare += l.offer.price; fees += flightFee(l.from, l.to).total; minutes += l.offer.duration }
      else { ground += l.cost; minutes += l.minutes }
    })
    return { type, typeLabel, title, legs, airfare, fees, ground, total: airfare + fees + ground, minutes, real: false }
  }
  if (rt) {
    plans.push(make('direct', 'Direct', `直飞往返 · ${CITIES[A].name} ⇄ ${CITIES[B].name}`, [sampleFlightLeg(A, B, oneWayFare(A, B)), sampleFlightLeg(B, A, oneWayFare(B, A))]))
  } else {
    plans.push(make('direct', 'Direct', `直飞 · ${CITIES[A].name} → ${CITIES[B].name}`, [sampleFlightLeg(A, B, oneWayFare(A, B))]))
    const H = getStopHubs(B).filter(c => c !== A && c !== B)[0]
    if (H) plans.push(make('connecting', 'Connecting', `中转 · 经${CITIES[H].name}`, [sampleFlightLeg(A, H, Math.round(oneWayFare(A, H) * 0.92 / 10) * 10), sampleFlightLeg(H, B, Math.round(oneWayFare(H, B) * 0.92 / 10) * 10)]))
  }
  if (rt) {
    const C = getStopHubs(B).filter(c => c !== A && c !== B)[0]
    if (C) plans.push(make('stopover', 'Stopover', `多玩一程 · 经停${CITIES[C].name} 2 晚`, [sampleFlightLeg(A, C, Math.round(oneWayFare(A, C) * 0.86 / 10) * 10), sampleFlightLeg(C, B, Math.round(oneWayFare(C, B) * 0.86 / 10) * 10), sampleFlightLeg(B, A, Math.round(oneWayFare(B, A) * 0.86 / 10) * 10)]))
    const G = getGroundNear(A).filter(c => c !== B && c !== A)[0]
    if (G) plans.push(make('boomerang', 'Boomerang', `回旋镖 · 玩${CITIES[B].name}，${CITIES[G].name}落地回${CITIES[A].name}`, [sampleFlightLeg(A, B, oneWayFare(A, B)), sampleFlightLeg(B, G, oneWayFare(B, G)), sampleGroundLeg(G, A)]))
    const D = getGroundNear(B).filter(c => c !== A && c !== B)[0]
    if (D) plans.push(make('openjaw', 'Open-jaw', `开口程 · ${CITIES[B].name}进，${CITIES[D].name}出`, [sampleFlightLeg(A, B, oneWayFare(A, B)), sampleGroundLeg(B, D), sampleFlightLeg(D, A, oneWayFare(D, A))]))
  }
  plans.sort((x, y) => x.total - y.total)
  return plans
}
