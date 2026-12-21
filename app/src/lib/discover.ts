import { AIRPORTS, AIRPORT_BY_ID } from './airports'
import { CITIES, flightFee, type FlightOffer } from './cities'
import { fetchAnywhere, fetchFlights } from './flyai'

export type DiscoverTheme = {
  id: string
  label: string
  blurb: string
  kind: 'cheapest' | 'random' | 'candidates'
  candidates?: string[]
}

export const DISCOVER_THEMES: DiscoverTheme[] = [
  { id: 'price', label: '价格优先', blurb: '从你的出发地，直接查 FlyAI 当天最便宜的一批目的地。', kind: 'cheapest' },
  { id: 'random', label: '随机目的地', blurb: '从当天有票、价格友好的一批目的地里随机抽一个。', kind: 'random' },
  { id: 'snow', label: '雪景优先', blurb: '哈尔滨、长春、长白山、阿勒泰、漠河、札幌等冰雪目的地。', kind: 'candidates', candidates: ['HRB', 'CGQ', 'SHE', 'URC', 'AAT', 'NBS', 'CTS', 'OHE'] },
  { id: 'resort', label: '度假优先', blurb: '三亚、海口、丽江、大理、巴厘岛、普吉、冲绳等慢节奏目的地。', kind: 'candidates', candidates: ['SYX', 'HAK', 'XMN', 'LJG', 'DLU', 'DPS', 'HKT', 'OKA'] },
  { id: 'food', label: '美食优先', blurb: '成都、重庆、西安、广州、长沙、武汉、洛阳，为吃出发。', kind: 'candidates', candidates: ['CTU', 'CKG', 'XIY', 'CAN', 'CSX', 'WUH', 'LYA'] },
  { id: 'island', label: '海岛海滨', blurb: '三亚、厦门、北海、珠海、海口、巴厘岛、普吉、冲绳。', kind: 'candidates', candidates: ['SYX', 'XMN', 'BHY', 'ZUH', 'HAK', 'DPS', 'HKT', 'OKA'] },
  { id: 'culture', label: '文化古迹', blurb: '北京、西安、南京、洛阳、大同、敦煌、拉萨、张家界。', kind: 'candidates', candidates: ['PEK', 'XIY', 'NKG', 'LYA', 'DAT', 'DNH', 'LXA', 'DYG'] },
  { id: 'family', label: '亲子乐园', blurb: '上海、广州、北京、香港、东京、大阪、新加坡、珠海。', kind: 'candidates', candidates: ['SHA', 'CAN', 'PEK', 'HKG', 'TYO', 'OSA', 'SIN', 'ZUH'] },
  { id: 'shopping', label: '购物优先', blurb: '香港、东京、首尔、新加坡、迪拜、巴黎、米兰、伦敦。', kind: 'candidates', candidates: ['HKG', 'TYO', 'SEL', 'SIN', 'DXB', 'PAR', 'MIL', 'LON'] },
  { id: 'hotspring', label: '温泉优先', blurb: '长白山、腾冲、福州、重庆、札幌、东京、大阪。', kind: 'candidates', candidates: ['NBS', 'TCZ', 'FOC', 'CKG', 'CTS', 'TYO', 'OSA'] },
  { id: 'nature', label: '山水自然', blurb: '张家界、黄山、武夷山、桂林、西双版纳、稻城、九寨沟、香格里拉。', kind: 'candidates', candidates: ['DYG', 'TXN', 'WUS', 'KWL', 'JHG', 'DCY', 'JZH', 'DIG'] },
]

export type Recommendation = { cityId: string; offer: FlightOffer; fee: number; total: number }

function resolveCityId(offer: FlightOffer): string | null {
  const name = (offer.arrCityName || '').trim()
  if (name) {
    const exact = AIRPORTS.find(a => a.name === name)
    if (exact) return exact.id
    const partial = AIRPORTS.find(a => a.name.includes(name) || name.includes(a.name))
    if (partial) return partial.id
  }
  if (offer.arrCityCode && AIRPORT_BY_ID[offer.arrCityCode]) return offer.arrCityCode
  return null
}

function recFor(originId: string, cityId: string, offer: FlightOffer): Recommendation {
  const fee = flightFee(originId, cityId).total
  return { cityId, offer, fee, total: offer.price + fee }
}

/** Rank real FlyAI offers for a theme. "价格优先/随机" use the no-destination endpoint; themes query a short list of matching cities. */
export async function discoverByTheme(theme: DiscoverTheme, originId: string, date: string, signal?: AbortSignal): Promise<Recommendation[]> {
  const originName = CITIES[originId].name
  if (theme.kind === 'cheapest' || theme.kind === 'random') {
    const j = await fetchAnywhere(originName, date, signal)
    const best = new Map<string, Recommendation>()
    ;(j.items || []).forEach(o => {
      const cityId = resolveCityId(o)
      if (!cityId || cityId === originId) return
      const rec = recFor(originId, cityId, o)
      const old = best.get(cityId)
      if (!old || rec.total < old.total) best.set(cityId, rec)
    })
    return Array.from(best.values()).sort((a, b) => a.total - b.total)
  }
  const candidates = theme.candidates || []
  const settled = await Promise.all(candidates.map(async id => {
    if (!CITIES[id] || id === originId) return null
    try {
      const j = await fetchFlights(originName, CITIES[id].name, date, signal, 'all')
      const offers = (j.items || []).filter(x => x.price > 0 && x.flightNo).sort((a, b) => a.price - b.price || a.duration - b.duration)
      if (!offers.length) return null
      // Theme discovery is about the destination, not an endurance test: prefer the cheapest direct flight when one exists.
      return recFor(originId, id, offers.find(x => x.stops === 0) || offers[0])
    } catch { return null }
  }))
  return settled.filter((x): x is Recommendation => Boolean(x)).sort((a, b) => a.total - b.total)
}
