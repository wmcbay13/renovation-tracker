import { useState } from 'react'
import { useLibrary } from './library'
import type { Swatch } from '../types'

export const Chips = ({ colors }: { colors: Swatch[] }) => (
  <div className="chips">{colors.map((c, i) => <span key={i} title={`${c.name} ${c.hex}`}><i style={{ background: c.hex }} />{c.name}</span>)}</div>
)
export function SwatchPicker({ colors, onChange }: { colors: Swatch[]; onChange: (c: Swatch[]) => void }) {
  const lib = useLibrary().colors
  const [hex, setHex] = useState('#a9b49a')
  return (
    <>
      <div className="chips">
        {colors.map((c, i) => <span key={i}><i style={{ background: c.hex }} />{c.name} <small>{c.hex}</small><button className="icon-btn" aria-label={`Remove ${c.name}`} onClick={() => onChange(colors.filter((_, j) => j !== i))}>✕</button></span>)}
        {!colors.length && <p className="note">No colors saved yet. Browse the <a href="#/inspiration/colors">color library</a> or pick one here.</p>}
      </div>
      <div className="actions">
        <select aria-label="Add a library color" value="" onChange={(e) => { const c = lib.find((x) => x.id === e.target.value); if (c && !colors.some((x) => x.hex === c.hex && x.name === c.name)) onChange([...colors, { name: c.name, hex: c.hex }]) }}>
          <option value="">Add a library color…</option>
          {[...new Set(lib.map((c) => c.family))].map((f) => <optgroup key={f} label={f}>{lib.filter((c) => c.family === f).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
        </select>
        <input type="color" aria-label="Pick any color" value={hex} onChange={(e) => setHex(e.target.value)} />
        <button className="btn" onClick={() => onChange([...colors, { name: 'Custom color', hex: hex.toUpperCase() }])}>Add picked color</button>
      </div>
      <p className="note">Colors on screen differ from real paint. Test a sample on the wall first.</p>
    </>
  )
}
export function StyleSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const names = useLibrary().styles.map((s) => s.name)
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">None chosen</option>
      {[...new Set(value ? [value, ...names] : names)].map((n) => <option key={n}>{n}</option>)}
    </select>
  )
}
