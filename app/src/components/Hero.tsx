import { ChevronRight } from 'lucide-react'
import { GlassButton } from '@/components/liquid-glass'
import { HERO_RENDER } from './heroRender'

export default function Hero() {
  return (
    <header className="tile tile-light hero-tile" id="top">
      <div className="tile-inner">
        <div className="tile-head">
          <p className="tile-eyebrow">RoamFly</p>
          <h1 className="tile-title">把中转，变成旅程。</h1>
          <p className="tile-tagline">一次搜索，比较五种飞法。绕一下，可能更便宜，还能多玩一座城。</p>
          <div className="tile-cta-row">
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-[#0066cc] text-white hover:bg-[#0071e3] dark:bg-[#0071e3] dark:hover:bg-[#0066cc]"
              onClick={() => document.getElementById('planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              开始比价
            </GlassButton>
            <a className="link-arrow" href="#playbook">了解五种玩法 <ChevronRight size={12} /></a>
          </div>
        </div>
      </div>
      <div className="hero-stage">
        <div className="render-wrap" dangerouslySetInnerHTML={{ __html: HERO_RENDER }} />
      </div>
    </header>
  )
}
