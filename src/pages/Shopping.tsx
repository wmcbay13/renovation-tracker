import { useState } from 'react'
import { downloadCsv, shoppingCsv } from '../lib/csv'
import { lineTotal } from '../lib/estimate'
import { money, plural, safeUrl } from '../lib/format'
import { store, useStore } from '../store/store'
import { toast } from '../ui/feedback'
import { Empty, IconTitle, roomIcon, Select } from '../ui/parts'

/** Unpurchased materials from active projects, in project order. */
export const shoppingRows = (areaId: string | null = null) =>
  store.list('projects').filter((p) => p.status !== 'Done' && (!areaId || p.areaId === areaId))
    .flatMap((p) => store.materialsOf(p.id).filter((m) => !m.purchased).map((m) => ({ m, project: p.name, projectId: p.id })))

export function Shopping() {
  useStore()
  const [area, setArea] = useState<string | null>(null)
  const rows = shoppingRows(area)
  const total = rows.reduce((a, r) => a + (lineTotal(r.m) ?? 0), 0)
  const missing = rows.filter((r) => lineTotal(r.m) == null).length
  const ids = [...new Set(rows.map((r) => r.projectId))]
  return (
    <>
      <div className="head"><h1>Shopping list</h1><div className="actions"><a className="btn" href={'#/print/shopping' + (area ? '/' + area : '')}>Print</a><button className="btn" onClick={() => downloadCsv('shopping-list.csv', shoppingCsv(rows))}>CSV</button></div></div>
      <div className="filters"><AllAreas value={area} onChange={setArea} /></div>
      {rows.length ? <p><b>{plural(rows.length, 'item')}</b>, about <b>{money(total)}</b>{missing > 0 && <> plus <span className="tag warn">{plural(missing, 'item')} need estimates</span></>}</p>
        : <Empty icon="shopping" title="Nothing to buy"><p>Materials you add to projects show up here until you check them off.</p><a className="btn" href="#/projects">Go to projects</a></Empty>}
      {ids.map((id) => {
        const mine = rows.filter((r) => r.projectId === id)
        return (
          <section className="card" key={id}>
            <IconTitle icon={roomIcon(store.areaName(store.get('projects', id)?.areaId ?? null))}><a href={`#/projects/${id}`}>{mine[0].project}</a></IconTitle>
            <ul className="rows">{mine.map(({ m }) => {
              const line = lineTotal(m)
              const url = safeUrl(m.store)
              return (
                <li key={m.id}><label className="grow check"><input type="checkbox" checked={false} onChange={() => { store.patch(m, { purchased: true }); toast(`Bought "${m.item}"`, () => store.patch(m, { purchased: false })) }} />
                  <span>{m.item}<small>{m.qty == null ? 'Quantity needed' : `${m.qty} ${m.unit}`}{m.store && !url && ` · ${m.store}`}</small></span></label>
                  {url && <a href={url} target="_blank" rel="noopener noreferrer">Link</a>}
                  {line == null ? <span className="tag warn">Needs estimate</span> : <b>{money(line)}</b>}</li>
              )
            })}</ul>
          </section>
        )
      })}
      {rows.length > 0 && <p className="note">Prices are rough estimates, not quotes.</p>}
    </>
  )
}
const AllAreas = ({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) => (
  <label className="check">Area <Select label="Filter by area" value={value ?? ""} onChange={(v) => onChange(v || null)} options={[["", "All areas"], ...store.list("areas").map((a): [string, string] => [a.id, a.name])]} /></label>
)
