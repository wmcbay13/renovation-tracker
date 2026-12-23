import { useState, type FormEvent } from 'react'
import { dress, ROOMS } from '../data/rooms'
import { roomOf } from '../data/templates'
import { money } from '../lib/format'
import { go } from '../lib/router'
import { store, useStore } from '../store/store'
import type { ColorItem, LibraryItem, Project, Room, StyleItem, Swatch, TemplateItem } from '../types'
import { Modal, toast } from '../ui/feedback'
import { useLibrary } from '../ui/library'
import { AreaSelect, deleteRec, Empty, Field, Icon, NumInput, Select } from '../ui/parts'
import { RoomScene } from '../ui/scene'
import { Chips } from '../ui/swatches'

const TABS = [['colors', 'Colors'], ['styles', 'Styles'], ['templates', 'Templates'], ['inspire', 'Inspire Me']] as const
type Tab = (typeof TABS)[number][0]
const TYPE = { colors: 'color', styles: 'style', templates: 'template' } as const

const addColors = (p: Project, cs: Swatch[]) => {
  const now = store.get('projects', p.id)!
  const fresh = cs.filter((c) => !now.colors.some((x) => x.name === c.name && x.hex === c.hex)).map(({ name, hex }) => ({ name, hex }))
  if (!fresh.length) return toast(`Already saved in ${p.name}`)
  store.patch(now, { colors: [...now.colors, ...fresh] })
  toast(`Added to ${p.name}`, () => store.patch(now, { colors: now.colors }))
}
const setStyle = (p: Project, style: string) => {
  const before = store.get('projects', p.id)!.style
  store.patch(p, { style })
  toast(`${p.name} is now ${style}`, () => store.patch(p, { style: before }))
}
const startProject = (t: TemplateItem, areaId?: string | null) => {
  const area = areaId !== undefined ? areaId : (store.list('areas').find((a) => t.rooms.includes(roomOf(a.name)!))?.id ?? null)
  const p = store.addFromTemplate(t, area)
  go('projects/' + p.id)
  toast(`Started "${t.name}". Check the area.`, () => { store.setDeleted([p.id], true); go('inspiration/templates') })
  return p
}

export function Inspiration({ tab: raw }: { tab?: string }) {
  useStore()
  const lib = useLibrary()
  const tab: Tab = TABS.some(([t]) => t === raw) ? (raw as Tab) : 'colors'
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [favOnly, setFav] = useState(false)
  const [form, setForm] = useState<{ item?: LibraryItem } | null>(null)
  const projects = store.list('projects')
  const [targetId, setTarget] = useState(() => localStorage.getItem('target') ?? '')
  const target = projects.find((p) => p.id === targetId) ?? projects.find((p) => p.pinned) ?? projects[0]

  const has = (x: LibraryItem) => (!favOnly || lib.favs.has(x.id)) && JSON.stringify(x).toLowerCase().includes(q.trim().toLowerCase())
  const colors = lib.colors.filter((c) => has(c) && (!group || c.family === group))
  const styles = lib.styles.filter(has)
  const templates = lib.templates.filter((t) => has(t) && (!group || t.difficulty === group))
  const count = { colors: colors.length, styles: styles.length, templates: templates.length, inspire: 1 }[tab]
  const groups = tab === 'colors' ? [...new Set(lib.colors.map((c) => c.family))] : tab === 'templates' ? ['Easy', 'Moderate', 'Hard'] : []
  const tools = (x: LibraryItem) => <Tools x={x} fav={lib.favs.has(x.id)} own={lib.own.has(x.id)} onEdit={() => setForm({ item: x })} />
  const need = (f: (p: Project) => void) => () => (target ? f(target) : toast('Create a project first, then add this to it.'))

  return (
    <>
      <div className="head"><h1>Inspiration</h1><div className="actions"><a className="btn" href="#/preview"><Icon name="preview" />Preview a room</a>{tab !== 'inspire' && <button className="btn" onClick={() => setForm({})}>Add my own {TYPE[tab]}</button>}</div></div>
      <nav className="seg" aria-label="Library">{TABS.map(([t, l]) => <a key={t} href={`#/inspiration/${t}`} aria-current={t === tab ? 'page' : undefined} onClick={() => setGroup('')}>{l}</a>)}</nav>
      {tab === 'inspire' ? <InspireMe /> : (
        <>
          <div className="filters">
            <input type="search" aria-label={`Search ${tab}`} placeholder={`Search ${tab}…`} value={q} onChange={(e) => setQ(e.target.value)} />
            {groups.length > 0 && <Select label={tab === 'colors' ? 'Color family' : 'Difficulty'} value={group} onChange={setGroup} options={[['', tab === 'colors' ? 'All families' : 'Any difficulty'], ...groups]} />}
            <button className="btn" aria-pressed={favOnly} onClick={() => setFav(!favOnly)}><Icon name="star" fill={favOnly} />Favorites</button>
          </div>
          {target && <div className="target"><label>Add to: <Select label="Project to add to" value={target.id} options={projects.map((p): [string, string] => [p.id, p.name])} onChange={(v) => { setTarget(v); localStorage.setItem('target', v) }} /></label></div>}
          {!count && <Empty icon={favOnly ? 'star' : 'search'} title={favOnly ? 'No favorites here yet' : 'Nothing found'}><p>{favOnly ? 'Tap the star on anything you like.' : 'Try a different word or filter.'}</p></Empty>}
        </>
      )}
      {tab === 'colors' && (
        <>
          <p className="note">Screen colors differ from real paint. Take the hex code to a paint store and test a sample on your wall.</p>
          {[...new Set(colors.map((c) => c.family))].map((f) => (
            <section key={f}><h2>{f}</h2><div className="grid colors">{colors.filter((c) => c.family === f).map((c) => (
              <article className="card swatch" key={c.id}>
                <div className="big" style={{ background: c.hex }} />
                <header><div><h3>{c.name}</h3><small>{c.hex} · {c.undertone || 'Undertone not set'}</small></div>{tools(c)}</header>
                {c.pairs.length > 0 && <><small>Goes with</small><Chips colors={c.pairs.flatMap((n) => lib.colors.find((x) => x.name === n) ?? [])} /></>}
                <button className="btn" onClick={need((p) => addColors(p, [c]))}>Add to project</button>
              </article>))}</div></section>
          ))}
        </>
      )}
      {tab === 'styles' && <div className="grid">{styles.map((x) => (
        <article className="card stack" key={x.id}>
          <header><h3>{x.name}</h3>{tools(x)}</header>
          <StyleBody x={x} />
          <div className="actions"><a className="btn" href={`#/preview/style/${x.id}`}>Preview</a><button className="btn" onClick={need((p) => setStyle(p, x.name))}>Use in project</button>{x.palette.length > 0 && <button className="btn" onClick={need((p) => addColors(p, x.palette))}>Add palette</button>}</div>
        </article>))}</div>}
      {tab === 'templates' && <div className="grid">{templates.map((t) => (
        <article className="card stack" key={t.id}>
          {t.rooms[0] && <div className="art short"><RoomScene room={t.rooms[0]} fill /></div>}
          <header><h3>{t.name}</h3>{tools(t)}</header>
          <TemplateBody t={t} />
          <div className="actions"><button className="btn primary" onClick={() => startProject(t)}>Start project</button><button className="btn" onClick={need((p) => { const ids = store.addTemplateTo(t, p.id); toast(`Added tasks and materials to ${p.name}`, () => store.setDeleted(ids, true)) })}>Add to project</button></div>
        </article>))}</div>}
      {form && tab !== 'inspire' && <Modal title={`${form.item ? 'Edit' : 'Add my own'} ${TYPE[tab]}`} onClose={() => setForm(null)}><OwnForm type={TYPE[tab]} item={form.item} onDone={() => setForm(null)} /></Modal>}
    </>
  )
}

function Tools({ x, fav, own, onEdit }: { x: LibraryItem; fav: boolean; own: boolean; onEdit: () => void }) {
  const toggle = () => {
    const f = store.list('favorites').find((r) => r.itemId === x.id)
    if (f) store.setDeleted([f.id], true)
    else store.add('favorites', { itemId: x.id })
  }
  return (
    <div className="tools">
      {own && <button className="btn small" onClick={onEdit}>Edit</button>}
      {own && <button className="icon-btn" aria-label={`Delete ${x.name}`} onClick={() => { const r = store.get('library', x.id); if (r) void deleteRec(r) }}>✕</button>}
      <button className="icon-btn star" aria-pressed={fav} aria-label={`Favorite ${x.name}`} onClick={toggle}><Icon name="star" fill={fav} /></button>
    </div>
  )
}
const StyleBody = ({ x, room = 'living' }: { x: StyleItem; room?: Room }) => (
  <>
    {x.palette.length > 0 && <div className="art"><RoomScene room={room} parts={dress(room, x.palette)} label={`${ROOMS[room].name} in ${x.name} colors`} /></div>}
    <p>{x.description}</p>
    <div className="palette">{x.palette.map((c) => <i key={c.name} style={{ background: c.hex }} title={c.name} />)}</div>
    <Chips colors={x.palette} />
    {x.materials.length > 0 && <p><b>Key materials:</b> {x.materials.join(', ')}</p>}
    {x.features.length > 0 && <p><b>Look for:</b> {x.features.join('; ')}</p>}
  </>
)
const TemplateBody = ({ t }: { t: TemplateItem }) => (
  <>
    <p>{t.description}</p>
    <div className="tags"><span className="tag">{money(t.low)}–{money(t.high)}</span><span className="tag">{t.difficulty}</span>{t.time && <span className="tag">{t.time}</span>}</div>
    <details><summary>{t.tasks.length} tasks, {t.materials.length} materials</summary><ul>{t.tasks.map((x, i) => <li key={i}>{x}</li>)}</ul><b>Materials</b><ul>{t.materials.map((m, i) => <li key={i}>{m.item}{m.unitCost != null && `, about ${money(m.unitCost)} per ${m.unit}`}</li>)}</ul></details>
    <small>Rough cost range, not a quote.</small>
  </>
)

const pick = <T,>(xs: T[], not?: T): T | undefined => {
  const pool = xs.length > 1 ? xs.filter((x) => x !== not) : xs
  return pool[Math.floor(Math.random() * pool.length)]
}
function InspireMe() {
  const lib = useLibrary()
  const [area, setArea] = useState<string | null>(store.list('areas')[0]?.id ?? null)
  const [budget, setBudget] = useState<number | null>(1000)
  const [got, setGot] = useState<{ t: TemplateItem; s: StyleItem; colors: Swatch[]; areaId: string | null } | 'none' | null>(null)
  const go2 = () => {
    const room = roomOf(store.areaName(area))
    const fits = lib.templates.filter((t) => (!room || !t.rooms.length || t.rooms.includes(room)) && (budget == null || t.low <= budget))
    const last = got && got !== 'none' ? got : null
    const t = pick(fits, fits.find((x) => x.id === last?.t.id))
    const s = pick(lib.styles.filter((x) => x.palette.length), lib.styles.find((x) => x.id === last?.s.id))
    setGot(t && s ? { t, s, colors: s.palette, areaId: area } : 'none')
  }
  return (
    <section className="inspire">
      <div className="card">
        <p>Choose an area and what you'd like to spend. You'll get a style, a palette and a project to go with them.</p>
        <div className="fields"><Field label="Area"><AreaSelect value={area} onChange={(a) => { setArea(a); setGot(null) }} /></Field><Field label="Budget"><NumInput prefix="$" value={budget} onChange={(b) => { setBudget(b); setGot(null) }} /></Field></div>
        <button className="btn primary big-btn" onClick={go2}>{got ? 'Show me another' : 'Inspire Me'}</button>
      </div>
      {got === 'none' && <Empty title="Nothing fits that budget"><p>Try a higher number or a different area.</p></Empty>}
      {got && got !== 'none' && (
        <div className="card stack" data-testid="suggestion">
          <h2>{got.t.name}, {got.s.name} style</h2>
          <TemplateBody t={got.t} />
          {budget != null && got.t.high > budget && <p className="note">This can start within {money(budget)}, but bigger versions cost more.</p>}
          <StyleBody x={got.s} room={got.t.rooms[0]} />
          <div className="actions">
            <button className="btn primary" onClick={() => {
              const p = store.addFromTemplate(got.t, got.areaId, { style: got.s.name, colors: got.colors, targetBudget: budget })
              go('projects/' + p.id)
              toast('Project created', () => { store.setDeleted([p.id], true); go('inspiration/inspire') })
            }}>Start this project</button>
            <button className="btn" onClick={() => {
              const i = store.add('ideas', { name: got.t.name, areaId: got.areaId, notes: got.t.description, colors: got.colors, style: got.s.name, projectId: null })
              toast('Saved to Ideas', () => store.setDeleted([i.id], true))
            }}>Save as idea</button>
          </div>
        </div>
      )}
    </section>
  )
}

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
function OwnForm({ type, item, onDone }: { type: LibraryItem['type']; item?: LibraryItem; onDone: () => void }) {
  const lib = useLibrary()
  const c = item?.type === 'color' ? (item as ColorItem) : undefined
  const s = item?.type === 'style' ? (item as StyleItem) : undefined
  const t = item?.type === 'template' ? (item as TemplateItem) : undefined
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const g = (k: string) => String(d.get(k) ?? '').trim()
    const base = { id: '', name: g('name') }
    const named = (names: string[]) => names.flatMap((n) => { const x = lib.colors.find((y) => y.name.toLowerCase() === n.toLowerCase()); return x ? [{ name: x.name, hex: x.hex }] : [] })
    let next: LibraryItem
    if (type === 'color') next = { ...base, type, hex: g('hex').toUpperCase(), family: g('family') || 'My colors', undertone: g('undertone'), pairs: named(lines(g('pairs'))).map((x) => x.name) }
    else if (type === 'style') next = { ...base, type, description: g('description'), materials: lines(g('materials')), features: lines(g('features')), palette: named(d.getAll('palette').map(String)) }
    else {
      const low = Number(g('low')) || 0
      next = {
        ...base, type, rooms: t?.rooms ?? [], description: g('description'), tasks: lines(g('tasks')), low, high: Math.max(low, Number(g('high')) || 0),
        difficulty: g('difficulty') as TemplateItem['difficulty'], time: g('time'),
        materials: lines(g('materials')).map((l) => {
          const [name, cost] = l.split('|').map((x) => x.trim())
          const old = t?.materials.find((m) => m.item === name)
          const n = Number((cost ?? '').replace(/[$,]/g, ''))
          return { qty: 1, unit: 'each', sizing: null, ...old, item: name, unitCost: cost && Number.isFinite(n) && n >= 0 ? n : null }
        }),
      }
    }
    const rec = item && lib.own.get(item.id)
    if (rec) store.patch(rec, { item: next })
    else store.add('library', { item: next })
    onDone()
    toast(`Saved "${next.name}"`)
  }
  return (
    <form className="stack" onSubmit={save}>
      <Field label="Name"><input name="name" required maxLength={80} defaultValue={item?.name} autoFocus /></Field>
      {type === 'color' && <>
        <Field label="Color"><input type="color" name="hex" defaultValue={c?.hex ?? '#a9b49a'} /></Field>
        <Field label="Family"><input name="family" list="families" placeholder="My colors" defaultValue={c?.family} /></Field>
        <datalist id="families">{[...new Set(lib.colors.map((x) => x.family))].map((f) => <option key={f} value={f} />)}</datalist>
        <Field label="Undertone"><input name="undertone" placeholder="Warm, cool, green…" defaultValue={c?.undertone} /></Field>
        <Field label="Goes with" hint="Library color names, one per line."><textarea name="pairs" rows={3} defaultValue={c?.pairs.join('\n')} /></Field>
      </>}
      {type === 'style' && <>
        <Field label="Description"><textarea name="description" rows={2} defaultValue={s?.description} /></Field>
        <Field label="Key materials" hint="One per line."><textarea name="materials" rows={3} defaultValue={s?.materials.join('\n')} /></Field>
        <Field label="Signature features" hint="One per line."><textarea name="features" rows={3} defaultValue={s?.features.join('\n')} /></Field>
        <Field label="Palette">{[0, 1, 2, 3].map((i) => <select key={i} name="palette" aria-label={`Palette color ${i + 1}`} defaultValue={s?.palette[i]?.name ?? ''}><option value="">None</option>{lib.colors.map((x) => <option key={x.id}>{x.name}</option>)}</select>)}</Field>
      </>}
      {type === 'template' && <>
        <Field label="Description"><textarea name="description" rows={2} defaultValue={t?.description} /></Field>
        <Field label="Tasks" hint="One per line."><textarea name="tasks" rows={4} defaultValue={t?.tasks.join('\n')} /></Field>
        <Field label="Materials" hint="One per line. Add a price after a bar, such as: Paint | 45"><textarea name="materials" rows={4} defaultValue={t?.materials.map((m) => m.item + (m.unitCost != null ? ` | ${m.unitCost}` : '')).join('\n')} /></Field>
        <div className="fields">
          <Field label="Low cost"><input name="low" type="number" min="0" defaultValue={t?.low} /></Field>
          <Field label="High cost"><input name="high" type="number" min="0" defaultValue={t?.high} /></Field>
          <Field label="Difficulty"><select name="difficulty" defaultValue={t?.difficulty}>{['Easy', 'Moderate', 'Hard'].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Time needed"><input name="time" placeholder="1 weekend" defaultValue={t?.time} /></Field>
        </div>
      </>}
      <div className="actions end"><button type="button" className="btn" onClick={onDone}>Cancel</button><button className="btn primary">Save</button></div>
    </form>
  )
}
