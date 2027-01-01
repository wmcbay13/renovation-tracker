import { estimate } from '../lib/estimate'
import { dateLabel, money, plural, today } from '../lib/format'
import { ProjectCard } from '../ui/project'
import { RoomScene } from '../ui/scene'
import { Empty, Icon, IconTitle, StatusTag } from '../ui/parts'
import { useStore } from '../store/store'
import { STATUSES } from '../types'

export function Dashboard() {
  const s = useStore()
  const all = s.list('projects')
  const pinned = all.filter((p) => p.pinned)
  const est = all.map((p) => ({ p, e: estimate(p, s.materialsOf(p.id)) }))
  const total = est.reduce((a, x) => a + x.e.total, 0)
  const spent = all.reduce((a, p) => a + (p.actual ?? 0), 0)
  const gaps = est.filter((x) => x.e.state !== 'full').length
  const rows = est.filter((x) => x.e.total > 0 || x.p.actual)
  const top = Math.max(1, ...rows.map((x) => Math.max(x.e.total, x.p.actual ?? 0)))
  const dates = all.filter((p) => p.targetDate && p.status !== 'Done').sort((a, b) => a.targetDate.localeCompare(b.targetDate)).slice(0, 6)
  if (!all.length) return <><h1>{s.state.meta.homeName}</h1><Empty title="No projects yet"><p>Start with something small, or let the app suggest an idea.</p><a className="btn primary" href="#/projects">Add a project</a> <a className="btn" href="#/inspiration/inspire">Inspire me</a></Empty></>
  return (
    <>
      <section className="hero">
        <div className="text"><h1>{s.state.meta.homeName}</h1><p>{plural(all.filter((p) => p.status !== 'Done').length, 'project')} on the go. What would you like to try next?</p><div className="actions"><a className="btn primary" href="#/preview"><Icon name="preview" />Try colors</a><a className="btn" href="#/inspiration/inspire"><Icon name="ideas" />Inspire me</a></div></div>
        <div className="pic"><RoomScene room="exterior" fill /></div>
      </section>
      {pinned.length > 0 && <section><IconTitle icon="pin">Pinned</IconTitle><div className="grid">{pinned.map((p) => <ProjectCard key={p.id} p={p} siblings={pinned} />)}</div></section>}
      <section>
        <IconTitle icon="projects">Projects by status</IconTitle>
        <div className="tiles">{STATUSES.map((st) => <a key={st} className="tile" href={`#/projects/status/${st}`}><b>{all.filter((p) => p.status === st).length}</b><StatusTag s={st} /></a>)}</div>
      </section>
      <div className="two">
        <section className="card">
          <IconTitle icon="money">Estimated and actual spend</IconTitle>
          <div className="tiles"><div className="tile"><b>{est.every((x) => x.e.state === 'none') ? 'Needs estimate' : money(total)}</b><small>Estimated</small></div><div className="tile"><b>{money(spent)}</b><small>Actually spent</small></div></div>
          {gaps > 0 && <p className="note">{plural(gaps, 'project')} still {gaps === 1 ? 'needs' : 'need'} figures, so the estimate is incomplete.</p>}
          {rows.length > 0 && (
            <>
              <div className="legend"><span><i className="est" />Estimated</span><span><i className="act" />Spent</span></div>
              <ul className="bars">{rows.map(({ p, e }) => (
                <li key={p.id}>
                  <a href={`#/projects/${p.id}`}>{p.name}</a>
                  <div title={`${p.name}: ${e.state === 'none' ? 'needs estimate' : `estimated ${money(e.total)}`}`}><i className="est" style={{ width: `${(e.total / top) * 70}%` }} /><small>{e.state === 'none' ? 'Needs estimate' : money(e.total)}{e.state === 'partial' && ' so far'}</small></div>
                  <div title={`${p.name}: spent ${money(p.actual ?? 0)}`}><i className="act" style={{ width: `${((p.actual ?? 0) / top) * 70}%` }} /><small>{p.actual == null ? 'Nothing recorded' : money(p.actual)}</small></div>
                </li>))}
              </ul>
            </>
          )}
        </section>
        <section className="card">
          <IconTitle icon="calendar">Upcoming dates</IconTitle>
          {dates.length ? <ul className="plain">{dates.map((p) => (
            <li key={p.id}><a href={`#/projects/${p.id}`}>{p.name}</a><span className={p.targetDate < today() ? 'overdue' : ''}>{dateLabel(p.targetDate)}{p.targetDate < today() && ' (past due)'}</span></li>))}
          </ul> : <p className="note">No target dates yet. Add one on any project page and it will appear here.</p>}
        </section>
      </div>
    </>
  )
}
