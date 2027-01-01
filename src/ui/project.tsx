import { useState } from 'react'
import { go } from '../lib/router'
import { dateLabel } from '../lib/format'
import { estimate } from '../lib/estimate'
import { store, newProject } from '../store/store'
import { PRIORITIES, STATUSES, type Project } from '../types'
import { dress } from '../data/rooms'
import { roomOf } from '../data/templates'
import { RoomScene } from './scene'
import { AreaLine, AreaSelect, BudgetLine, Icon, ItemMenu, Progress, Select, SpendBar, StatusTag } from './parts'

export const BUDGETS = [['', 'Any budget'], ['none', 'Needs estimate'], ['0-500', 'Under $500'], ['500-2500', '$500 to $2,500'], ['2500-10000', '$2,500 to $10,000'], ['10000-', '$10,000 and up']] as [string, string][]
export interface Filters { area: string; status: string; priority: string; budget: string }
export const NO_FILTERS: Filters = { area: '', status: '', priority: '', budget: '' }
export function matches(p: Project, f: Filters) {
  if (f.area && (f.area === 'none' ? !!store.get('areas', p.areaId) : p.areaId !== f.area)) return false
  if ((f.status && p.status !== f.status) || (f.priority && p.priority !== f.priority)) return false
  if (!f.budget) return true
  const e = estimate(p, store.materialsOf(p.id))
  if (f.budget === 'none') return e.state !== 'full'
  if (e.state === 'none') return false
  const [lo, hi] = f.budget.split('-').map(Number)
  return e.total >= lo && (!hi || e.total < hi)
}
export function FilterBar({ f, set }: { f: Filters; set: (f: Filters) => void }) {
  const on = (k: keyof Filters) => (v: string) => set({ ...f, [k]: v })
  return (
    <div className="filters">
      <Select label="Filter by area" value={f.area} onChange={on('area')} options={[['', 'All areas'], ...store.list('areas').map((a): [string, string] => [a.id, a.name]), ['none', 'No area']]} />
      <Select label="Filter by status" value={f.status} onChange={on('status')} options={[['', 'Any status'], ...STATUSES]} />
      <Select label="Filter by priority" value={f.priority} onChange={on('priority')} options={[['', 'Any priority'], ...PRIORITIES]} />
      <Select label="Filter by budget" value={f.budget} onChange={on('budget')} options={BUDGETS} />
      {Object.values(f).some(Boolean) && <button className="btn small" onClick={() => set(NO_FILTERS)}>Clear filters</button>}
    </div>
  )
}

export function ProjectCard({ p, siblings, compact }: { p: Project; siblings?: Project[]; compact?: boolean }) {
  const tasks = store.tasksOf(p.id)
  const room = roomOf(store.areaName(p.areaId)) ?? roomOf(p.name) ?? 'living'
  return (
    <article className="card project" draggable={compact} onDragStart={(e) => e.dataTransfer.setData('text/project', p.id)}>
      {!compact && <div className="art"><RoomScene room={room} parts={p.colors.length ? dress(room, p.colors) : undefined} fill /></div>}
      <header>
        <div>
          <AreaLine id={p.areaId} />
          <h3>{p.pinned && <span className="pin" title="Pinned"><Icon name="pin" fill /><span className="sr">Pinned </span></span>}<a href={`#/projects/${p.id}`}>{p.name}</a></h3>
        </div>
        <ItemMenu rec={p} siblings={siblings} extra={[[p.pinned ? 'Unpin' : 'Pin to top', () => store.patch(p, { pinned: !p.pinned })]]} onCopy={(c) => go('projects/' + c.id)} />
      </header>
      {!compact && <div className="tags"><StatusTag s={p.status} /><span className="tag">{p.priority} priority</span>{p.targetDate && <span className="tag">{dateLabel(p.targetDate)}</span>}</div>}
      <Progress done={tasks.filter((t) => t.done).length} total={tasks.length} />
      <BudgetLine p={p} />
      <SpendBar p={p} />
      {compact && <Select label={`Status of ${p.name}`} value={p.status} options={STATUSES} onChange={(status) => store.patch(p, { status })} />}
    </article>
  )
}
/** Pinned first, then the user's own order. */
export const sortProjects = (ps: Project[]) => [...ps].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.order - b.order)

export function NewProject({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [area, setArea] = useState<string | null>(null)
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; const p = store.add('projects', newProject(name.trim(), { areaId: area })); onDone(); go('projects/' + p.id) }}>
      <label className="field"><span>Project name</span><input autoFocus required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>Area</span><AreaSelect value={area} onChange={setArea} /></label>
      <div className="actions end"><a className="btn" href="#/inspiration/templates" onClick={onDone}>Start from a template</a><button className="btn primary">Create project</button></div>
    </form>
  )
}
