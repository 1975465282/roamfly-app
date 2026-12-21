import { addDays, CITIES, flightFee, getGroundNear, getStopHubs, groundInfo, type FlightOffer, type Plan, type PlanLeg, type Query } from './cities'
import { STATIC_DEMO } from './staticMode'

export type FlightApiResponse = { ok: boolean; source?: string; items?: FlightOffer[]; error?: string }
export type Poi = {
  id: string; name: string; category: string; description: string; address: string; lat: number; lng: number;
  level: string; ticketInfo: string; freeStatus: string; mainPic: string; jumpUrl: string; listRank: string;
}
export type PoiApiResponse = { ok: boolean; source?: string; items?: Poi[]; error?: string }
export type Hotel = {
  name: string; price: number | null; rate: string; star: string; brand: string; address: string; lat: number; lng: number; near: string; jumpUrl: string;
}
export type HotelApiResponse = { ok: boolean; source?: string; items?: Hotel[]; error?: string }

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  if (STATIC_DEMO) throw new Error('静态演示模式：实时接口未连接')
  const r = await fetch(url, { signal })
  let j: T
  try { j = await r.json() as T } catch { throw new Error('接口返回异常') }
  return j
}

export function fetchFlights(origin: string, destination: string, date: string, signal?: AbortSignal, journeyType: 'all' | '1' | '2' = 'all') {
  const jt = journeyType === 'all' ? '' : `&journeyType=${journeyType}`
  const u = `/api/flyai/flights?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&date=${encodeURIComponent(date)}${jt}&sortType=3`
  return getJson<FlightApiResponse>(u, signal)
}
export function fetchPois(city: string, signal?: AbortSignal) {
  return getJson<PoiApiResponse>(`/api/flyai/pois?city=${encodeURIComponent(city)}`, signal)
}
export function fetchAnywhere(origin: string, date: string, signal?: AbortSignal) {
  return getJson<FlightApiResponse>(`/api/flyai/anywhere?origin=${encodeURIComponent(origin)}&date=${encodeURIComponent(date)}&sortType=3`, signal)
}
export function fetchHotels(city: string, checkIn: string, checkOut: string, signal?: AbortSignal) {
  return getJson<HotelApiResponse>(`/api/flyai/hotels?city=${encodeURIComponent(city)}&checkIn=${checkIn}&checkOut=${checkOut}`, signal)
}

type LegSpec = { key: string; from: string; to: string; date: string }
type OfferMode = 'direct' | 'connecting' | 'any'
type DraftLeg = { kind: 'flight'; spec: LegSpec; mode: OfferMode } | { kind: 'ground'; from: string; to: string }
type Draft = { type: string; typeLabel: string; title: string; legs: DraftLeg[]; requireConnecting?: boolean; dynamicTitle?: boolean }

function legKey(from: string, to: string, date: string) { return `${from}>${to}@${date}` }
function fleg(from: string, to: string, date: string, mode: OfferMode): DraftLeg { return { kind: 'flight', spec: { key: legKey(from, to, date), from, to, date }, mode } }

function groundCandidates(id: string, exclude: string[]): string[] {
  return getGroundNear(id)
    .filter(c => c !== id && !exclude.includes(c))
    .sort((a, b) => Number(CITIES[b].hub) - Number(CITIES[a].hub) || groundInfo(id, a).minutes - groundInfo(id, b).minutes)
}

function buildDrafts(q: Query): Draft[] {
  const A = q.from, B = q.to, rt = q.trip === 'round', drafts: Draft[] = []
  const mainLegs = rt
    ? [fleg(A, B, q.depart, 'direct'), fleg(B, A, q.ret, 'direct')]
    : [fleg(A, B, q.depart, 'direct')]
  drafts.push({ type: 'direct', typeLabel: 'Direct', title: rt ? `直飞往返 · ${CITIES[A].name} ⇄ ${CITIES[B].name}` : `直飞 · ${CITIES[A].name} → ${CITIES[B].name}`, legs: mainLegs })

  // Connecting itinerary (FlyAI 中转): prefer an itinerary with a real transfer; fall back to direct on one leg if needed.
  const connLegs = rt
    ? [fleg(A, B, q.depart, 'connecting'), fleg(B, A, q.ret, 'connecting')]
    : [fleg(A, B, q.depart, 'connecting')]
  drafts.push({ type: 'connecting', typeLabel: 'Connecting', title: '中转', legs: connLegs, requireConnecting: true, dynamicTitle: true })

  if (rt) {
    const C = getStopHubs(B).find(c => c !== A && c !== B)
    if (C) drafts.push({ type: 'stopover', typeLabel: 'Stopover', title: `多玩一程 · 经停${CITIES[C].name} 2 晚`, legs: [fleg(A, C, q.depart, 'any'), fleg(C, B, addDays(q.depart, 2), 'any'), fleg(B, A, q.ret, 'any')] })
    const G = groundCandidates(A, [B])[0]
    if (G) {
      const d2 = q.ret > q.depart ? q.ret : addDays(q.depart, 3)
      drafts.push({ type: 'boomerang', typeLabel: 'Boomerang', title: `回旋镖 · 玩${CITIES[B].name}，${CITIES[G].name}落地回${CITIES[A].name}`, legs: [fleg(A, B, q.depart, 'any'), fleg(B, G, d2, 'any'), { kind: 'ground', from: G, to: A }] })
    }
    const D = groundCandidates(B, [A])[0]
    if (D) drafts.push({ type: 'openjaw', typeLabel: 'Open-jaw', title: `开口程 · ${CITIES[B].name}进，${CITIES[D].name}出`, legs: [fleg(A, B, q.depart, 'any'), { kind: 'ground', from: B, to: D }, fleg(D, A, q.ret, 'any')] })
  }

  // Nearby-airport alternatives: depart from / arrive at a neighbouring city and take ground transport.
  const P = groundCandidates(A, [B])[0]
  if (P) {
    const legs: DraftLeg[] = rt
      ? [{ kind: 'ground', from: A, to: P }, fleg(P, B, q.depart, 'any'), fleg(B, P, q.ret, 'any'), { kind: 'ground', from: P, to: A }]
      : [{ kind: 'ground', from: A, to: P }, fleg(P, B, q.depart, 'any')]
    drafts.push({ type: 'nearby-dep', typeLabel: 'Nearby dep', title: `附近出发 · ${CITIES[P].name} ${P} 进出 + 地面到${CITIES[A].name}`, legs })
  }
  const Q = groundCandidates(B, [A])[0]
  if (Q) {
    const legs: DraftLeg[] = rt
      ? [fleg(A, Q, q.depart, 'any'), { kind: 'ground', from: Q, to: B }, fleg(B, Q, q.ret, 'any'), { kind: 'ground', from: Q, to: A }]
      : [fleg(A, Q, q.depart, 'any'), { kind: 'ground', from: Q, to: B }]
    drafts.push({ type: 'nearby-arr', typeLabel: 'Nearby arr', title: `飞附近 · ${CITIES[Q].name} ${Q} 进出 + 地面到${CITIES[B].name}`, legs })
  }
  return drafts
}

export type RealPlanResult = { plans: Plan[]; directOffers: FlightOffer[]; missing: string[] }

export async function buildRealPlans(q: Query, signal?: AbortSignal): Promise<RealPlanResult> {
  const drafts = buildDrafts(q)
  const specs = new Map<string, LegSpec>()
  drafts.forEach(d => d.legs.forEach(l => { if (l.kind === 'flight' && !specs.has(l.spec.key)) specs.set(l.spec.key, l.spec) }))
  const results = new Map<string, FlightOffer[]>()
  const missing: string[] = []
  async function fetchSpec(spec: LegSpec, journeyType: 'all' | '1' | '2' = 'all'): Promise<FlightOffer[]> {
    let items: FlightOffer[] = []
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const j = await fetchFlights(CITIES[spec.from].name, CITIES[spec.to].name, spec.date, signal, journeyType)
        items = (j.items || []).filter(x => x.price > 0 && x.flightNo).sort((a, b) => a.price - b.price || a.duration - b.duration)
        if (items.length) break
      } catch { /* retry once */ }
      if (attempt === 0) await new Promise(r => setTimeout(r, 450))
    }
    return items
  }
  await Promise.all(Array.from(specs.values()).map(async spec => { results.set(spec.key, await fetchSpec(spec)) }))

  // If FlyAI's combined list (top 10 by price) contains only connecting itineraries for a main leg,
  // ask for direct-only once so the Direct benchmark is not lost.
  const mainSpecs: LegSpec[] = [
    { key: legKey(q.from, q.to, q.depart), from: q.from, to: q.to, date: q.depart },
    ...(q.trip === 'round' ? [{ key: legKey(q.to, q.from, q.ret), from: q.to, to: q.from, date: q.ret }] : []),
  ]
  for (const spec of mainSpecs) {
    const have = results.get(spec.key) || []
    if (!have.some(x => x.stops === 0)) {
      const directOnly = (await fetchSpec(spec, '1')).filter(x => x.stops === 0)
      if (directOnly.length) {
        const merged = [...have, ...directOnly].sort((a, b) => a.price - b.price)
        results.set(spec.key, merged)
      }
    }
  }

  function pickOffer(items: FlightOffer[], mode: OfferMode): FlightOffer | null {
    if (!items.length) return null
    if (mode === 'direct') return items.find(x => x.stops === 0) || null
    if (mode === 'connecting') return items.find(x => x.stops > 0) || items[0]
    return items[0]
  }

  const plans: Plan[] = []
  drafts.forEach(d => {
    const legs: PlanLeg[] = []
    let ok = true
    let hasConnecting = false
    for (const l of d.legs) {
      if (l.kind === 'ground') { legs.push({ kind: 'ground', from: l.from, to: l.to, ...groundInfo(l.from, l.to) }) }
      else {
        const offer = pickOffer(results.get(l.spec.key) || [], l.mode)
        if (!offer) { ok = false; missing.push(`${CITIES[l.spec.from].name}→${CITIES[l.spec.to].name} ${l.spec.date}`); break }
        if (offer.stops > 0) hasConnecting = true
        legs.push({ kind: 'flight', from: l.spec.from, to: l.spec.to, date: l.spec.date, offer })
      }
    }
    if (!ok) return
    if (d.requireConnecting && !hasConnecting) return
    let airfare = 0, fees = 0, ground = 0, minutes = 0
    legs.forEach(l => {
      if (l.kind === 'flight') { airfare += l.offer.price; fees += flightFee(l.from, l.to).total; minutes += l.offer.duration }
      else { ground += l.cost; minutes += l.minutes }
    })
    let title = d.title
    if (d.dynamicTitle) {
      const transfers = Array.from(new Set(legs.flatMap(l => l.kind === 'flight' ? (l.offer.transfer || []) : [])))
      title = transfers.length ? `中转 · 经${transfers.join(' / ')}` : '中转组合'
    }
    plans.push({ type: d.type, typeLabel: d.typeLabel, title, legs, airfare, fees, ground, total: airfare + fees + ground, minutes, real: true })
  })
  plans.sort((a, b) => a.total - b.total)
  const directKey = legKey(q.from, q.to, q.depart)
  return { plans, directOffers: results.get(directKey) || [], missing }
}
