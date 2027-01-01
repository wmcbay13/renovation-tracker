import { useState } from 'react'
import { store, useStore } from '../store/store'
import { STATUSES, type Status } from '../types'
import { Modal, promptBox } from '../ui/feedback'
import { AddBox, Empty, Icon, ItemMenu, roomIcon } from '../ui/parts'
import { FilterBar, matches, NewProject, NO_FILTERS, ProjectCard, sortProjects, type Filters } from '../ui/project'

export function Projects({ status }: { status?: string }) {
  const s = useStore()
  const [f, setF] = useState<Filters>({ ...NO_FILTERS, status: status ?? '' })
  const [view, setView] = useState<'cards' | 'board'>('cards')
  const [dlg, setDlg] = useState<'new' | 'areas' | null>(null)
  const all = sortProjects(s.list('projects'))
  const shown = all.filter((p) => matches(p, f))
  const areas = s.list('areas')
  return (
    <>
      <div className="head"><h1>Projects</h1><div className="actions"><button className="btn" onClick={() => setDlg('areas')}>Manage areas</button><button className="btn primary" onClick={() => setDlg('new')}>New project</button></div></div>
      {dlg === 'areas' && (
        <section className="card">
          <div className="head"><h2>Areas</h2><button className="btn small" onClick={() => setDlg(null)}>Done</button></div>
          <ul className="rows">{areas.map((a) => <li key={a.id}><span className="badge"><Icon name={roomIcon(a.name)} /></span><span className="grow">{a.name}</span>
            <ItemMenu rec={a} siblings={areas} extra={[['Rename', async () => { const name = await promptBox('Rename area', a.name); if (name) store.patch(a, { name }) }]]} /></li>)}</ul>
          <AddBox label="New area name" onAdd={(name) => store.add('areas', { name })} />
        </section>
      )}
      <div className="seg" role="group" aria-label="View">{(['cards', 'board'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{v === 'cards' ? 'Cards' : 'Status board'}</button>)}</div>
      <FilterBar f={f} set={setF} />
      {!shown.length && <Empty icon="projects" title={all.length ? 'Nothing matches these filters' : 'No projects yet'}><p>{all.length ? 'Try clearing a filter.' : 'Create one, or start from a template with tasks and materials filled in.'}</p></Empty>}
      {view === 'cards' ? (
        <div className="grid">{shown.map((p) => <ProjectCard key={p.id} p={p} siblings={shown.filter((x) => x.pinned === p.pinned)} />)}</div>
      ) : shown.length > 0 && (
        <div className="board">{STATUSES.map((st: Status) => {
          const col = shown.filter((p) => p.status === st)
          return (
            <section key={st} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const p = store.get('projects', e.dataTransfer.getData('text/project')); if (p && p.status !== st) store.patch(p, { status: st }) }}>
              <h2>{st} <small>{col.length}</small></h2>
              {col.map((p) => <ProjectCard key={p.id} p={p} compact siblings={col.filter((x) => x.pinned === p.pinned)} />)}
              {!col.length && <p className="note">Nothing here</p>}
            </section>
          )
        })}</div>
      )}
      {dlg === 'new' && <Modal title="New project" onClose={() => setDlg(null)}><NewProject onDone={() => setDlg(null)} /></Modal>}
    </>
  )
}
