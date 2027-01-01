import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import type { Store } from '../store/store'
import { ROOMS } from '../data/rooms'
import { SLOTS, type Kind, type Meta, type Rec } from '../types'

const APP = 'renovation-idea-tracker'
const KINDS: Kind[] = ['areas', 'projects', 'tasks', 'materials', 'photos', 'ideas', 'lists', 'listItems', 'library', 'favorites', 'looks']
export interface Backup {
  records: Rec[]
  meta: Meta
  blobs: Map<string, Blob>
  exportedAt: number
}

export async function makeBackup(store: Store): Promise<Uint8Array<ArrayBuffer>> {
  // Deleting a project or list marks only itself, so leave out its contents here too.
  const live = (id: string) => { const p = store.state.recs.get(id); return !!p && !p.deletedAt }
  const records = [...store.state.recs.values()].filter((r) => !r.deletedAt
    && (r.kind === 'listItems' ? live(r.listId) : r.kind === 'ideas' || !('projectId' in r) || live(r.projectId)))
  const files: Record<string, Uint8Array> = {}
  for (const r of records) {
    if (r.kind !== 'photos') continue
    const b = await store.getBlob(r.id)
    if (b) files[`photos/${r.id}.jpg`] = new Uint8Array(await b.arrayBuffer())
  }
  files['data.json'] = strToU8(JSON.stringify({ app: APP, format: 1, exportedAt: Date.now(), meta: store.state.meta, records }))
  return zipSync(files, { level: 6 }) as Uint8Array<ArrayBuffer>
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const TEXT: Partial<Record<Kind, string[]>> = {
  areas: ['name'], projects: ['name', 'description', 'notes', 'style', 'status', 'priority', 'mode', 'targetDate'], tasks: ['projectId', 'text'],
  materials: ['projectId', 'item', 'unit', 'store'], photos: ['projectId', 'caption'], ideas: ['name', 'notes', 'style'],
  lists: ['name'], listItems: ['listId', 'text'], favorites: ['itemId'], looks: ['name', 'room'],
}
function validRec(r: unknown): r is Rec {
  if (!isObj(r) || typeof r.id !== 'string' || !KINDS.includes(r.kind as Kind)) return false
  if (!['v', 'createdAt', 'updatedAt', 'order'].every((k) => Number.isFinite(r[k])) || typeof r.archived !== 'boolean') return false
  if (!(TEXT[r.kind as Kind] ?? []).every((k) => typeof r[k] === 'string')) return false
  if (r.kind === 'projects' && !(isObj(r.intake) && Array.isArray(r.colors) && Number.isFinite(r.contingency))) return false
  if (r.kind === 'photos' && r.stage !== undefined && !['', 'before', 'after'].includes(r.stage as string)) return false
  if (r.kind === 'ideas' && !Array.isArray(r.colors)) return false
  if (r.kind === 'looks') {
    const parts = r.parts
    return (r.room as string) in ROOMS && isObj(parts) && SLOTS.every((k) => { const p = parts[k]; return isObj(p) && [p.name, p.hex, p.finish].every((x) => typeof x === 'string') })
  }
  return r.kind !== 'library' || (isObj(r.item) && typeof r.item.name === 'string')
}

/** Reads and checks a backup before anything is changed. Throws a message fit to show the user. */
export function readBackup(bytes: Uint8Array): Backup {
  let files: Record<string, Uint8Array>
  let data: unknown
  try {
    files = unzipSync(bytes)
    data = JSON.parse(strFromU8(files['data.json']))
  } catch {
    throw new Error("That file isn't a Renovation Tracker backup, or it is damaged.")
  }
  if (!isObj(data) || data.app !== APP || !Array.isArray(data.records)) throw new Error("That file isn't a Renovation Tracker backup.")
  if (data.format !== 1) throw new Error('That backup was made by a newer version of this app. Reload the app and try again.')
  if (!data.records.every(validRec)) throw new Error('That backup has records this app cannot read. Nothing was changed.')
  const blobs = new Map<string, Blob>()
  for (const [path, b] of Object.entries(files)) {
    const id = /^photos\/(.+)\.jpg$/.exec(path)?.[1]
    if (id) blobs.set(id, new Blob([b as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }))
  }
  const m = isObj(data.meta) ? data.meta : {}
  return {
    records: (data.records as Rec[]).map((r) => ({ ...r, deletedAt: null })), blobs,
    exportedAt: Number(data.exportedAt) || 0,
    meta: { homeName: typeof m.homeName === 'string' ? m.homeName : 'My Home', seeded: true, lastBackup: Number(m.lastBackup) || null, lastEdit: Number(m.lastEdit) || null },
  }
}

export const importReplace = (store: Store, b: Backup) => store.replaceAll(b.records, b.meta, b.blobs)

/** Adds everything under new ids beside what is already here. Areas with the same name are reused. */
export async function importCopy(store: Store, b: Backup) {
  const ids = new Map<string, string>()
  const skip = new Set<string>()
  const areas = new Map(store.list('areas').map((a) => [a.name.toLowerCase(), a.id]))
  const favs = new Set(store.list('favorites').map((f) => f.itemId))
  for (const r of b.records) {
    const same = r.kind === 'areas' ? areas.get(r.name.toLowerCase()) : undefined
    if (same || (r.kind === 'favorites' && favs.has(r.itemId))) skip.add(r.id)
    ids.set(r.id, same ?? crypto.randomUUID())
  }
  const re = (id: string | null) => (id ? (ids.get(id) ?? id) : null)
  const top = Math.max(0, ...[...store.state.recs.values()].map((r) => r.order))
  const records = b.records.filter((r) => !skip.has(r.id)).map((r): Rec => {
    const c = { ...r, id: ids.get(r.id)!, order: r.order + top } as Rec
    if ('areaId' in c) c.areaId = re(c.areaId)
    if ('projectId' in c) c.projectId = re(c.projectId) as string
    if ('listId' in c) c.listId = re(c.listId)!
    if ('refId' in c) c.refId = re(c.refId)
    if (c.kind === 'favorites') c.itemId = re(c.itemId)!
    if (c.kind === 'projects') c.pinned = false
    return c
  })
  const blobs = new Map([...b.blobs].map(([id, blob]) => [ids.get(id) ?? id, blob]))
  await store.addCopies(records, blobs)
  return records.filter((r) => r.kind === 'projects').length
}
