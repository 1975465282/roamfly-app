import { useEffect, useRef } from 'react'
import L from 'leaflet'
import type { Poi } from '@/lib/flyai'
import { addBaseTiles, type Theme } from './RouteMap'

function iconFor(poi: Poi, selected: boolean, order: number) {
  return L.divIcon({
    className: 'poi-icon-wrap',
    html: `<div class="poi-pin${selected ? ' selected' : ''}">${selected ? order : ''}</div>`,
    iconSize: selected ? [28, 28] : [18, 18],
    iconAnchor: selected ? [14, 14] : [9, 9],
  })
}

export default function PoiMap({ pois, selected, onToggle, theme }: { pois: Poi[]; selected: string[]; onToggle: (id: string) => void; theme: Theme }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<Map<string, L.Marker>>(new Map())
  const lineRef = useRef<L.Polyline | null>(null)
  const toggleRef = useRef(onToggle)
  toggleRef.current = onToggle

  useEffect(() => {
    if (!hostRef.current) return
    const map = L.map(hostRef.current, { scrollWheelZoom: false, zoomControl: true })
    mapRef.current = map
    addBaseTiles(map, theme)
    const markers = new Map<string, L.Marker>()
    pois.forEach(poi => {
      const marker = L.marker([poi.lat, poi.lng], { icon: iconFor(poi, false, 0), title: poi.name })
      marker.on('click', () => toggleRef.current(poi.id))
      marker.bindTooltip(`${poi.name} · ${poi.category || '景点'}`, { direction: 'top', offset: [0, -10], className: 'map-tooltip' })
      marker.addTo(map)
      markers.set(poi.id, marker)
    })
    markersRef.current = markers
    if (pois.length) map.fitBounds(L.latLngBounds(pois.map(p => [p.lat, p.lng] as [number, number])), { padding: [42, 42], maxZoom: 13 })
    setTimeout(() => map.invalidateSize(), 80)
    return () => { map.remove(); mapRef.current = null; markersRef.current = new Map(); lineRef.current = null }
  }, [pois, theme])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const order = new Map<string, number>()
    selected.forEach((id, i) => order.set(id, i + 1))
    pois.forEach(poi => {
      const marker = markersRef.current.get(poi.id)
      if (!marker) return
      const on = order.has(poi.id)
      marker.setIcon(iconFor(poi, on, order.get(poi.id) || 0))
      if (on) marker.setZIndexOffset(500); else marker.setZIndexOffset(0)
    })
    if (lineRef.current) { map.removeLayer(lineRef.current); lineRef.current = null }
    const pts: [number, number][] = []
    selected.forEach(id => { const p = pois.find(x => x.id === id); if (p) pts.push([p.lat, p.lng]) })
    if (pts.length > 1) {
      lineRef.current = L.polyline(pts, { color: theme === 'dark' ? '#2997ff' : '#0066cc', weight: 3, opacity: 0.9, dashArray: '6 8' }).addTo(map)
    }
  }, [selected, pois, theme])

  return <div ref={hostRef} className="map-wrap poi-map" aria-label="目的地景点地图" />
}
