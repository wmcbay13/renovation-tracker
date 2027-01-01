import { useState } from 'react'
import { downloadCsv, fileName, projectCsv } from '../lib/csv'
import { estimate, lineTotal } from '../lib/estimate'
import { proFlags } from '../lib/flags'
import { money, plural, safeUrl, timeLabel } from '../lib/format'
import { shrinkPhoto } from '../lib/image'
import { go } from '../lib/router'
import { store, useStore } from '../store/store'
import { MODES, PRIORITIES, STATUSES, type Intake, type Material, type Photo, type Project } from '../types'
import { promptBox, toast } from '../ui/feedback'
import { AddBox, AreaSelect, deleteRec, Empty, Field, GrowInput, Icon, IconTitle, ItemMenu, NumInput, Progress, Select } from '../ui/parts'
import { BeforeAfter, usePhotoUrl } from '../ui/photo'
import { SwatchPicker, StyleSelect } from '../ui/swatches'

export function ProjectPage({ id }: { id: string }) {
  const s = useStore()
  const p = s.get('projects', id)
  if (!p) return <Empty title="This project isn't here"><p>It may have been deleted. You can restore deleted projects from Settings for 30 days.</p><a className="btn" href="#/projects">All projects</a></Empty>
  const tasks = s.tasksOf(id)
  const mats = s.materialsOf(id)
  const e = estimate(p, mats)
  const flags = proFlags([p.name, p.description, ...tasks.map((t) => t.text), ...mats.map((m) => m.item)])
  const set = (x: Partial<Project>) => store.patch(p, x)
  const bought = mats.filter((m) => m.purchased).reduce((a, m) => a + (lineTotal(m) ?? 0), 0)
  return (
    <>
      <a className="back" href="#/projects">← Projects</a>
      <div className="head">
        <GrowInput className="title" label="Project name" value={p.name} max={120} onChange={(name) => set({ name })} />
        <div className="actions">
          <button className="btn" aria-pressed={p.pinned} onClick={() => set({ pinned: !p.pinned })}><Icon name="pin" fill={p.pinned} />{p.pinned ? 'Pinned' : 'Pin'}</button>
          <a className="btn" href={`#/print/project/${id}`}>Print</a>
          <button className="btn" onClick={() => downloadCsv(fileName(p.name) + '.csv', projectCsv(p, s.areaName(p.areaId), tasks, mats))}>CSV</button>
          <ItemMenu rec={p} onGone={() => go('projects')} onCopy={(c) => go('projects/' + c.id)} />
        </div>
      </div>
      {p.archived && <p className="banner">This project is archived. <button className="link" onClick={() => set({ archived: false })}>Bring it back</button></p>}
      {flags.length > 0 && <p className="banner warn"><b>May need a licensed pro or a permit:</b> {flags.join(', ').toLowerCase()} work. Check with your local building department before starting.</p>}
      <IntakeCard key={id} p={p} />

      <section className="card">
        <IconTitle icon="details">Details</IconTitle>
        <div className="fields">
          <Field label="Status"><Select value={p.status} options={STATUSES} onChange={(status) => set({ status })} /></Field>
          <Field label="Area"><AreaSelect value={p.areaId} onChange={(areaId) => set({ areaId })} /></Field>
          <Field label="Priority"><Select value={p.priority} options={PRIORITIES} onChange={(priority) => set({ priority })} /></Field>
          <Field label="Target date"><input type="date" value={p.targetDate} onChange={(ev) => set({ targetDate: ev.target.value })} /></Field>
          <Field label="DIY or hire out"><Select value={p.mode} options={MODES} onChange={(mode) => set({ mode })} /></Field>
        </div>
        <Field label="Description"><textarea rows={2} value={p.description} onChange={(ev) => set({ description: ev.target.value })} /></Field>
        <Field label="Notes"><textarea rows={4} value={p.notes} placeholder="Measurements, links, questions for a contractor…" onChange={(ev) => set({ notes: ev.target.value })} /></Field>
      </section>

      <section className="card">
        <IconTitle icon="tasks">Tasks</IconTitle>
        <Progress done={tasks.filter((t) => t.done).length} total={tasks.length} />
        <ul className="rows">{tasks.map((t) => (
          <li key={t.id} className={t.done ? 'done' : ''}>
            <input type="checkbox" aria-label={`Done: ${t.text}`} checked={t.done} onChange={() => store.patch(t, { done: !t.done })} />
            <GrowInput className="inline grow" label="Task" value={t.text} onChange={(text) => store.patch(t, { text })} />
            <ItemMenu rec={t} siblings={tasks} />
          </li>))}
        </ul>
        {!tasks.length && <p className="note">Break the job into small steps. Each one you finish moves the progress bar.</p>}
        <AddBox label="New task" onAdd={(text) => store.add('tasks', { projectId: id, text, done: false })} />
      </section>

      <section className="card">
        <IconTitle icon="box">Materials</IconTitle>
        {!mats.length && <p className="note"><span className="tag warn">Needs estimate</span> Add what you'll need to buy, and the budget adds itself up.</p>}
        <ul className="rows">{mats.map((m) => <MaterialRow key={m.id} m={m} all={mats} />)}</ul>
        <AddBox label="New material" onAdd={(item) => store.add('materials', { projectId: id, item, qty: 1, unit: 'each', unitCost: null, store: '', purchased: false, sizing: null, qtyAuto: false })} />
      </section>

      <section className="card">
        <IconTitle icon="money">Budget</IconTitle>
        <div className="budget">
          <div className="fields">
            <Field label="Labor" hint={p.mode === 'DIY' ? 'Blank counts as $0 for DIY.' : 'Use a quote if you have one.'}><NumInput prefix="$" value={p.labor} onChange={(labor) => set({ labor })} placeholder="Needs estimate" /></Field>
            <Field label="Contingency %" hint="For surprises. 15% is a common start."><NumInput value={p.contingency} onChange={(n) => set({ contingency: n ?? 0 })} /></Field>
            <Field label="Most I want to spend"><NumInput prefix="$" value={p.targetBudget} onChange={(targetBudget) => set({ targetBudget })} /></Field>
            <Field label="Actual spent" hint={bought ? `Purchased items come to about ${money(bought)}.` : undefined}><NumInput prefix="$" value={p.actual} onChange={(actual) => set({ actual })} /></Field>
            <Field label="Rough range, low"><NumInput prefix="$" value={p.rangeLow} onChange={(rangeLow) => set({ rangeLow })} /></Field>
            <Field label="Rough range, high"><NumInput prefix="$" value={p.rangeHigh} onChange={(rangeHigh) => set({ rangeHigh })} /></Field>
          </div>
          <dl className="sum" data-testid="budget">
            <div><dt>Materials subtotal</dt><dd>{money(e.materials)}</dd></div>
            <div><dt>Labor</dt><dd>{e.laborMissing ? 'Needs estimate' : money(e.labor)}</dd></div>
            <div><dt>Contingency ({p.contingency}%)</dt><dd>{money(e.contingency)}</dd></div>
            <div className="total"><dt>Estimated total</dt><dd>{e.state === 'none' ? 'Needs estimate' : money(e.total) + (e.state === 'partial' ? ' so far' : '')}</dd></div>
            <div><dt>Actual spent</dt><dd>{p.actual == null ? 'None recorded' : money(p.actual)}</dd></div>
          </dl>
        </div>
        {e.state === 'partial' && <p className="note"><span className="tag warn">Needs estimate</span> Still missing {[e.missing && `figures for ${plural(e.missing, 'material')}`, e.laborMissing && 'labor'].filter(Boolean).join(' and ')}.</p>}
        {p.targetBudget != null && e.total > p.targetBudget && <p className="banner warn">The estimate is {money(e.total - p.targetBudget)} over the most you want to spend.</p>}
        <p className="note">All prices are rough estimates, not quotes. Check local stores and get written quotes before committing.</p>
      </section>

      <section className="card">
        <IconTitle icon="inspire">Colors and style</IconTitle>
        <a className="btn" href={`#/preview/project/${id}`}><Icon name="preview" />Preview in a room</a>
        <SwatchPicker colors={p.colors} onChange={(colors) => set({ colors })} />
        <Field label="Design style"><StyleSelect value={p.style} onChange={(style) => set({ style })} /></Field>
      </section>
      <Photos projectId={id} />
      <p className="note">Last edited {timeLabel(p.updatedAt)}</p>
    </>
  )
}

function MaterialRow({ m, all }: { m: Material; all: Material[] }) {
  const [open, setOpen] = useState(false)
  const line = lineTotal(m)
  const set = (x: Partial<Material>) => store.patch(m, x)
  const url = safeUrl(m.store)
  return (
    <li className={'material' + (m.purchased ? ' done' : '')}>
      <div className="row">
        <input type="checkbox" aria-label={`Purchased: ${m.item}`} checked={m.purchased} onChange={() => set({ purchased: !m.purchased })} />
        <button className="grow summary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="strike">{m.item || 'Untitled material'}</span>
          <small>{m.qty == null ? 'Quantity needed' : `${m.qty} ${m.unit}`} × {m.unitCost == null ? 'price needed' : money(m.unitCost)}</small>
        </button>
        {line == null ? <span className="tag warn">Needs estimate</span> : <b>{money(line)}</b>}
        <ItemMenu rec={m} siblings={all} extra={[['Edit', () => setOpen(true)]]} />
      </div>
      {open && (
        <div className="fields edit">
          <Field label="Item"><input value={m.item} onChange={(e) => set({ item: e.target.value })} /></Field>
          <Field label="Quantity" hint={m.sizing ? (m.qty != null && m.qtyAuto ? 'Worked out from your measurements.' : m.qty == null ? 'Add measurements above to fill this in.' : undefined) : undefined}><NumInput value={m.qty} onChange={(qty) => set({ qty, qtyAuto: false })} /></Field>
          <Field label="Unit"><input value={m.unit} onChange={(e) => set({ unit: e.target.value })} /></Field>
          <Field label="Estimated unit cost"><NumInput prefix="$" value={m.unitCost} onChange={(unitCost) => set({ unitCost })} /></Field>
          <Field label="Store or link"><input value={m.store} placeholder="Store name or https://…" onChange={(e) => set({ store: e.target.value })} /></Field>
          {url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer">Open link</a>}
        </div>
      )}
    </li>
  )
}

function IntakeCard({ p }: { p: Project }) {
  const [open, setOpen] = useState(false)
  const [a, setA] = useState<Intake>(p.intake)
  const [budget, setBudget] = useState(p.targetBudget)
  const [mode, setMode] = useState(p.mode)
  const start = () => { setA(p.intake); setBudget(p.targetBudget); setMode(p.mode); setOpen(true) }
  if (!open)
    return p.intake.done ? (
      <p className="note">{p.intake.lengthFt && p.intake.widthFt ? `Measured ${p.intake.lengthFt} × ${p.intake.widthFt} ft${p.intake.heightFt ? `, ${p.intake.heightFt} ft high` : ''}. ` : 'No measurements yet. '}{p.intake.goals && `Goals: ${p.intake.goals}. `}<button className="link" onClick={start}>Edit answers</button></p>
    ) : (
      <section className="card ask"><h2>Refine this estimate</h2><p>Answer a few questions about size, condition, goals and budget. No sizes have been assumed, so some quantities are blank until you do.</p><button className="btn primary" onClick={start}>Answer questions</button></section>
    )
  const num = (k: 'lengthFt' | 'widthFt' | 'heightFt') => (n: number | null) => setA({ ...a, [k]: n })
  return (
    <section className="card ask">
      <h2>Refine this estimate</h2>
      <form className="stack" onSubmit={(e) => {
        e.preventDefault()
        const n = store.applyIntake(p, { intake: { ...a, done: true }, targetBudget: budget, mode })
        setOpen(false)
        toast(n ? `Saved. Filled in ${plural(n, 'quantity', 'quantities')} from your measurements.` : 'Answers saved.')
      }}>
        <div className="fields">
          <Field label="Length (ft)"><NumInput value={a.lengthFt} onChange={num('lengthFt')} /></Field>
          <Field label="Width (ft)"><NumInput value={a.widthFt} onChange={num('widthFt')} /></Field>
          <Field label="Wall height (ft)" hint="Skip for outdoor areas."><NumInput value={a.heightFt} onChange={num('heightFt')} /></Field>
        </div>
        <Field label="Current condition" hint="Damage, leaks, age, what works and what doesn't."><textarea rows={2} value={a.condition} onChange={(e) => setA({ ...a, condition: e.target.value })} /></Field>
        <Field label="Goals" hint="What should be different when it's done?"><textarea rows={2} value={a.goals} onChange={(e) => setA({ ...a, goals: e.target.value })} /></Field>
        <div className="fields">
          <Field label="Most I want to spend"><NumInput prefix="$" value={budget} onChange={setBudget} /></Field>
          <Field label="DIY or hire out"><Select value={mode} options={MODES} onChange={setMode} /></Field>
        </div>
        <p className="note">Quantities are for a simple rectangle. They include extra for waste or a second coat, and don't subtract doors, windows or cabinets.</p>
        <div className="actions end"><button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary">Save answers</button></div>
      </form>
    </section>
  )
}

function Photos({ projectId }: { projectId: string }) {
  const photos = store.photosOf(projectId)
  const before = photos.find((p) => p.stage === 'before')
  const after = photos.find((p) => p.stage === 'after')
  const [busy, setBusy] = useState(false)
  const add = async (files: FileList) => {
    setBusy(true)
    let bad = 0
    for (const f of [...files]) {
      try { store.add('photos', { projectId, caption: '' }, await shrinkPhoto(f)) } catch { bad++ }
    }
    setBusy(false)
    if (bad) toast(`${plural(bad, 'photo')} couldn't be read. Try JPG or PNG.`)
  }
  return (
    <section className="card">
      <IconTitle icon="camera">Photos</IconTitle>
      {!photos.length && <p className="note">Add "before" shots, inspiration or product labels. Photos stay in this browser.</p>}
      {before && after ? <BeforeAfter before={before} after={after} />
        : photos.length > 0 && <p className="note">{before ? 'Now mark an "After" photo to compare them.' : after ? 'Now mark a "Before" photo to compare them.' : 'Mark one photo "Before" and one "After" to compare them with a slider.'}</p>}
      <div className="photos">{photos.map((ph) => <PhotoCard key={ph.id} ph={ph} all={photos} />)}</div>
      <label className="btn file">{busy ? 'Adding…' : 'Add photos'}<input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { const i = e.target; if (i.files?.length) void add(i.files).finally(() => { i.value = '' }) }} /></label>
    </section>
  )
}
function PhotoCard({ ph, all }: { ph: Photo; all: Photo[] }) {
  const url = usePhotoUrl(ph.id)
  // Each side of the slider holds one photo, so choosing a new one frees the old.
  const mark = (stage: 'before' | 'after') => store.together(() => {
    for (const x of all) if (x.id !== ph.id && x.stage === stage) store.patch(x, { stage: '' })
    store.patch(ph, { stage: ph.stage === stage ? '' : stage })
  })
  return (
    <figure>
      {url && <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={ph.caption || 'Project photo'} /></a>}
      <figcaption><button className="link" onClick={async () => { const c = await promptBox('Photo caption', ph.caption); if (c) store.patch(ph, { caption: c }) }}>{ph.caption || 'Add caption'}</button><button className="icon-btn" aria-label="Delete photo" onClick={() => void deleteRec(ph)}>✕</button></figcaption>
      <div className="stages" role="group" aria-label="Use in before and after">{(['before', 'after'] as const).map((x) => <button key={x} className="btn small" aria-pressed={ph.stage === x} onClick={() => mark(x)}>{x === 'before' ? 'Before' : 'After'}</button>)}</div>
    </figure>
  )
}
