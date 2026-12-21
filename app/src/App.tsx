import { useEffect, useMemo, useState } from 'react'
import { ArrowUp, ChevronRight, Moon, Printer, Route, Sun } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import Hero from '@/components/Hero'
import Planner, { type PlannerSeed } from '@/components/Planner'
import Destinations from '@/components/Destinations'
import { PLAY_ART } from '@/components/playArt'
import { addDays, todayStr } from '@/lib/cities'
import { getDestinationInfo } from '@/lib/destinations'
import { STATIC_DEMO } from '@/lib/staticMode'

type Theme = 'light' | 'dark'
const THEME_KEY = 'roamfly-app-theme'

function getInitialTheme(): Theme {
  try { const saved = localStorage.getItem(THEME_KEY); if (saved === 'light' || saved === 'dark') return saved } catch { /* ignore */ }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const PLAYS = [
  { no: '01', en: 'Direct', cn: '直飞', desc: 'A ⇄ B。最省心、最快，也是比价的基准线。' },
  { no: '02', en: 'Connecting', cn: '中转', desc: 'A → C → B。一次中转换取更低票价，行李可直挂（以航司为准）。' },
  { no: '03', en: 'Stopover', cn: '多玩一程', desc: 'A → C → B → A。在中转城市 C 停留两晚，再飞目的地。' },
  { no: '04', en: 'Boomerang', cn: '回旋镖', desc: 'A → B → C，地面回 A。玩 B，C 落地，离家更近。' },
  { no: '05', en: 'Open-jaw', cn: '开口程', desc: 'A → B，地面到 C，C → A。去回程落在不同城市，不走回头路。' },
]

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const today = useMemo(() => todayStr(), [])
  const [seed, setSeed] = useState<PlannerSeed>({ from: 'SHA', to: 'PEK', trip: 'round', depart: addDays(today, 7), ret: addDays(today, 12), nonce: 0 })
  const [destSync, setDestSync] = useState({ city: 'PEK', nonce: 0 })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      let saved: string | null = null
      try { saved = localStorage.getItem(THEME_KEY) } catch { /* ignore */ }
      if (!saved) setTheme(e.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  function toggleTheme() {
    setTheme(t => {
      const next: Theme = t === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem(THEME_KEY, next) } catch { /* ignore */ }
      return next
    })
  }

  function searchDestination(cityId: string) {
    const origin = cityId === 'SHA' ? 'PEK' : 'SHA'
    const depart = addDays(todayStr(), 7)
    const ret = addDays(depart, Math.min(6, getDestinationInfo(cityId).days))
    setSeed(s => ({ from: origin, to: cityId, trip: 'round', depart, ret, nonce: s.nonce + 1 }))
    setTimeout(() => document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  }

  return (
    <>
      <nav className="nav" aria-label="全局导航">
        <div className="nav-inner">
          <a className="brand" href="#top" aria-label="RoamFly 首页"><Route size={16} /><span>RoamFly</span></a>
          <div className="nav-links">
            <a href="#planner">比价</a><a href="#destinations">目的地</a><a href="#playbook">玩法</a><a href="#data">数据</a>
          </div>
          <div className="nav-actions">
            <button type="button" id="theme-toggle" className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? '切换到亮色外观' : '切换到暗色外观'} title="切换外观">
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}<span>外观</span>
            </button>
            <button type="button" id="print-btn" className="icon-btn" onClick={() => window.print()} aria-label="打印或导出 PDF"><Printer size={15} /><span>打印</span></button>
          </div>
        </div>
      </nav>

      <main>
        {STATIC_DEMO && (
          <div className="demo-banner">
            <b>GitHub Pages 静态演示版</b> · 实时机票 / 景点 / 住宿 / 高铁 / 天气需要运行本地后端 <code>node server.js</code>（或部署后端）。当前机票为示例模型，景点为构建时快照（6 个精选城市）。
          </div>
        )}
        <Hero />
        <Planner seed={seed} theme={theme} onDestinationChange={id => setDestSync(s => ({ city: id, nonce: s.nonce + 1 }))} />
        <Destinations theme={theme} onSearch={searchDestination} syncCity={destSync.city} syncNonce={destSync.nonce} />

        <section className="tile tile-dark tile-wide playbook-tile" id="playbook" aria-labelledby="play-title">
          <div className="tile-inner">
            <div className="tile-head">
              <p className="tile-eyebrow">玩法</p>
              <h2 className="tile-title" id="play-title">同一段旅程，不止一种买法。</h2>
              <p className="tile-tagline">五种结构，五种价格。高风险玩法默认隐藏，也不参与推荐。</p>
              <div className="tile-cta-row">
                <GlassButton
                  size="lg"
                  material="tinted"
                  className="bg-[#0066cc] text-white hover:bg-[#0071e3] dark:bg-[#0071e3] dark:hover:bg-[#0066cc]"
                  onClick={() => document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                >
                  打开比价工具
                </GlassButton>
                <a className="link-arrow" href="#data">查看数据边界 <ChevronRight size={12} /></a>
              </div>
            </div>
            <div className="play-grid">
              {PLAYS.map((p, i) => (
                <article className="play-card" key={p.no}>
                  <div className="play-art" dangerouslySetInnerHTML={{ __html: PLAY_ART[i] }} />
                  <span className="play-no">{p.no}</span>
                  <h3>{p.en}</h3>
                  <h4>{p.cn}</h4>
                  <p>{p.desc}</p>
                </article>
              ))}
            </div>
            <p className="play-note">注：甩尾 / 弃程违反多数航司运输合同，可能导致后续航段作废、里程清零、追偿或拉黑，本页面不展示、不推荐。以上为玩法结构说明，不构成购票或法律建议。</p>
          </div>
        </section>

        <section className="tile tile-light tile-wide data-tile" id="data" aria-labelledby="data-title">
          <div className="tile-inner">
            <div className="tile-head">
              <p className="tile-eyebrow">数据</p>
              <h2 className="tile-title" id="data-title">哪些是真的，写清楚。</h2>
              <p className="tile-tagline">设计稿保持诚实：机票、景点与住宿来自飞猪 FlyAI，高铁来自 12306，天气来自 Open-Meteo；实时服务不可用时自动降级为示例。</p>
              <div className="tile-cta-row">
                <GlassButton
                  size="lg"
                  material="tinted"
                  className="bg-[#0066cc] text-white hover:bg-[#0071e3] dark:bg-[#0071e3] dark:hover:bg-[#0066cc]"
                  onClick={() => window.print()}
                >
                  打印 / 导出 PDF
                </GlassButton>
                <a className="link-arrow" href="#top">回到顶部 <ArrowUp size={12} /></a>
              </div>
            </div>
            <div className="data-grid">
              <article className="data-card"><p className="data-kicker">机票 / 景点 / 住宿</p><h3>FlyAI · 飞猪</h3><p>通过本地 <code>server.js</code> 代理调用飞猪 FlyAI Skill（CLI）：实时查询直飞报价、城市景点（含真实经纬度）、住宿参考价。API key 只保存在服务端，不会下发到浏览器。</p></article>
              <article className="data-card"><p className="data-kicker">高铁</p><h3>12306</h3><p>通过本地服务实时查询中国内地城市的高铁票价与车次，约 15 天预售期；查询失败或离线时显示示例车次。</p></article>
              <article className="data-card"><p className="data-kicker">天气</p><h3>Open-Meteo</h3><p>通过本地服务实时查询目的地当前天气与 5 日预报；离线或接口失败时显示季节气候参考。</p></article>
              <article className="data-card"><p className="data-kicker">地图</p><h3>Leaflet + OpenStreetMap</h3><p>航线与景点使用 Leaflet 真实地图渲染，底图来自 OpenStreetMap（亮/暗两套滤镜）；景点坐标为 FlyAI 返回的真实经纬度。</p></article>
            </div>
            <p className="data-boundary">数据边界：机票票面价为 FlyAI 查询到的每个航段最低价，方案总价另加机建燃油估算（国内每段 ¥50 + 燃油 ¥80/¥150，国际按航距估算，实际以航司/飞猪为准），最终以飞猪下单页为准；多玩一程 / 回旋镖 / 开口程由多个单程实时价组合，地面接驳费用与时间为估算；住宿为五星/豪华型按价格排序的参考结果。景点开放时间、门票与预约以官方为准。地图底图 © OpenStreetMap contributors · openstreetmap.de。</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div><a className="brand footer-brand" href="#top"><Route size={15} /><span>RoamFly</span></a><p>把中转，变成旅程。五种飞法实时比价原型。</p></div>
          <div className="footer-actions"><a href="#top">回到顶部 ↑</a><button type="button" id="print-btn-footer" className="link-btn" onClick={() => window.print()}>打印 / 导出 PDF</button></div>
        </div>
      </footer>
    </>
  )
}
