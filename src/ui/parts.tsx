import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { estimate } from '../lib/estimate'
import { money } from '../lib/format'
import { store } from '../store/store'
import type { Project, Rec, Status } from '../types'
import { confirmBox, Modal, toast } from './feedback'

const ICONS = {
  home: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6',
  projects: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z',
  ideas: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.100h5c0-.9.4-1.6 1-2.100A6 6 0 0 0 12 3z',
  inspire: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.800H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 11h.01M10.5 7.500h.01M15 7.500h.01',
  shopping: 'M4 5h2l2 10h9l2-7H7M9 19h.01M16 19h.01',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4',
  star: 'm12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.200L12 17l-5.6 3.1 1.2-6.200L3 9.600l6.3-.8z',
  pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7',
}
export const Icon = ({ name, fill }: { name: keyof typeof ICONS; fill?: boolean }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[name]} /></svg>
)

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}
export function Select<T extends string>({ value, options, onChange, label }: {
  value: T; options: readonly (T | [T, string])[]; onChange: (v: T) => void; label?: string
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => { const [v, l] = typeof o === 'string' ? [o, o] : o; return <option key={v} value={v}>{l}</option> })}
    </select>
  )
}
export function AreaSelect({ value, onChange, label }: { value: string | null; onChange: (id: string | null) => void; label?: string }) {
  const areas = store.list('areas')
  const known = value && !areas.some((a) => a.id === value) ? store.get('areas', value) : null
  return <Select label={label} value={areas.some((a) => a.id === value) || known ? value! : ''} onChange={(v) => onChange(v || null)}
    options={[['', 'No area'], ...areas.map((a): [string, string] => [a.id, a.name]), ...(known ? [[known.id, known.name + ' (archived)'] as [string, string]] : [])]} />
}

/** Number box that allows blank, and keeps half-typed text like "1." while you type. */
export function NumInput({ value, onChange, label, prefix, placeholder }: {
  value: number | null; onChange: (n: number | null) => void; label?: string; prefix?: string; placeholder?: string
}) {
  const [text, setText] = useState(value?.toString() ?? '')
  const parse = (s: string) => {
    const c = s.replace(/[$,\s]/g, '')
    return c === '' ? null : /^(\d+\.?\d*|\.\d+)$/.test(c) ? Number(c) : undefined
  }
  useEffect(() => {
    if (parse(text) !== value) setText(value?.toString() ?? '')
  }, [value])
  const bad = parse(text) === undefined
  return (
    <span className="num">
      {prefix && <i>{prefix}</i>}
      <input inputMode="decimal" aria-label={label} aria-invalid={bad} placeholder={placeholder} value={text}
        onChange={(e) => { setText(e.target.value); const n = parse(e.target.value); if (n !== undefined) onChange(n) }}
        onBlur={() => { if (bad) { setText(value?.toString() ?? ''); toast('Please enter a number, such as 12 or 12.50.') } }} />
    </span>
  )
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="empty"><h3>{title}</h3>{children}</div>
)
export const StatusTag = ({ s }: { s: Status }) => <span className={'tag s-' + s.replace(' ', '').toLowerCase()}>{s}</span>
export const Progress = ({ done, total }: { done: number; total: number }) => (
  <div className="progress">
    <progress value={done} max={total || 1} aria-label="Tasks done" />
    <small>{total ? `${done} of ${total} tasks done` : 'No tasks yet'}</small>
  </div>
)
/** One line of budget for cards: total, running total, or a starting range, never an unexplained zero. */
export function BudgetLine({ p }: { p: Project }) {
  const e = estimate(p, store.materialsOf(p.id))
  const range = p.rangeLow != null && p.rangeHigh != null ? `${money(p.rangeLow)}–${money(p.rangeHigh)}` : null
  if (e.state === 'full') return <div className="budget-line"><b>{money(e.total)}</b> <small>rough estimate</small></div>
  return (
    <div className="budget-line">
      {e.state === 'partial' && <b>{money(e.total)} so far</b>} <span className="tag warn">Needs estimate</span>
      {range && <small>Rough starting range {range}</small>}
    </div>
  )
}

const NOUN: Record<Rec['kind'], string> = {
  areas: 'area', projects: 'project', tasks: 'task', materials: 'material', photos: 'photo', ideas: 'idea',
  lists: 'list', listItems: 'item', library: 'library item', favorites: 'favorite',
}
export const recName = (r: Rec) =>
  ('name' in r && r.name) || ('text' in r && r.text) || (r.kind === 'materials' && r.item) || (r.kind === 'library' && r.item.name) || (r.kind === 'photos' && r.caption) || `Untitled ${NOUN[r.kind]}`

export async function deleteRec(r: Rec, after?: () => void) {
  const extra: Partial<Record<Rec['kind'], string>> = {
    areas: 'Its projects and ideas stay, but will show "No area".', projects: 'Its tasks, materials and photos go with it.', lists: 'Its items go with it.',
  }
  const ok = await confirmBox({ title: `Delete this ${NOUN[r.kind]}?`, body: `"${recName(r)}" will be removed. ${extra[r.kind] ?? ''} You can undo right away, or restore it from Settings for 30 days.`, action: 'Delete', danger: true })
  if (!ok) return
  after?.()
  store.setDeleted([r.id], true)
  toast(`Deleted "${recName(r)}"`, () => store.setDeleted([r.id], false))
}

/** The ⋯ button every item shares: extra actions, move, duplicate, archive, delete. */
export function ItemMenu({ rec, siblings, extra = [], onGone, onCopy }: {
  rec: Rec; siblings?: Rec[]; extra?: [string, () => void][]; onGone?: () => void; onCopy?: (r: Rec) => void
}) {
  const [open, setOpen] = useState(false)
  const i = siblings?.findIndex((s) => s.id === rec.id) ?? -1
  const run = (f: () => void) => () => { setOpen(false); f() }
  return (
    <>
      <button className="icon-btn" aria-label={`Options for ${recName(rec)}`} onClick={() => setOpen(true)}>⋯</button>
      {open && (
        <Modal title={recName(rec)} onClose={() => setOpen(false)}>
          <div className="menu">
            {extra.map(([l, f]) => <button key={l} onClick={run(f)}>{l}</button>)}
            {/* Stays open while moving, so an item can go several places without reopening the menu. */}
            {siblings && siblings.length > 1 && i >= 0 && <p className="note" role="status">Position {i + 1} of {siblings.length}</p>}
            {siblings && <button disabled={i <= 0} onClick={() => store.move(rec, siblings, -1)}>Move up</button>}
            {siblings && <button disabled={i < 0 || i === siblings.length - 1} onClick={() => store.move(rec, siblings, 1)}>Move down</button>}
            <button onClick={run(async () => { const c = await store.duplicate(rec); toast(`Copied "${recName(rec)}"`, () => store.setDeleted([c.id], true)); onCopy?.(c) })}>Duplicate</button>
            <button onClick={run(() => { onGone?.(); store.patch(rec, { archived: true }); toast(`Archived "${recName(rec)}"`, () => store.patch(rec, { archived: false })) })}>Archive</button>
            <button className="danger-text" onClick={run(() => void deleteRec(rec, onGone))}>Delete</button>
          </div>
        </Modal>
      )}
    </>
  )
}

export function AddBox({ label, onAdd, button = 'Add' }: { label: string; onAdd: (text: string) => void; button?: string }) {
  const [v, setV] = useState('')
  const id = useId()
  return (
    <form className="addbox" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV('') } }}>
      <label htmlFor={id} className="sr">{label}</label>
      <input id={id} placeholder={label} value={v} maxLength={200} onChange={(e) => setV(e.target.value)} />
      <button className="btn">{button}</button>
    </form>
  )
}

/** Single-line text that wraps and grows, so long names stay readable on a phone. */
export function GrowInput({ value, onChange, label, className, max = 200 }: { value: string; onChange: (v: string) => void; label: string; className: string; max?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    let width = 0
    const fit = () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px' }
    fit()
    const watch = new ResizeObserver(() => { if (el.offsetWidth !== width) { width = el.offsetWidth; fit() } })
    watch.observe(el)
    return () => watch.disconnect()
  }, [value])
  return <textarea ref={ref} rows={1} className={'growing ' + className} aria-label={label} maxLength={max} value={value}
    onChange={(e) => onChange(e.target.value.replace(/\n+/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
}
