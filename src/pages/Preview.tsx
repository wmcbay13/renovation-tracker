import { useRef, useState } from 'react'
import { COLORS } from '../data/colors'
import { dress, FINISHES, lightness, METALS, ROOMS, shuffleLook, startLook } from '../data/rooms'
import { STYLES } from '../data/styles'
import { roomOf } from '../data/templates'
import { go } from '../lib/router'
import { store, useStore } from '../store/store'
import { SLOTS, type Look, type Part, type Parts, type Project, type Room, type Slot, type Swatch } from '../types'
import { promptBox, toast } from '../ui/feedback'
import { useLibrary } from '../ui/library'
import { Empty, Field, Icon, ItemMenu, Select } from '../ui/parts'
import { RoomScene } from '../ui/scene'

const ROOM_IDS = Object.keys(ROOMS) as Room[]
interface Draft { room: Room; parts: Parts }
/** What the preview opens with: a project's or style's colors, a saved look, or a plain starting room. */
function opening(from?: string, id?: string): Draft {
  if (from === 'project') {
    const p = store.get('projects', id)
    if (p) {
      const room = roomOf(store.areaName(p.areaId)) ?? roomOf(p.name) ?? 'living'
      return { room, parts: p.colors.length ? dress(room, p.colors) : startLook(room) }
    }
  }
  if (from === 'style') {
    const s = [...STYLES, ...store.list('library').flatMap((o) => (o.item.type === 'style' ? [{ ...o.item, id: o.id }] : []))].find((x) => x.id === id)
    if (s) return { room: 'living', parts: dress('living', s.palette) }
  }
  const look = from === 'look' ? store.get('looks', id) : undefined
  return look ? { room: look.room, parts: look.parts } : { room: 'living', parts: startLook('living') }
}
/** Painted and fabric parts, which are the ones whose color you'd go and match. */
const chosenColors = (parts: Parts): Swatch[] => {
  const seen = new Map<string, Swatch>()
  for (const s of ['wall', 'main', 'accent', 'trim', 'top', 'floor'] as Slot[]) {
    const { name, hex, finish } = parts[s]
    if (!FINISHES[finish].natural && finish !== 'brushed' && finish !== 'polished') seen.set(hex, { name, hex })
  }
  return [...seen.values()]
}
const describe = (p: Part) => (p.finish === 'paint' ? `${p.name} paint` : `${FINISHES[p.finish].name}, ${p.name.toLowerCase()}`)

export function Preview({ from, id }: { from?: string; id?: string }) {
  const s = useStore()
  const lib = useLibrary()
  const [now, setNow] = useState<Draft>(() => opening(from, id))
  const [past, setPast] = useState<Draft[]>([])
  const [slot, setSlot] = useState<Slot>('wall')
  const [locked, setLocked] = useState<ReadonlySet<Slot>>(new Set())
  const [family, setFamily] = useState('')
  const projects = s.list('projects')
  const [targetId, setTarget] = useState(from === 'project' ? (id ?? '') : (localStorage.getItem('target') ?? ''))
  const target = projects.find((p) => p.id === targetId) ?? projects.find((p) => p.pinned) ?? projects[0]
  const editing = from === 'look' ? s.get('looks', id) : undefined
  const looks = s.list('looks')
  const spec = ROOMS[now.room].slots
  const part = now.parts[slot]
  /** The part whose custom color is being picked. Dragging in the picker fires constantly but should be one Undo step. */
  const picking = useRef<Slot | null>(null)
  const change = (next: Draft) => {
    picking.current = null
    setPast([...past.slice(-29), now])
    setNow(next)
  }
  const setPart = (p: Partial<Part>) => change({ ...now, parts: { ...now.parts, [slot]: { ...part, ...p } } })
  const swatches: Swatch[] = slot === 'metal' ? METALS : lib.colors.filter((c) => !family || c.family === family)
  const natural = FINISHES[part.finish].natural

  const addTo = (p: Project) => {
    const cur = store.get('projects', p.id)!
    const colors = chosenColors(now.parts).filter((c) => !cur.colors.some((x) => x.hex === c.hex && x.name === c.name))
    const have = new Set(store.materialsOf(p.id).map((m) => m.item))
    const items = SLOTS.filter((k) => k !== 'metal' && !['paint', 'fabric'].includes(now.parts[k].finish)).map((k) => `${spec[k].label}: ${describe(now.parts[k])}`).filter((i) => !have.has(i))
    if (!colors.length && !items.length) return toast(`${p.name} already has all of this`)
    const made = store.together(() => {
      if (colors.length) store.patch(cur, { colors: [...cur.colors, ...colors] })
      return items.map((item) => store.add('materials', { projectId: p.id, item, qty: null, unit: 'sq ft', unitCost: null, store: '', purchased: false, sizing: null, qtyAuto: false }).id)
    })
    toast(`Added colors and finishes to ${p.name}`, () => store.together(() => { store.patch(cur, { colors: cur.colors }); if (made.length) store.setDeleted(made, true) }))
  }
  const save = async () => {
    const name = await promptBox('Name this look', `${ROOMS[now.room].name} ${looks.length + 1}`)
    if (!name) return
    store.add('looks', { name, ...now })
    toast(`Saved "${name}"`)
  }

  return (
    <>
      <div className="head"><h1>Preview</h1><div className="actions"><a className="btn" href="#/inspiration/colors"><Icon name="inspire" />Browse library</a></div></div>
      <p className="note">Try colors and materials together before you commit. Tap part of the room, then choose a finish and a color.</p>
      <div className="filters">
        <Select label="Room to preview" value={now.room} options={ROOM_IDS.map((r): [Room, string] => [r, ROOMS[r].name])} onChange={(room) => change({ room, parts: startLook(room) })} />
        <Select label="Start from a style" value="" options={[['', 'Start from a style…'], ...lib.styles.filter((x) => x.palette.length).map((x): [string, string] => [x.id, x.name])]} onChange={(v) => { const st = lib.styles.find((x) => x.id === v); if (st) change({ ...now, parts: dress(now.room, st.palette) }) }} />
      </div>
      <div className="studio">
        <div className="stage stack">
          <div className="art"><RoomScene room={now.room} parts={now.parts} picked={slot} onPick={setSlot} label={`${ROOMS[now.room].name} preview: ${SLOTS.map((k) => `${spec[k].label} in ${describe(now.parts[k])}`).join('; ')}`} /></div>
          <div className="actions">
            <button className="btn primary" onClick={() => change({ ...now, parts: shuffleLook(now.room, now.parts, locked) })}><Icon name="shuffle" />Shuffle</button>
            <button className="btn" disabled={!past.length} onClick={() => { picking.current = null; setNow(past.at(-1)!); setPast(past.slice(0, -1)) }}>Undo</button>
            <button className="btn" onClick={() => void save()}>Save look</button>
            {editing && <button className="btn" onClick={() => { store.patch(editing, now); toast(`Updated "${editing.name}"`, () => store.patch(editing, { room: editing.room, parts: editing.parts })) }}>Update "{editing.name}"</button>}
          </div>
        </div>
        <div className="stack">
          <div className="slots">{SLOTS.map((k) => (
            <div key={k} className={'slot' + (k === slot ? ' on' : '')}>
              <button className="pick" aria-pressed={k === slot} onClick={() => setSlot(k)}><i style={{ background: now.parts[k].hex }} /><b>{spec[k].label}</b></button>
              <button className="lock" aria-pressed={locked.has(k)} aria-label={`Keep ${spec[k].label} when shuffling`} title="Keep when shuffling" onClick={() => { const n = new Set(locked); if (!n.delete(k)) n.add(k); setLocked(n) }}><Icon name={locked.has(k) ? 'lock' : 'unlock'} /></button>
            </div>))}
          </div>
          <section className="card stack">
            <h2>{spec[slot].label}</h2>
            <p data-testid="part">{describe(part)} <small>{part.hex}</small></p>
            {spec[slot].finishes.length > 1 && <div className="finishes" role="group" aria-label="Finish">{spec[slot].finishes.map((f) => <button key={f} className="btn small" aria-pressed={part.finish === f} onClick={() => setPart({ finish: f, ...(FINISHES[f].natural ?? (natural ? { name: spec[slot].start.name, hex: spec[slot].start.hex } : {})) })}>{FINISHES[f].name}</button>)}</div>}
            {slot !== 'metal' && <Select label="Color family" value={family} onChange={setFamily} options={[['', 'All color families'], ...new Set(lib.colors.map((c) => c.family))]} />}
            <div className="dots" role="group" aria-label="Color">
              {natural && <button style={{ background: natural.hex }} aria-pressed={part.hex === natural.hex} aria-label={`${natural.name} (natural)`} title={`${natural.name} (natural)`} onClick={() => setPart(natural)} />}
              {swatches.map((c, i) => <button key={i} style={{ background: c.hex }} aria-pressed={part.hex === c.hex} aria-label={c.name} title={c.name} onClick={() => setPart({ name: c.name, hex: c.hex })} />)}
            </div>
            <Field label="Any other color"><input type="color" value={part.hex.toLowerCase()} onBlur={() => { picking.current = null }} onChange={(e) => {
              const next = { ...now, parts: { ...now.parts, [slot]: { ...part, name: 'Custom color', hex: e.target.value.toUpperCase() } } }
              if (picking.current === slot) return setNow(next)
              change(next)
              picking.current = slot
            }} /></Field>
            <GoesWith hex={part.hex} onPick={(c) => setPart(c)} />
          </section>
          {target && (
            <section className="card stack">
              <h2>Use this look</h2>
              <Field label="Project"><Select value={target.id} options={projects.map((p): [string, string] => [p.id, p.name])} onChange={(v) => { setTarget(v); localStorage.setItem('target', v) }} /></Field>
              <button className="btn" onClick={() => addTo(target)}>Add colors and finishes</button>
              <small>Finishes join the materials list marked "Needs estimate".</small>
            </section>
          )}
        </div>
      </div>
      <section>
        <h2>Saved looks</h2>
        {!looks.length ? <Empty icon="compare" title="No saved looks yet"><p>Save a few versions and compare them here side by side.</p></Empty>
          : <div className="looks">{looks.map((l) => <LookCard key={l.id} l={l} all={looks} />)}</div>}
      </section>
      <p className="note">This is a simple drawing to help you compare. Real materials, light and paint will look different, so check samples in the room.</p>
    </>
  )
}

/** Library colors listed as pairing with the current one. */
function GoesWith({ hex, onPick }: { hex: string; onPick: (c: Swatch) => void }) {
  const c = COLORS.find((x) => x.hex === hex)
  if (!c) return null
  return <div><small>{c.name} goes with</small><div className="actions">{c.pairs.map((n) => { const x = COLORS.find((y) => y.name === n)!; return <button key={n} className="btn small" style={{ background: x.hex, color: lightness(x.hex) > 0.5 ? '#1c1814' : '#fff' }} onClick={() => onPick({ name: x.name, hex: x.hex })}>{n}</button> })}</div></div>
}

function LookCard({ l, all }: { l: Look; all: Look[] }) {
  return (
    <article className="card stack">
      <header><div><small>{ROOMS[l.room].name}</small><h3>{l.name}</h3></div><ItemMenu rec={l} siblings={all} extra={[['Rename', async () => { const name = await promptBox('Rename look', l.name); if (name) store.patch(l, { name }) }]]} /></header>
      <div className="art"><RoomScene room={l.room} parts={l.parts} label={`${l.name}, ${ROOMS[l.room].name}`} /></div>
      <details><summary>What's in it</summary><ul>{SLOTS.map((k) => <li key={k}>{ROOMS[l.room].slots[k].label}: {describe(l.parts[k])}</li>)}</ul></details>
      <button className="btn" onClick={() => { go('preview/look/' + l.id) }}>Open and edit</button>
    </article>
  )
}
