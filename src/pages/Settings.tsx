import { useEffect, useState } from 'react'
import { importCopy, importReplace, makeBackup, readBackup, type Backup } from '../lib/backup'
import { download } from '../lib/csv'
import { plural, timeLabel, today } from '../lib/format'
import { KEEP_DELETED_DAYS, store, useStore } from '../store/store'
import { confirmBox, Modal, toast } from '../ui/feedback'
import { setTheme, useTheme, type ThemeChoice } from '../lib/theme'
import { deleteRec, Field, IconTitle, recName } from '../ui/parts'

export async function exportBackup() {
  await store.flush()
  try {
    download(`renovation-backup-${today()}.zip`, await makeBackup(store), 'application/zip')
    store.setMeta({ lastBackup: Date.now() })
    toast('Backup downloaded. Keep it somewhere safe.')
  } catch {
    toast('The backup could not be made. Your projects are unchanged.')
  }
}

export function Settings() {
  const s = useStore()
  const [b, setB] = useState<Backup | null>(null)
  const { choice } = useTheme()
  const [kept, setKept] = useState<boolean | null>(null)
  useEffect(() => { void navigator.storage?.persisted?.().then(setKept) }, [])
  const all = [...s.state.recs.values()].filter((r) => r.kind !== 'favorites')
  const archived = all.filter((r) => r.archived && !r.deletedAt)
  const deleted = all.filter((r) => r.deletedAt).sort((x, y) => y.deletedAt! - x.deletedAt!)
  const where = (r: (typeof all)[number]) => {
    const parent = 'projectId' in r && r.kind !== 'ideas' ? s.state.recs.get(r.projectId) : r.kind === 'listItems' ? s.state.recs.get(r.listId) : undefined
    return parent && 'name' in parent ? ` in ${parent.name}` : ''
  }
  const label = { areas: 'Area', projects: 'Project', tasks: 'Task', materials: 'Material', photos: 'Photo', ideas: 'Idea', lists: 'List', listItems: 'List item', library: 'Library item', favorites: '', looks: 'Saved look' }
  const run = async (f: () => Promise<unknown>, done: string) => {
    try { await f(); setB(null); toast(done) } catch { toast('Import failed. This browser may be out of space.') }
  }
  return (
    <>
      <h1>Settings</h1>
      <section className="card"><Field label="Home name"><input value={s.state.meta.homeName} maxLength={60} onChange={(e) => store.setMeta({ homeName: e.target.value })} /></Field></section>
      <section className="card">
        <IconTitle icon="moon">Appearance</IconTitle>
        <div className="seg" role="group" aria-label="Appearance">{([['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']] as [ThemeChoice, string][]).map(([v, l]) => <button key={v} aria-pressed={choice === v} onClick={() => setTheme(v)}>{l}</button>)}</div>
      </section>
      <section className="card">
        <IconTitle icon="save">Where your data lives</IconTitle>
        <p>Everything is saved automatically in this browser, on this device only. It isn't sent anywhere, and your other devices won't see it. Clearing browser data erases it, so download a backup now and then.</p>
        <p>To move to another device, download a backup here and import it there.</p>
        {kept !== null && <p className="note">{kept ? 'This browser has agreed to keep your data.' : 'This browser may clear data from sites you rarely visit. Adding the app to your home screen helps.'}</p>}
        <p className="note">Last backup: {s.state.meta.lastBackup ? timeLabel(s.state.meta.lastBackup) : 'never'}</p>
        <div className="actions">
          <button className="btn primary" onClick={() => void exportBackup()}>Download backup</button>
          <label className="btn file">Import backup<input type="file" accept=".zip,application/zip" onChange={async (e) => {
            const i = e.target; const f = i.files?.[0]
            if (!f) return
            try { setB(readBackup(new Uint8Array(await f.arrayBuffer()))) } catch (err) { toast((err as Error).message) }
            i.value = ''
          }} /></label>
        </div>
      </section>
      <section className="card">
        <IconTitle icon="share">Sharing</IconTitle>
        <p>Sign-in, invites and syncing between devices aren't part of this version. For now you can send someone a printout, a CSV or a backup file.</p>
      </section>
      <section className="card">
        <IconTitle icon="archive">Archive</IconTitle>
        {!archived.length && <p className="note">Nothing archived. Archiving hides something without deleting it.</p>}
        <ul className="rows">{archived.map((r) => <li key={r.id}><span className="grow">{recName(r)}<small>{label[r.kind]}{where(r)}</small></span><button className="btn small" onClick={() => store.patch(r, { archived: false })}>Restore</button><button className="btn small" onClick={() => void deleteRec(r)}>Delete</button></li>)}</ul>
      </section>
      <section className="card">
        <IconTitle icon="trash">Recently deleted</IconTitle>
        {!deleted.length ? <p className="note">Nothing here. Deleted items are kept for {KEEP_DELETED_DAYS} days.</p> : <p className="note">Kept for {KEEP_DELETED_DAYS} days, then removed for good. Not included in backups.</p>}
        <ul className="rows">{deleted.map((r) => <li key={r.id}><span className="grow">{recName(r)}<small>{label[r.kind]}{where(r)}</small></span><button className="btn small" onClick={() => store.setDeleted([r.id], false)}>Restore</button></li>)}</ul>
      </section>
      {b && (
        <Modal title="Import this backup?" onClose={() => setB(null)}>
          <p>It has {plural(b.records.filter((r) => r.kind === 'projects').length, 'project')}, {plural(b.records.filter((r) => r.kind === 'ideas').length, 'idea')} and {plural(b.blobs.size, 'photo')}{b.exportedAt > 0 && `, saved ${timeLabel(b.exportedAt)}`}.</p>
          <div className="menu">
            <button onClick={() => void run(() => importCopy(store, b), 'Added beside your current projects.')}><b>Add as a copy</b><small>Keeps everything here and adds the backup beside it.</small></button>
            <button onClick={async () => { if (await confirmBox({ title: 'Replace everything?', body: 'All projects, ideas and photos in this browser will be swapped for the backup. This cannot be undone.', action: 'Replace', danger: true })) await run(() => importReplace(store, b), 'Backup restored.') }}><b>Replace everything</b><small>Best for moving to a new device.</small></button>
          </div>
        </Modal>
      )}
    </>
  )
}
