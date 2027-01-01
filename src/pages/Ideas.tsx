import { useState } from 'react'
import { go } from '../lib/router'
import { store, useStore } from '../store/store'
import type { Idea, List } from '../types'
import { promptBox, toast } from '../ui/feedback'
import { AddBox, AreaLine, AreaSelect, Empty, Field, GrowInput, ItemMenu, Select } from '../ui/parts'
import { Chips, StyleSelect, SwatchPicker } from '../ui/swatches'

/** Ideas not yet turned into a project that still exists. */
export const openIdeas = () => store.list('ideas').filter((i) => !store.get('projects', i.projectId))

export function Ideas({ tab }: { tab?: string }) {
  const s = useStore()
  const ideas = openIdeas()
  const lists = s.list('lists')
  const onLists = tab === 'lists'
  return (
    <>
      <h1>{onLists ? 'Lists' : 'Ideas'}</h1>
      <nav className="seg" aria-label="Ideas and lists"><a href="#/ideas" aria-current={!onLists ? 'page' : undefined}>Ideas</a><a href="#/ideas/lists" aria-current={onLists ? 'page' : undefined}>My lists</a></nav>
      {onLists ? (
        <>
          <AddBox label="New list name" button="Add list" onAdd={(name) => store.add('lists', { name })} />
          {!lists.length && <Empty icon="tasks" title="No lists yet"><p>Make one for anything, such as "Someday" or "Weekend Jobs".</p></Empty>}
          <div className="grid">{lists.map((l) => <ListCard key={l.id} l={l} all={lists} />)}</div>
        </>
      ) : (
        <>
          <p className="note">For things you haven't committed to. Turn any idea into a project when you're ready.</p>
          <AddBox label="New idea" button="Add idea" onAdd={(name) => store.add('ideas', { name, areaId: null, notes: '', colors: [], style: '', projectId: null })} />
          {!ideas.length && <Empty icon="ideas" title="No ideas yet"><p>Jot one down above, or let the app suggest something.</p><a className="btn" href="#/inspiration/inspire">Inspire me</a></Empty>}
          <div className="grid">{ideas.map((i) => <IdeaCard key={i.id} i={i} all={ideas} />)}</div>
        </>
      )}
    </>
  )
}

function IdeaCard({ i, all }: { i: Idea; all: Idea[] }) {
  const [open, setOpen] = useState(false)
  const set = (x: Partial<Idea>) => store.patch(i, x)
  return (
    <article className="card stack">
      <header><div><AreaLine id={i.areaId} /><h3>{i.name}</h3></div><ItemMenu rec={i} siblings={all} extra={[['Edit', () => setOpen(true)]]} /></header>
      {open ? (
        <>
          <Field label="Name"><input value={i.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Area"><AreaSelect value={i.areaId} onChange={(areaId) => set({ areaId })} /></Field>
          <Field label="Notes"><textarea rows={3} value={i.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          <SwatchPicker colors={i.colors} onChange={(colors) => set({ colors })} />
          <Field label="Design style"><StyleSelect value={i.style} onChange={(style) => set({ style })} /></Field>
        </>
      ) : (
        <>{i.notes && <p className="pre">{i.notes}</p>}{i.style && <span className="tag">{i.style}</span>}<Chips colors={i.colors} /></>
      )}
      <div className="actions">
        <button className="btn primary" onClick={() => { const p = store.convertIdea(i); go('projects/' + p.id); toast(`"${i.name}" is now a project`, () => { store.undoConvert(i.id, p.id); go('ideas') }) }}>Make it a project</button>
        <button className="btn" onClick={() => setOpen(!open)}>{open ? 'Done' : 'Edit'}</button>
      </div>
    </article>
  )
}

function ListCard({ l, all }: { l: List; all: List[] }) {
  const items = store.list('listItems').filter((i) => i.listId === l.id)
  const links: [string, string][] = [...store.list('projects'), ...openIdeas()].map((r) => [r.id, `${r.kind === 'ideas' ? 'Idea' : 'Project'}: ${r.name}`])
  /** What an item links to. An idea that became a project leads to the project. */
  const linked = (id: string | null) => { const idea = store.get('ideas', id); return store.get('projects', idea?.projectId ?? id) ?? idea }
  return (
    <article className="card">
      <header><h3>{l.name}</h3><ItemMenu rec={l} siblings={all} extra={[['Rename', async () => { const name = await promptBox('Rename list', l.name); if (name) store.patch(l, { name }) }]]} /></header>
      <ul className="rows">{items.map((i) => {
        const r = linked(i.refId)
        return (
          <li key={i.id} className={i.done ? 'done' : ''}>
            <input type="checkbox" aria-label={`Done: ${r?.name ?? i.text}`} checked={i.done} onChange={() => store.patch(i, { done: !i.done })} />
            {r ? <a className="grow strike" href={r.kind === 'projects' ? `#/projects/${r.id}` : '#/ideas'}>{r.name}</a>
              : <GrowInput className="inline grow" label="List item" value={i.text} onChange={(text) => store.patch(i, { text })} />}
            <ItemMenu rec={i} siblings={items} />
          </li>
        )
      })}</ul>
      {!items.length && <p className="note">This list is empty.</p>}
      <AddBox label={`Add to ${l.name}`} onAdd={(text) => store.add('listItems', { listId: l.id, text, done: false, refId: null })} />
      {links.length > 0 && <Select label={`Link a project or idea to ${l.name}`} value="" options={[['', 'Link a project or idea…'], ...links]} onChange={(id) => { const r = linked(id); if (r) store.add('listItems', { listId: l.id, text: r.name, done: false, refId: r.id }) }} />}
    </article>
  )
}
