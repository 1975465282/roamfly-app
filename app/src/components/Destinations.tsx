import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, ChevronRight, MapPin, UtensilsCrossed } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import PoiMap from './PoiMap'
import { DEST_ORDER, getDestinationInfo, poiDuration, poiPhotoTip, poiTip, type DestinationInfo } from '@/lib/destinations'
import { addDays, CITIES, todayStr } from '@/lib/cities'
import { fetchHotels, fetchPois, type Hotel, type Poi } from '@/lib/flyai'
import { STATIC_DEMO } from '@/lib/staticMode'
import { FALLBACK_POIS } from '@/lib/fallbackPois'

type Theme = 'light' | 'dark'
type Weather = { current?: { temperature_2m?: number; weather_code?: number }; daily?: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[] }; fetchedAt?: string }

function weatherLabel(code?: number) {
  if (code == null) return '天气'
  if (code === 0) return '晴'
  if (code <= 3) return code === 1 ? '晴间多云' : code === 2 ? '多云' : '阴'
  if (code === 45 || code === 48) return '雾'
  if (code >= 51 && code <= 67) return '雨'
  if (code >= 71 && code <= 77) return '雪'
  if (code >= 80 && code <= 82) return '阵雨'
  if (code >= 85 && code <= 86) return '阵雪'
  if (code >= 95) return '雷雨'
  return '多云'
}

function WeatherIcon({ code, size = 36 }: { code?: number; size?: number }) {
  if (code != null && code >= 51 && code <= 67) return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 19a6 6 0 0 1 1-11.9A8 8 0 0 1 24.6 11 5 5 0 0 1 24 21H8z" /><path d="M11 24l-1 3M16 24l-1 3M21 24l-1 3" /></svg>
  if (code != null && code >= 71 && code <= 86) return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 19a6 6 0 0 1 1-11.9A8 8 0 0 1 24.6 11 5 5 0 0 1 24 21H8z" /><path d="M11 25h.01M16 26h.01M21 25h.01" strokeWidth="2.4" /></svg>
  if (code != null && code <= 2) return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="16" cy="16" r="6" /><path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.8 6.8l2.1 2.1M23.1 23.1l2.1 2.1M25.2 6.8l-2.1 2.1M8.9 23.1l-2.1 2.1" /></svg>
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M8 21a6 6 0 0 1 1-11.9A8 8 0 0 1 24.6 13 5 5 0 0 1 24 23H8z" /></svg>
}

function dayLabel(n: number) {
  if (n === 1) return '抵达日 · 轻松开局'
  if (n === 2) return '深度日 · 城市漫游'
  if (n === 3) return '探索日 · 留点余裕'
  return '收尾日 · 慢慢告别'
}

export default function Destinations({ theme, onSearch, syncCity, syncNonce }: { theme: Theme; onSearch: (cityId: string) => void; syncCity: string; syncNonce: number }) {
  const today = useMemo(() => todayStr(), [])
  const [city, setCity] = useState('PEK')
  const [pois, setPois] = useState<Poi[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [poiLoading, setPoiLoading] = useState(true)
  const [poiError, setPoiError] = useState('')
  const [weather, setWeather] = useState<Weather | null>(null)
  const [weatherStatus, setWeatherStatus] = useState<'loading' | 'live' | 'fallback'>('loading')
  const [hotels, setHotels] = useState<Hotel[]>([])
  const [hotelLoading, setHotelLoading] = useState(true)
  const cityRef = useRef(city)
  cityRef.current = city
  const info: DestinationInfo = getDestinationInfo(city)
  const chipIds = DEST_ORDER.includes(city) ? DEST_ORDER : [city, ...DEST_ORDER]

  // Follow the destination picked in the planner; curated and non-curated airport cities are both supported.
  useEffect(() => {
    if (syncCity && CITIES[syncCity]) setCity(syncCity)
  }, [syncNonce, syncCity])

  useEffect(() => {
    const ac = new AbortController()
    setPoiLoading(true); setPoiError(''); setPois([]); setSelected([]); setHotels([]); setHotelLoading(true); setWeather(null); setWeatherStatus('loading')
    fetchPois(info.name, ac.signal).then(j => {
      if (ac.signal.aborted) return
      if (j.ok && j.items && j.items.length) {
        const items = j.items.slice(0, 10)
        setPois(items); setSelected(items.slice(0, 4).map(p => p.id))
      } else setPoiError(j.error || 'FlyAI 未返回景点数据')
    }).catch(() => {
      if (ac.signal.aborted) return
      const fb = FALLBACK_POIS[city] || []
      if (STATIC_DEMO && fb.length) { setPois(fb); setSelected(fb.slice(0, 4).map(p => p.id)); setPoiError('') }
      else setPoiError(STATIC_DEMO ? 'GitHub Pages 静态演示只包含 6 个精选城市的离线景点；本地运行 node server.js 可查实时景点。' : '景点数据加载失败，请确认本地服务已启动')
    }).finally(() => { if (!ac.signal.aborted) setPoiLoading(false) })

    fetch(`/api/weather?city=${info.id}`, { signal: ac.signal }).then(r => r.json()).then(j => {
      if (ac.signal.aborted) return
      if (j && j.ok && j.current && j.daily) { setWeather(j); setWeatherStatus('live') } else setWeatherStatus('fallback')
    }).catch(() => { if (!ac.signal.aborted) setWeatherStatus('fallback') })

    fetchHotels(info.name, addDays(today, 7), addDays(today, 10), ac.signal).then(j => {
      if (ac.signal.aborted) return
      if (j.ok && j.items) setHotels(j.items.slice(0, 4))
    }).catch(() => { /* ignore */ }).finally(() => { if (!ac.signal.aborted) setHotelLoading(false) })
    return () => ac.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city])

  function toggle(id: string) {
    setSelected(prev => prev.includes(id) ? (prev.length > 1 ? prev.filter(x => x !== id) : prev) : (prev.length < 8 ? [...prev, id] : prev))
  }

  const selectedPois = selected.map(id => pois.find(p => p.id === id)).filter((p): p is Poi => Boolean(p))
  const days = Math.max(1, Math.ceil(selectedPois.length / 3))
  const dayGroups = Array.from({ length: days }, (_, i) => selectedPois.slice(i * 3, i * 3 + 3))

  return (
    <section className="tile tile-light tile-wide dest-tile" id="destinations" aria-labelledby="dest-title-main">
      <div className="tile-inner">
        <div className="tile-head">
          <p className="tile-eyebrow">目的地</p>
          <h2 className="tile-title" id="dest-title-main">到了目的地，怎么玩？</h2>
          <p className="tile-tagline">选想去的景点，地图自动连成顺路路线，右侧排成一日行程；还有实时天气、出片指南、特产和特色小吃。</p>
          <div className="tile-cta-row">
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-[#0066cc] text-white hover:bg-[#0071e3] dark:bg-[#0071e3] dark:hover:bg-[#0066cc]"
              onClick={() => onSearch(city)}
            >
              用这个目的地查机票
            </GlassButton>
            <a className="link-arrow" href="#playbook">了解五种玩法 <ChevronRight size={12} /></a>
          </div>
        </div>

        <div className="dest-toolbar">
          <div className="dest-chips" id="dest-chips" role="tablist" aria-label="选择目的地">
            {chipIds.map(id => { const d = getDestinationInfo(id); return <button key={id} type="button" className={`chip${id === city ? ' active' : ''}`} onClick={() => setCity(id)}>{d.name} / {d.en || id}</button> })}
          </div>
        </div>

        <div className="dest-layout">
          <div className="dest-left">
            <div className="dest-map-card">
              <div className="dest-map-head">
                <h3>{info.en} / 景点地图</h3>
                <span>真实坐标 · 点击圆点加入或移除 · FlyAI 实时景点</span>
              </div>
              {poiLoading ? <div className="map-empty"><span className="spinner" />正在通过 FlyAI 查询{info.name}景点…</div> : poiError ? <div className="map-empty">{poiError}</div> : <PoiMap pois={pois} selected={selected} onToggle={toggle} theme={theme} />}
              {!poiLoading && !poiError && (
                <div className="dest-attrs" id="dest-attrs" aria-label="可选景点">
                  {pois.map(p => {
                    const on = selected.includes(p.id)
                    return <button key={p.id} type="button" className={`attr-chip${on ? ' on' : ''}`} onClick={() => toggle(p.id)}><span className="attr-check">{on ? '✓' : '+'}</span><span><b>{p.name}</b><small>{p.category || '景点'} · {on ? poiDuration(p) + ' 小时' : '点击加入'}</small></span></button>
                  })}
                </div>
              )}
              <p className="rail-note">景点来自 FlyAI（飞猪）；开放时间、门票与预约以官方为准。地图底图 © OpenStreetMap contributors · openstreetmap.de。</p>
            </div>

            <div className="dest-extras">
              <div className="extra-card">
                <h4><Camera size={18} /> 出片指南 / Photo guide</h4>
                <ul>{info.photo.map(t => <li key={t}>{t}</li>)}</ul>
              </div>
              <div className="extra-card">
                <h4><UtensilsCrossed size={18} /> 特产 & 特色小吃 / Taste</h4>
                <p className="extra-label">带得走的特产</p>
                <ul>{info.specialties.map(([n, d]) => <li key={n}><b>{n}</b><small>{d}</small></li>)}</ul>
                <p className="extra-label">必须尝的小吃</p>
                <ul>{info.snacks.map(([n, d]) => <li key={n}><b>{n}</b><small>{d}</small></li>)}</ul>
              </div>
            </div>

            {(hotelLoading || hotels.length > 0) && (
              <div className="extra-card hotel-card">
                <h4><MapPin size={18} /> 住宿参考 / FlyAI</h4>
                {hotelLoading ? <p className="rail-note">正在查询{info.name}住宿…</p> : (
                  <div className="hotel-list">
                    {hotels.map((h, i) => (
                      <div className="hotel-row" key={h.name + i}>
                        <div><b>{h.name}</b><small>{h.star || h.brand || '酒店'} · {h.rate ? `评分 ${h.rate}` : h.address}</small></div>
                        <div className="hotel-price">{h.price != null ? `¥${h.price}` : '—'}{h.jumpUrl && <a href={h.jumpUrl} target="_blank" rel="noreferrer">查看 ↗</a>}</div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="rail-note">住宿来自 FlyAI（飞猪），五星/豪华型按价格排序的参考结果；房型与库存以飞猪页面为准。</p>
              </div>
            )}
          </div>

          <div className="dest-right">
            <div className="panel">
              <div className="dest-head">
                <div>
                  <h3 className="dest-title">{info.name} / {info.en}</h3>
                  <p className="dest-tagline">{info.tagline}</p>
                  <p className="dest-meta">建议 {info.days} 天 · 最佳季节 {info.bestSeason} · 已选 {selectedPois.length} 个景点，排成 {days} 天</p>
                </div>
                <button type="button" className="link-action" onClick={() => onSearch(city)}>搜索这个目的地 ›</button>
              </div>
            </div>

            <div className="panel weather-panel" id="dest-weather">
              <div className="weather-head"><span>Weather / 天气</span><b>{weatherStatus === 'live' ? 'LIVE' : weatherStatus === 'loading' ? 'LOADING' : 'CLIMATE REFERENCE'}</b></div>
              {weatherStatus === 'loading' && <div className="weather-loading"><span className="spinner" />正在获取 {info.name} 的实时天气…</div>}
              {weatherStatus === 'live' && weather && weather.current && weather.daily && (
                <>
                  <div className="weather-now"><WeatherIcon code={weather.current.weather_code} size={40} /><div><strong>{Math.round(weather.current.temperature_2m ?? 0)}°C</strong><span>{info.name} · {weatherLabel(weather.current.weather_code)} · 实时天气</span></div></div>
                  <div className="weather-days">
                    {weather.daily.time.slice(0, 5).map((t, i) => (
                      <div className="weather-day" key={t}><span>{i === 0 ? '今天' : new Date(t + 'T00:00:00').toLocaleDateString('zh-CN', { weekday: 'short' })}</span><small>{t.slice(5).replace('-', '/')}</small><WeatherIcon code={weather.daily!.weather_code[i]} size={22} /><b>{Math.round(weather.daily!.temperature_2m_max[i])}°</b><em>{Math.round(weather.daily!.temperature_2m_min[i])}°</em><i>降水 {weather.daily!.precipitation_probability_max[i] ?? 0}%</i></div>
                    ))}
                  </div>
                  <p className="weather-src">天气数据来自 Open-Meteo · 更新于 {weather.fetchedAt ? new Date(weather.fetchedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '--:--'} · 出发前请再看一次预报</p>
                </>
              )}
              {weatherStatus === 'fallback' && (
                <div className="weather-fallback"><strong>季节气候参考</strong><p>{info.climate}</p><p className="weather-src">实时天气需通过本地服务访问；出发前请以官方预报为准。</p></div>
              )}
            </div>

            <div className="dest-days">
              {dayGroups.map((group, di) => (
                <div className="day-card" key={di}>
                  <div className="day-head"><span>DAY {di + 1}</span><h4>{dayLabel(di + 1)}</h4><small>约 {group.reduce((s, p) => s + poiDuration(p), 0)} 小时</small></div>
                  {group.map((p, pi) => {
                    const t = (di === 0 ? ['10:30', '14:30', '18:30'] : ['09:30', '13:30', '17:30'])[pi] || '18:00'
                    return (
                      <div className="day-item" key={p.id}>
                        <span className="day-time">{t}</span>
                        <div className="day-body">
                          <h5>{p.name} <span className="pill-soft">{poiDuration(p)} 小时</span> {p.ticketInfo && <span className="pill-soft">{p.ticketInfo}</span>}</h5>
                          <p>{poiTip(p)}</p>
                          <p className="photo-tip"><Camera size={12} /> 出片：{poiPhotoTip(p)}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
