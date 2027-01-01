import { estimate, lineTotal } from '../lib/estimate'
import { proFlags } from '../lib/flags'
import { dateLabel, money, today } from '../lib/format'
import { useStore } from '../store/store'
import type { Material } from '../types'
import { Chips } from '../ui/swatches'
import { shoppingRows } from './Shopping'

const Bar = ({ back }: { back: string }) => <div className="actions noprint"><a className="btn" href={back}>← Back</a><button className="btn primary" onClick={() => print()}>Print or save as PDF</button></div>
const Row = ({ m }: { m: Material }) => { const l = lineTotal(m); return <tr><td>{m.purchased ? '☑' : '☐'}</td><td>{m.item}</td><td>{m.qty == null ? '' : `${m.qty} ${m.unit}`}</td><td>{m.unitCost == null ? '' : money(m.unitCost)}</td><td>{l == null ? 'Needs estimate' : money(l)}</td><td className="wrap">{m.store}</td></tr> }
const Head = () => <thead><tr><th /><th>Item</th><th>Quantity</th><th>Unit cost</th><th>Total</th><th>Store or link</th></tr></thead>

export function Print({ what, id }: { what: string; id?: string }) {
  const s = useStore()
  if (what === 'shopping') {
    const rows = shoppingRows(id)
    return (
      <div className="sheet"><Bar back="#/shopping" /><h1>Shopping list{id && `: ${s.areaName(id)}`}</h1><p>{dateLabel(today())}</p>
        {[...new Set(rows.map((r) => r.projectId))].map((pid) => { const mine = rows.filter((r) => r.projectId === pid); return <section key={pid}><h2>{mine[0].project}</h2><table><Head /><tbody>{mine.map((r) => <Row key={r.m.id} m={r.m} />)}</tbody></table></section> })}
        <p><b>Total: {money(rows.reduce((a, r) => a + (lineTotal(r.m) ?? 0), 0))}</b>, not counting items that need estimates. Rough prices, not quotes.</p>
      </div>
    )
  }
  const p = s.get('projects', id)
  if (!p) return <p>This project isn't here. <a href="#/projects">All projects</a></p>
  const mats = s.materialsOf(p.id)
  const tasks = s.tasksOf(p.id)
  const e = estimate(p, mats)
  const flags = proFlags([p.name, p.description, ...tasks.map((t) => t.text), ...mats.map((m) => m.item)])
  return (
    <div className="sheet">
      <Bar back={`#/projects/${p.id}`} />
      <h1>{p.name}</h1>
      <p>{s.areaName(p.areaId)} · {p.status} · {p.priority} priority · {p.mode}{p.targetDate && ` · Target ${dateLabel(p.targetDate)}`}{p.style && ` · ${p.style}`}</p>
      {p.description && <p className="pre">{p.description}</p>}
      {p.notes && <p className="pre">{p.notes}</p>}
      <Chips colors={p.colors} />
      {flags.length > 0 && <p><b>May need a licensed pro or permit:</b> {flags.join(', ')}</p>}
      <h2>Tasks</h2><ul className="checks">{tasks.map((t) => <li key={t.id}>{t.done ? '☑' : '☐'} {t.text}</li>)}</ul>
      <h2>Materials</h2>{mats.length ? <table><Head /><tbody>{mats.map((m) => <Row key={m.id} m={m} />)}</tbody></table> : <p>Needs estimate</p>}
      <h2>Budget</h2>
      <p>Materials {money(e.materials)} · Labor {e.laborMissing ? 'needs estimate' : money(e.labor)} · Contingency ({p.contingency}%) {money(e.contingency)}</p>
      <p><b>Estimated total: {e.state === 'none' ? 'Needs estimate' : money(e.total) + (e.state === 'partial' ? ' so far' : '')}</b>{p.actual != null && ` · Actual spent ${money(p.actual)}`}</p>
      <p>Rough estimate, not a quote.</p>
    </div>
  )
}
