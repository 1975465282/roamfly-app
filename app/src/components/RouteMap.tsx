import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { CITIES, type Plan } from '@/lib/cities'

export type Theme = 'light' | 'dark'

export function addBaseTiles(map: L.Map, theme: Theme) {
  L.tileLayer('https://tile.openstreetmap.de/{z}/{x}/{y}.png', {
    maxZoom: 19,
    className: theme === 'dark' ? 'map-tiles map-tiles-dark' : 'map-tiles',
    attribution: '© OpenStreetMap contributors · Tiles: openstreetmap.de',
  }).addTo(map)
}

export function arcPoints(a: { lat: number; lng: number }, b: { lat: number; lng: number }): [number, number][] {
  const dx = b.lng - a.lng, dy = b.lat - a.lat
  const len = Math.hypot(dx, dy) || 1
  const bulge = Math.min(20, len * 0.2)
  const cx = (a.lng + b.lng) / 2 - (dy / len) * bulge
  const cy = (a.lat + b.lat) / 2 + (dx / len) * bulge
  const pts: [number, number][] = []
  for (let i = 0; i <= 36; i++) {
    const t = i / 36, u = 1 - t
    pts.push([u * u * a.lat + 2 * u * t * cy + t * t * b.lat, u * u * a.lng + 2 * u * t * cx + t * t * b.lng])
  }
  return pts
}

export default function RouteMap({ plan, theme }: { plan: Plan | null; theme: Theme }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hostRef.current || !plan) return
    const map = L.map(hostRef.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true })
    // The planner tile is always dark, so the route map always uses the dark tile style.
    addBaseTiles(map, 'dark')
    const accent = '#2997ff'
    const ink = '#ffffff'
    const ids = new Set<string>()
    plan.legs.forEach(l => { ids.add(l.from); ids.add(l.to) })
    const pts: [number, number][] = []
    ids.forEach(id => { const c = CITIES[id]; if (c) pts.push([c.lat, c.lng]) })
    plan.legs.forEach(l => {
      const a = CITIES[l.from], b = CITIES[l.to]
      if (!a || !b) return
      if (l.kind === 'flight') {
        L.polyline(arcPoints(a, b), { color: accent, weight: 3, opacity: 0.9 }).addTo(map)
      } else {
        L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: ink, weight: 2.5, opacity: 0.7, dashArray: '5 8' }).addTo(map)
      }
    })
    ids.forEach(id => {
      const c = CITIES[id]; if (!c) return
      const marker = L.circleMarker([c.lat, c.lng], { radius: 7, color: '#000000', weight: 2, fillColor: accent, fillOpacity: 1 }).addTo(map)
      marker.bindTooltip(`${c.name} · ${c.id}`, { permanent: true, direction: 'top', offset: [0, -6], className: 'map-tooltip' })
    })
    if (pts.length > 1) {
      map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 6 })
      const lats = pts.map(p => p[0]), lngs = pts.map(p => p[1])
      const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs))
      if (span < 25 && map.getZoom() < 5) map.setZoom(5)
    }
    else if (pts.length === 1) map.setView(pts[0], 6)
    setTimeout(() => map.invalidateSize(), 80)
    return () => { map.remove() }
  }, [plan, theme])

  if (!plan) return <div className="map-empty">搜索后在这里显示航线地图。</div>
  return <div ref={hostRef} className="map-wrap route-map" aria-label="航线地图" />
}
