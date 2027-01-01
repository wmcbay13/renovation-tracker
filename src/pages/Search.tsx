import { useState } from 'react'
import { plural } from '../lib/format'
import { store, useStore } from '../store/store'
import { useLibrary } from '../ui/library'
import { Empty } from '../ui/parts'
import { FilterBar, matches, NO_FILTERS, ProjectCard, type Filters } from '../ui/project'
import { openIdeas } from './Ideas'

export function Search() {
  useStore()
  const lib = useLibrary()
  const [q, setQ] = useState('')
  const [f, setF] = useState<Filters>(NO_FILTERS)
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const filtering = Object.values(f).some(Boolean)
  const active = words.length > 0 || filtering
  const hit = (...xs: string[]) => { const s = xs.join(' ').toLowerCase(); return words.every((w) => s.includes(w)) }
  const pool = store.list('projects').filter((p) => matches(p, f))
  const projects = pool.filter((p) => hit(p.name, p.description, p.notes, p.style, store.areaName(p.areaId), p.intake.goals, p.intake.condition, ...p.colors.map((c) => c.name)))
  // Everything but projects needs a search word; filters alone would list it all.
  const parts = words.length ? pool.flatMap((p) => [
    ...store.tasksOf(p.id).filter((t) => hit(t.text)).map((t) => ({ id: t.id, text: t.text, where: `Task in ${p.name}`, href: `#/projects/${p.id}` })),
    ...store.materialsOf(p.id).filter((m) => hit(m.item, m.store)).map((m) => ({ id: m.id, text: m.item, where: `Material in ${p.name}`, href: `#/projects/${p.id}` })),
  ]) : []
  const others = words.length && !filtering ? [
    ...openIdeas().filter((i) => hit(i.name, i.notes, i.style, store.areaName(i.areaId))).map((i) => ({ id: i.id, text: i.name, where: 'Idea', href: '#/ideas' })),
    ...store.list('lists').flatMap((l) => [
      ...(hit(l.name) ? [{ id: l.id, text: l.name, where: 'List', href: '#/ideas/lists' }] : []),
      ...store.list('listItems').filter((i) => i.listId === l.id && hit(i.text)).map((i) => ({ id: i.id, text: i.text, where: `In list ${l.name}`, href: '#/ideas/lists' })),
    ]),
    ...lib.colors.filter((c) => hit(c.name, c.family, c.hex)).map((c) => ({ id: c.id, text: c.name, where: 'Color', href: '#/inspiration/colors' })),
    ...lib.styles.filter((x) => hit(x.name, x.description)).map((x) => ({ id: x.id, text: x.name, where: 'Style', href: '#/inspiration/styles' })),
    ...lib.templates.filter((x) => hit(x.name, x.description)).map((x) => ({ id: x.id, text: x.name, where: 'Template', href: '#/inspiration/templates' })),
  ] : []
  const rows = [...parts, ...others]
  return (
    <>
      <h1>Search</h1>
      <input type="search" className="bigsearch" autoFocus aria-label="Search everything" placeholder="Search projects, materials, ideas, colors…" value={q} onChange={(e) => setQ(e.target.value)} />
      <FilterBar f={f} set={setF} />
      {!active ? <Empty icon="search" title="Find anything"><p>Search everything in the app, or use the filters to narrow your projects.</p></Empty>
        : <p className="note" role="status">{plural(projects.length + rows.length, 'result')}{filtering && ' (filters limit results to projects, their tasks and materials)'}</p>}
      {active && <div className="grid">{projects.map((p) => <ProjectCard key={p.id} p={p} />)}</div>}
      {rows.length > 0 && <ul className="card plain">{rows.map((r) => <li key={r.id}><a href={r.href}>{r.text}</a><small>{r.where}</small></li>)}</ul>}
    </>
  )
}
