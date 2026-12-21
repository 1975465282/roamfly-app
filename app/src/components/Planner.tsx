import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ChevronRight, Compass, Plane, RefreshCw, Shuffle, TrainFront } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import RouteMap from './RouteMap'
import AirportPicker from './AirportPicker'
import { addDays, buildSamplePlans, CITIES, cnDate, durText, fmt, todayStr, type Plan, type Query, type Trip } from '@/lib/cities'
import { buildRealPlans, type FlightOffer } from '@/lib/flyai'
import { DISCOVER_THEMES, discoverByTheme, type DiscoverTheme, type Recommendation } from '@/lib/discover'
import { STATIC_DEMO } from '@/lib/staticMode'

export type PlannerSeed = Query & { nonce: number }
type Theme = 'light' | 'dark'
type TrainRow = { trainNo: string; fromStation: string; toStation: string; departTime: string; arriveTime: string; duration: string; secondClass: number | null; firstClass: number | null }
type RailState = { rows: TrainRow[]; note: string }

function pad(n: number) { return (n < 10 ? '0' : '') + n }
function hhmm(iso: string) { return iso && iso.length >= 16 ? iso.slice(11, 16) : '--:--' }
function dayDiff(a: string, b: string) {
  if (!a || !b) return 0
  const da = new Date(a.replace(' ', 'T')), db = new Date(b.replace(' ', 'T'))
  if (isNaN(da.getTime()) || isNaN(db.getTime())) return 0
  return Math.max(0, Math.round((new Date(db.getFullYear(), db.getMonth(), db.getDate()).getTime() - new Date(da.getFullYear(), da.getMonth(), da.getDate()).getTime()) / 86400000))
}
function arrLabel(dep: string, arr: string) { const d = dayDiff(dep, arr); return hhmm(arr) + (d > 0 ? ` +${d}天` : '') }

function sampleTrains(from: string, to: string): TrainRow[] {
  if (from === 'SHA' && to === 'PEK') {
    return [
      { trainNo: 'G532', departTime: '06:31', arriveTime: '12:18', duration: '05:47', fromStation: '上海虹桥', toStation: '北京南', secondClass: 576, firstClass: 967 },
      { trainNo: 'G2', departTime: '06:43', arriveTime: '11:32', duration: '04:49', fromStation: '上海虹桥', toStation: '北京南', secondClass: 661, firstClass: 1058 },
      { trainNo: 'G4', departTime: '07:00', arriveTime: '11:37', duration: '04:37', fromStation: '上海', toStation: '北京南', secondClass: 667, firstClass: 1069 },
    ]
  }
  const dep = ['07:12', '09:05', '13:40']
  return dep.map((t, i) => {
    const p = t.split(':').map(Number)
    const mins = 300 + i * 55
    const total = p[0] * 60 + p[1] + mins
    return { trainNo: `G${100 + (i * 37) % 800}`, departTime: t, arriveTime: `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`, duration: `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`, fromStation: `${CITIES[from].name}站`, toStation: `${CITIES[to].name}站`, secondClass: 320 + i * 45, firstClass: 560 + i * 60 }
  })
}

function Chart({ plans }: { plans: Plan[] }) {
  const W = 600, H = 250, left = 62, right = 584, top = 34, bottom = 204
  const maxV = Math.max(...plans.map(p => p.total))
  const topScale = maxV * 1.18, n = plans.length, slot = (right - left) / n, bw = Math.min(78, slot * 0.5)
  const grid = [0, 1, 2, 3, 4]
  return (
    <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="各玩法总价对比柱状图">
      {grid.map(g => {
        const y = bottom - (bottom - top) * (g / 4)
        return (
          <g key={g}>
            <line x1={left} y1={y} x2={right} y2={y} stroke="var(--grid)" strokeWidth="1" />
            {g > 0 && <text x={left - 9} y={y + 3.5} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(topScale * g / 4)}</text>}
          </g>
        )
      })}
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--hairline)" strokeWidth="1" />
      {plans.map((p, i) => {
        const x = left + slot * i + (slot - bw) / 2
        const h = Math.max(2, (bottom - top) * p.total / topScale)
        const y = bottom - h
        const fills = ['var(--accent)', 'var(--muted)', 'var(--mute-2)', 'var(--line-strong)']
        const fill = fills[i % fills.length]
        return (
          <g key={p.type + i}>
            <rect x={x} y={y} width={bw} height={h} rx="2" fill={fill}><title>{p.typeLabel} {fmt(p.total)}</title></rect>
            <text x={x + bw / 2} y={y - 8} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{fmt(p.total)}</text>
            <text x={x + bw / 2} y={bottom + 18} textAnchor="middle" fontSize={n > 5 ? 9.5 : 11} fill="var(--muted)" letterSpacing=".3">{p.typeLabel.toUpperCase()}</text>
          </g>
        )
      })}
    </svg>
  )
}

function RecommendationCard({ rec, onOpen, featured }: { rec: Recommendation; onOpen: (rec: Recommendation) => void; featured?: boolean }) {
  const c = CITIES[rec.cityId], o = rec.offer
  return (
    <article className={`discover-card${featured ? ' featured' : ''}`} onClick={() => onOpen(rec)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(rec) } }}>
      <div className="discover-top">
        <div className="discover-dest">
          <span className="discover-region">{c.region} · {c.country}</span>
          <h4>{c.name} <em>{c.id}</em></h4>
          <small>{c.en || c.name}</small>
        </div>
        <div className="discover-price"><b>{fmt(rec.total)}</b><span>含机建燃油估算</span></div>
      </div>
      <div className="discover-flight">
        <div className="discover-airline"><Plane size={12} /> {o.airline} {o.flightNo}{o.stops > 0 ? <span className="transfer-badge">中转 · 经{(o.transfer || []).join(' / ') || '中转机场'}</span> : null}</div>
        <div className="discover-times">{hhmm(o.depTime)} {o.depAirport} → {arrLabel(o.depTime, o.arrTime)} {o.arrAirport} · {durText(o.duration)}</div>
        <div className="discover-break">票面 {fmt(o.price)} + 机建燃油约 {fmt(rec.fee)}{o.jumpUrl && <a href={o.jumpUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>预订 ↗</a>}</div>
      </div>
      <div className="discover-open"><span>看看这个目的地</span><ArrowRight size={14} /></div>
    </article>
  )
}

export default function Planner({ seed, theme, onDestinationChange }: { seed: PlannerSeed; theme: Theme; onDestinationChange?: (id: string) => void }) {
  const today = useMemo(() => todayStr(), [])
  const [from, setFrom] = useState(seed.from)
  const [to, setTo] = useState(seed.to)
  const [trip, setTrip] = useState<Trip>(seed.trip)
  const [depart, setDepart] = useState(seed.depart)
  const [ret, setRet] = useState(seed.ret)
  const [plans, setPlans] = useState<Plan[]>([])
  const [directOffers, setDirectOffers] = useState<FlightOffer[]>([])
  const [active, setActive] = useState(0)
  const [loading, setLoading] = useState(false)
  const [source, setSource] = useState<'real' | 'sample' | null>(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [rail, setRail] = useState<RailState | null>(null)
  const [mode, setMode] = useState<'specific' | 'anywhere'>('specific')
  const [themeId, setThemeId] = useState('price')
  const [discover, setDiscover] = useState<Recommendation[]>([])
  const [discoverLoading, setDiscoverLoading] = useState(false)
  const [discoverError, setDiscoverError] = useState('')
  const [randomPick, setRandomPick] = useState<Recommendation | null>(null)
  const reqRef = useRef(0)
  const railRef = useRef(0)
  const discoverReq = useRef(0)
  const discoverAbort = useRef<AbortController | null>(null)
  const lastSeed = useRef(seed.nonce)
  const inited = useRef(false)
  const activeTheme = DISCOVER_THEMES.find(t => t.id === themeId) || DISCOVER_THEMES[0]

  async function loadRail(q: Query) {
    const token = ++railRef.current
    if (!CITIES[q.from].cn || !CITIES[q.to].cn) { setRail(null); return }
    if (!/^https?:$/.test(location.protocol)) { setRail({ rows: sampleTrains(q.from, q.to), note: '离线示例数据 · 通过 node server.js 访问可查 12306 实时票价' }); return }
    try {
      const r = await fetch(`/api/trains?from=${q.from}&to=${q.to}&date=${encodeURIComponent(q.depart)}`)
      const j = await r.json()
      if (token !== railRef.current) return
      if (j && j.ok && Array.isArray(j.trains) && j.trains.length) {
        setRail({ rows: j.trains.slice(0, 5), note: `来源 12306 · 更新于 ${new Date(j.fetchedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })} · 火车票无 机建燃油 · 以官方为准` })
      } else {
        setRail({ rows: sampleTrains(q.from, q.to), note: `12306 未返回实时数据${j && j.message ? '（' + j.message + '）' : ''}，以下为离线示例。` })
      }
    } catch {
      if (token !== railRef.current) return
      setRail({ rows: sampleTrains(q.from, q.to), note: '12306 实时查询不可用，以下为离线示例。' })
    }
  }

  async function runSearch(override?: Query) {
    const q: Query = override || { from, to, trip, depart, ret }
    if (q.from === q.to) { setError('出发地和目的地不能相同，请换一个城市。'); return }
    if (q.trip === 'round' && q.ret <= q.depart) { setError('返程日期需要晚于出发日期。'); return }
    onDestinationChange?.(q.to)
    setError(''); setInfo(''); setLoading(true); setSource(null); setPlans([]); setDirectOffers([]); setActive(0); setRail(null)
    const token = ++reqRef.current
    try {
      const res = await buildRealPlans(q)
      if (token !== reqRef.current) return
      if (!res.plans.length) throw new Error('FlyAI 未返回可用航班')
      setPlans(res.plans); setDirectOffers(res.directOffers); setSource('real'); setActive(0)
      if (res.missing.length && res.plans.length <= 1) setInfo(`部分候选玩法缺少实时报价，已自动省略：${Array.from(new Set(res.missing)).slice(0, 3).join('；')}。已同时尝试中转与附近机场方案。`)
    } catch (e) {
      if (token !== reqRef.current) return
      setPlans(buildSamplePlans(q)); setDirectOffers([]); setSource('sample'); setActive(0)
      setInfo(`FlyAI 实时价暂不可用，已切换为示例模型：${e instanceof Error ? e.message : '未知错误'}`)
    }
    setLoading(false)
    loadRail(q)
  }

  async function runDiscover(themeArg: DiscoverTheme = activeTheme, q?: { from?: string; depart?: string }) {
    const originId = q?.from ?? from
    const date = q?.depart ?? depart
    discoverAbort.current?.abort()
    const ac = new AbortController()
    discoverAbort.current = ac
    const token = ++discoverReq.current
    setDiscoverLoading(true); setDiscoverError(''); setDiscover([]); setRandomPick(null)
    try {
      const recs = await discoverByTheme(themeArg, originId, date, ac.signal)
      if (token !== discoverReq.current) return
      setDiscover(recs)
      if (!recs.length) setDiscoverError(`「${themeArg.label}」暂时没有查到可售航班，换个偏好或日期试试。`)
      else if (themeArg.kind === 'random') setRandomPick(recs[Math.floor(Math.random() * recs.length)])
    } catch (e) {
      if (ac.signal.aborted || token !== discoverReq.current) return
      setDiscoverError(STATIC_DEMO ? 'GitHub Pages 静态演示模式不支持实时「随便飞」查询；本地运行 node server.js 可体验完整功能。' : 'FlyAI 暂时不可用：' + (e instanceof Error ? e.message : '未知错误'))
    } finally {
      if (token === discoverReq.current) setDiscoverLoading(false)
    }
  }

  function reroll() {
    if (discover.length <= 1) return
    const pool = discover.filter(r => r.cityId !== randomPick?.cityId)
    setRandomPick(pool[Math.floor(Math.random() * pool.length)] || discover[0])
  }

  function openRecommendation(rec: Recommendation) {
    const r = addDays(depart, 4)
    setMode('specific'); setTo(rec.cityId); setTrip('round'); setRet(r)
    onDestinationChange?.(rec.cityId)
    runSearch({ from, to: rec.cityId, trip: 'round', depart, ret: r })
    setTimeout(() => document.getElementById('planner-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30)
  }

  useEffect(() => {
    if (inited.current) return
    inited.current = true
    runSearch({ from: seed.from, to: seed.to, trip: seed.trip, depart: seed.depart, ret: seed.ret })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (seed.nonce === lastSeed.current) return
    lastSeed.current = seed.nonce
    setMode('specific')
    setFrom(seed.from); setTo(seed.to); setTrip(seed.trip); setDepart(seed.depart); setRet(seed.ret); setError('')
    runSearch({ from: seed.from, to: seed.to, trip: seed.trip, depart: seed.depart, ret: seed.ret })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed.nonce])

  const activePlan = plans[active] || plans[0] || null
  const best = plans[0]
  const direct = plans.find(p => p.type === 'direct')
  const isReal = source === 'real'

  function changeTrip(next: Trip) {
    setTrip(next)
    let r = ret
    if (next === 'round' && r <= depart) { r = addDays(depart, 3); setRet(r) }
    runSearch({ from, to, trip: next, depart, ret: r })
  }
  function swap() {
    const f = from
    setFrom(to); setTo(f)
    onDestinationChange?.(f)
    runSearch({ from: to, to: f, trip, depart, ret })
  }

  return (
    <section className="tile tile-dark tile-wide planner-tile" id="planner" aria-labelledby="planner-title">
      <div className="tile-inner">
        <div className="tile-head">
          <p className="tile-eyebrow">比价</p>
          <h2 className="tile-title" id="planner-title">五种飞法，一眼看清。</h2>
          <p className="tile-tagline">机票实时价来自飞猪 FlyAI，高铁来自 12306；同时比较直飞、中转、多玩一程、回旋镖、开口程与附近机场。</p>
          <div className="tile-cta-row">
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-[#0066cc] text-white hover:bg-[#0071e3] dark:bg-[#0071e3] dark:hover:bg-[#0066cc]"
              onClick={() => document.getElementById('planner-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            >
              开始比价
            </GlassButton>
            <a className="link-arrow" href="#data">查看数据边界 <ChevronRight size={12} /></a>
          </div>
        </div>

        <div className="planner-grid">
          <form className="panel planner-form" id="planner-form" noValidate onSubmit={e => { e.preventDefault(); if (mode === 'anywhere') runDiscover(activeTheme, { from, depart }); else runSearch() }}>
            <p className="panel-title"><span>Flight inputs</span><b>{mode === 'anywhere' ? '随便飞' : isReal ? 'FlyAI 实时' : '多玩法'}</b></p>
            <div className="mode-switch" role="tablist" aria-label="搜索模式">
              <button type="button" role="tab" aria-selected={mode === 'specific'} className={mode === 'specific' ? 'active' : ''} onClick={() => setMode('specific')}>指定目的地</button>
              <button type="button" role="tab" aria-selected={mode === 'anywhere'} className={mode === 'anywhere' ? 'active' : ''} onClick={() => { setMode('anywhere'); runDiscover(activeTheme, { from, depart }) }}><Compass size={13} /> 随便飞</button>
            </div>
            <AirportPicker id="from-city" label="出发地" value={from} onChange={id => { setFrom(id); if (mode === 'anywhere') runDiscover(activeTheme, { from: id, depart }) }} />
            {mode === 'specific' ? (
              <>
                <div className="swap-row">
                  <button type="button" className="swap-btn" onClick={swap}><RefreshCw size={13} /> 交换</button>
                </div>
                <AirportPicker id="to-city" label="目的地" value={to} onChange={id => { setTo(id); onDestinationChange?.(id) }} />
                <div className="seg" role="group" aria-label="行程类型">
                  <button type="button" className={trip === 'round' ? 'active' : ''} onClick={() => changeTrip('round')}>往返</button>
                  <button type="button" className={trip === 'oneway' ? 'active' : ''} onClick={() => changeTrip('oneway')}>单程</button>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="depart-date">出发</label>
                    <input id="depart-date" type="date" min={today} value={depart} onChange={e => { const v = e.target.value; setDepart(v); if (ret <= v) setRet(addDays(v, 3)) }} />
                  </div>
                  <div className="field return-field" style={{ visibility: trip === 'round' ? 'visible' : 'hidden' }}>
                    <label htmlFor="return-date">返程</label>
                    <input id="return-date" type="date" min={addDays(depart, 1)} value={ret} onChange={e => setRet(e.target.value)} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="depart-date">出发日期</label>
                  <input id="depart-date" type="date" min={today} value={depart} onChange={e => { const v = e.target.value; setDepart(v); if (ret <= v) setRet(addDays(v, 3)); runDiscover(activeTheme, { from, depart: v }) }} />
                </div>
                <div className="field discover-theme-field">
                  <label>想去什么样的地方？</label>
                  <div className="discover-chips" role="group" aria-label="目的地偏好">
                    {DISCOVER_THEMES.map(t => (
                      <button type="button" key={t.id} className={`chip${t.id === themeId ? ' active' : ''}`} onClick={() => { setThemeId(t.id); runDiscover(t, { from, depart }) }}>{t.label}</button>
                    ))}
                  </div>
                </div>
              </>
            )}
            <GlassButton
              type="submit"
              size="lg"
              material="tinted"
              disabled={mode === 'anywhere' ? discoverLoading : loading}
              className="mt-5 w-full bg-[#0066cc] text-white hover:bg-[#0071e3] dark:bg-[#0071e3] dark:hover:bg-[#0066cc]"
            >
              {mode === 'anywhere' ? (discoverLoading ? '正在找目的地…' : '按偏好找目的地') : (loading ? '正在查询实时价…' : '搜索实时航线')}
            </GlassButton>
            <p className="form-error" role="alert">{mode === 'specific' ? error : ''}</p>
            <p className="form-note">{mode === 'anywhere' ? '「随便飞」查的是出发日单程最低票面价，并另加机建燃油估算；点卡片上的「看看这个目的地」会进入该目的地的往返比价。' : '机票票面价为 FlyAI 实时查询的每个航段最低价；方案总价另加机建燃油估算（国内每段 ¥50 + 燃油 ¥80/¥150，国际按航距估算）与地面接驳估算。高铁为 12306 实时价，最终以下单页为准。'}</p>
          </form>

          <div className="planner-results" aria-live="polite">
            {mode === 'anywhere' ? (
              <>
                <div className="result-head">
                  <div>
                    <h3 className="result-route">{CITIES[from].name} {from} 出发 · 随便飞</h3>
                    <div className="result-sub">{CITIES[from].name} {CITIES[from].en || from} / {cnDate(depart)} / {activeTheme.label} / {discover.length || '—'} DESTINATIONS / {discoverLoading ? 'SEARCHING' : 'FLYAI LIVE'}</div>
                  </div>
                  <span className="source-pill real">FlyAI 实时</span>
                </div>
                <p className="discover-blurb"><Compass size={14} /> {activeTheme.blurb}</p>
                {discoverLoading && <div className="loading-card"><span className="spinner" />正在按「{activeTheme.label}」查询 FlyAI 实时机票…</div>}
                {!discoverLoading && discoverError && <p className="data-note left">{discoverError}</p>}
                {!discoverLoading && !discoverError && activeTheme.kind === 'random' && randomPick && (
                  <div className="discover-random">
                    <RecommendationCard rec={randomPick} onOpen={openRecommendation} featured />
                    <div className="random-actions">
                      <button type="button" className="link-btn" onClick={reroll}><Shuffle size={13} /> 换一个目的地</button>
                      <span>从当天有票、价格友好的 {discover.length} 个目的地里随机抽取</span>
                    </div>
                  </div>
                )}
                {!discoverLoading && !discoverError && activeTheme.kind !== 'random' && discover.length > 0 && (
                  <>
                    <div className="discover-grid">
                      {discover.slice(0, activeTheme.kind === 'cheapest' ? 8 : 6).map(rec => <RecommendationCard key={rec.cityId} rec={rec} onOpen={openRecommendation} />)}
                    </div>
                    <p className="rail-note">价格为出发日单程含机建燃油估算；点「看看这个目的地」进入该城市的往返实时比价（默认停留 4 天）。</p>
                  </>
                )}
              </>
            ) : (
              <>
            <div className="result-head">
              <div>
                <h3 className="result-route">{from} {trip === 'round' ? '⇄' : '→'} {to}</h3>
                <div className="result-sub">{CITIES[from].name} {CITIES[from].en || from} → {CITIES[to].name} {CITIES[to].en || to} / {cnDate(depart)}{trip === 'round' ? ' → ' + cnDate(ret) : ''} / {plans.length || '—'} PLANS / {source === 'real' ? 'FLYAI LIVE' : source === 'sample' ? 'SAMPLE MODEL' : 'LOADING'}</div>
              </div>
              {source && <span className={`source-pill ${source}`}>{isReal ? '实时 · FlyAI' : '示例模型'}</span>}
            </div>

            {loading && <div className="loading-card"><span className="spinner" />正在通过 FlyAI 并行查询各航段实时机票…</div>}

            {!loading && info && <p className="data-note left">{info}</p>}

            {!loading && best && (
              <div className="reco">
                <span className="label">Recommended</span>
                <span className="type">{best.typeLabel}</span>
                <span className="price">{fmt(best.total)}<small>/ person</small></span>
                <p className="delta">{best.title} · {best.type === 'direct' ? '直飞是当前最便宜的方案' : direct ? `比直飞省 ${fmt(direct.total - best.total)}` : '中转 / 附近机场组合是当前最低价'} · {isReal ? 'FlyAI 实时票面价 + 机建燃油估算' : '示例模型（含机建燃油）'}</p>
              </div>
            )}

            {!loading && plans.length > 0 && (
              <div className="plan-grid">
                {plans.map((p, i) => (
                  <article key={p.type + i} className={`plan${i === 0 ? ' recommended' : ''}${i === active ? ' active' : ''}`} onClick={() => setActive(i)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(i) } }}>
                    <div className="plan-top"><span className="plan-type">{p.typeLabel}</span><span className="plan-price">{fmt(p.total)}</span></div>
                    <h4 className="plan-title">{p.title}</h4>
                    <div className="plan-legs">
                      {p.legs.map((l, k) => <span key={k} className={`leg${l.kind === 'ground' ? ' ground' : ''}`}>{l.from} → {l.to}{l.kind === 'ground' ? ' · ' + l.mode : ''}</span>)}
                    </div>
                    <div className="leg-details">
                      {p.legs.map((l, k) => l.kind === 'flight' ? (
                        <div className="leg-detail" key={k}>
                          <div className="leg-airline"><Plane size={12} /> {l.offer.airline} {l.offer.flightNo} <span className="leg-date">{l.date.slice(5)}</span></div>
                          <div className="leg-times">{hhmm(l.offer.depTime)} {l.offer.depAirport} → {arrLabel(l.offer.depTime, l.offer.arrTime)} {l.offer.arrAirport}{l.offer.stops > 0 ? <span className="transfer-badge">中转 · 经{(l.offer.transfer || []).join(' / ') || '中转机场'}</span> : null}</div>
                          {l.offer.stops > 0 && l.offer.segments && l.offer.segments.length > 1 && (
                            <div className="leg-segments">
                              {l.offer.segments.map((s, si) => <div key={si}><span>{s.airline} {s.flightNo}</span><em>{hhmm(s.depTime)} {s.depAirport} → {arrLabel(s.depTime, s.arrTime)} {s.arrAirport}</em></div>)}
                            </div>
                          )}
                          <div className="leg-price">{fmt(l.offer.price)} <span>票面</span>{l.offer.jumpUrl && <a href={l.offer.jumpUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}>预订 ↗</a>}</div>
                        </div>
                      ) : (
                        <div className="leg-detail ground" key={k}>
                          <div className="leg-airline">地面接驳 · {l.mode}</div>
                          <div className="leg-times">{CITIES[l.from].name} → {CITIES[l.to].name} · 约 {durText(l.minutes)}</div>
                          <div className="leg-price">{fmt(l.cost)} <span>估算</span></div>
                        </div>
                      ))}
                    </div>
                    <div className="plan-breakdown">票面 <b>{fmt(p.airfare)}</b> · 机建燃油 <b>{fmt(p.fees)}</b>{p.ground ? <> · 地面 <b>{fmt(p.ground)}</b></> : null} · 合计 <b>{fmt(p.total)}</b> · <span>{p.real ? '实时票面 + 估算税费' : '示例价'}</span></div>
                  </article>
                ))}
              </div>
            )}

            {!loading && plans.length > 0 && (
              <div className="chart-panel">
                <div className="chart-head"><h4>Total cost / person</h4><span>{isReal ? 'FlyAI 实时票面价 + 机建燃油估算' : '示例数据 · 含机建燃油'}</span></div>
                <Chart plans={plans} />
              </div>
            )}

            {!loading && activePlan && (
              <div className="panel map-panel">
                <div className="panel-title"><span>航线地图 / Route map</span><b>{activePlan.typeLabel} · {fmt(activePlan.total)}</b></div>
                <RouteMap plan={activePlan} theme={theme} />
                <div className="map-legend"><span><i className="legend-line flight" />航班</span><span><i className="legend-line ground" />地面接驳</span><span>点击方案卡片可切换地图</span></div>
              </div>
            )}

            {!loading && isReal && directOffers.length > 0 && (
              <div className="panel offer-panel">
                <div className="panel-title"><span>实时航班报价 / FlyAI</span><b>{directOffers.length} 条 · 按价格</b></div>
                <div className="offer-list">
                  {directOffers.slice(0, 5).map((o, i) => (
                    <div className="offer-row" key={o.flightNo + i}>
                      <div><strong>{o.airline} {o.flightNo}</strong><span>{hhmm(o.depTime)} {o.depAirport} → {arrLabel(o.depTime, o.arrTime)} {o.arrAirport}</span></div>
                      <div className="offer-meta">{o.stops > 0 ? <em className="transfer-tag">中转 · 经{(o.transfer || []).join(' / ') || '中转机场'}</em> : <em>直飞</em>}{o.tags.slice(0, 2).map(t => <em key={t}>{t}</em>)}<small>{durText(o.duration)}</small></div>
                      <div className="offer-price">{fmt(o.price)}{o.jumpUrl && <a href={o.jumpUrl} target="_blank" rel="noreferrer">预订 ↗</a>}</div>
                    </div>
                  ))}
                </div>
                <p className="rail-note">来源 FlyAI（飞猪），同时包含直飞与中转行程，按票面价排序（未含机建燃油）；方案总价已另加机建燃油估算。价格与库存实时变化，以飞猪页面为准。</p>
              </div>
            )}

            {!loading && rail && CITIES[from].cn && CITIES[to].cn && (
              <div className="rail-panel">
                <div className="rail-head"><h4>Live rail / 12306</h4><span>{CITIES[from].name} → {CITIES[to].name} / {depart}</span></div>
                {rail.rows.map((t, i) => (
                  <div className="rail-row" key={t.trainNo + i}>
                    <span className="train">{t.trainNo}</span>
                    <div><span className="time">{t.departTime}</span><span className="station">{t.fromStation}</span></div>
                    <span className="dur">{t.duration}</span>
                    <div><span className="time">{t.arriveTime}</span><span className="station">{t.toStation}</span></div>
                    <span className="price">{fmt(t.secondClass ?? t.firstClass ?? 0)}<small>{t.secondClass != null ? '二等座' : '一等座'}</small></span>
                  </div>
                ))}
                <p className="rail-note">{rail.note}</p>
              </div>
            )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
