import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { AIRPORTS, REGION_ORDER } from '@/lib/airports'
import { CITIES } from '@/lib/cities'

type Props = { id: string; label: string; value: string; onChange: (id: string) => void }

const POPULAR = ['SHA', 'PEK', 'CAN', 'SZX', 'CTU', 'CKG', 'HGH', 'NKG', 'WUH', 'XIY', 'CSX', 'XMN', 'TAO', 'TYO', 'OSA', 'BKK', 'SIN', 'HKG', 'SEL']

export default function AirportPicker({ id, label, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const selected = CITIES[value] || CITIES.SHA

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => searchRef.current?.focus(), 30)
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pool = q
      ? AIRPORTS.filter(a => [a.name, a.id, a.code, a.en, a.country, a.region].some(s => (s || '').toLowerCase().includes(q)))
      : AIRPORTS
    const sorted = pool.slice().sort((a, b) => {
      if (!q) {
        const pa = POPULAR.indexOf(a.id), pb = POPULAR.indexOf(b.id)
        if (pa !== pb) return (pa < 0 ? 999 : pa) - (pb < 0 ? 999 : pb)
        return Number(b.hub) - Number(a.hub) || Number(b.hot) - Number(a.hot)
      }
      const ax = a.id.toLowerCase() === q || a.name === query.trim(), bx = b.id.toLowerCase() === q || b.name === query.trim()
      if (ax !== bx) return ax ? -1 : 1
      return Number(b.hub) - Number(a.hub) || a.name.localeCompare(b.name, 'zh-CN')
    })
    const byRegion = new Map<string, typeof AIRPORTS>()
    sorted.forEach(a => { const arr = byRegion.get(a.region) || []; arr.push(a); byRegion.set(a.region, arr) })
    return REGION_ORDER.filter(r => byRegion.has(r)).map(r => [r, byRegion.get(r)!] as const)
  }, [query])

  const flat = useMemo(() => groups.flatMap(([, items]) => items), [groups])

  function choose(next: string) { onChange(next); setOpen(false); setQuery('') }

  return (
    <div className="field airport-field" ref={rootRef}>
      <label htmlFor={id}>{label}</label>
      <button type="button" id={id} className={`airport-trigger${open ? ' open' : ''}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(v => !v)}>
        <span className="airport-trigger-main"><b>{selected.name}</b><em>{selected.id}</em></span>
        <span className="airport-trigger-sub">{selected.en || selected.country} · {selected.region}</span>
        <ChevronDown size={16} className="airport-trigger-chevron" />
      </button>
      {open && (
        <div className="airport-panel" role="listbox" aria-label={label}>
          <div className="airport-search-wrap">
            <Search size={14} />
            <input
              ref={searchRef}
              className="airport-search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (flat[0]) choose(flat[0].id) } }}
              placeholder="搜索城市 / 机场代码 / 国家，如 成都、WUH、日本"
              aria-label="搜索机场"
            />
          </div>
          <div className="airport-count">共 {AIRPORTS.length} 个城市 / 机场代码 · 已收录 {REGION_ORDER.length} 个区域</div>
          <div className="airport-list">
            {groups.map(([region, items]) => (
              <div key={region}>
                <div className="airport-group-title"><span>{region}</span><small>{items.length}</small></div>
                {items.map(a => (
                  <button type="button" role="option" aria-selected={a.id === value} key={a.id} className={`airport-option${a.id === value ? ' selected' : ''}`} onClick={() => choose(a.id)}>
                    <span className="airport-option-main"><b>{a.name}</b><em>{a.id}</em>{a.hub && <i>枢纽</i>}</span>
                    <small>{a.en ? `${a.en} · ` : ''}{a.country}</small>
                    {a.id === value && <Check size={14} />}
                  </button>
                ))}
              </div>
            ))}
            {!groups.length && <div className="airport-empty">没有找到「{query.trim()}」。试试城市中文名、拼音首字母之外的 IATA 代码，或国家名。</div>}
          </div>
        </div>
      )}
    </div>
  )
}
