import { useSyncExternalStore } from 'react'
import { AREA_NAMES, STARTERS } from '../data/templates'
import { sizedQty } from '../lib/estimate'
import type { Base, Idea, Intake, Kind, Material, Meta, Project, Rec, RecOf, TemplateItem } from '../types'
import { LocalRepo, type Repo } from './repo'

export interface State {
  recs: ReadonlyMap<string, Rec>
  meta: Meta
  saveError: string | null
}
type Data<K extends Kind> = Omit<RecOf<K>, keyof Base | 'kind'>
const DAY = 86_400_000
export const KEEP_DELETED_DAYS = 30
const freshMeta = (): Meta => ({ homeName: 'My Home', seeded: false, lastBackup: null, lastEdit: null })
export const newIntake = (): Intake => ({ lengthFt: null, widthFt: null, heightFt: null, condition: '', goals: '', done: false })
export const newProject = (name: string, extra: Partial<Data<'projects'>> = {}): Data<'projects'> => ({
  name, areaId: null, description: '', notes: '', priority: 'Medium', status: 'Planning', targetDate: '', mode: 'Undecided',
  pinned: false, labor: null, contingency: 15, actual: null, targetBudget: null, rangeLow: null, rangeHigh: null,
  colors: [], style: '', intake: newIntake(), ...extra,
})

export class Store {
  state: State = { recs: new Map(), meta: freshMeta(), saveError: null }
  private subs = new Set<() => void>()
  private pending: Promise<unknown> = Promise.resolve()
  /** Records (and photo bytes) whose save failed. Retried after every later save, so the warning only clears once they're safe. */
  private unsaved = new Map<string, Blob | undefined>()
  /** Meta changes other tabs haven't been told about yet. */
  private unsentMeta: Partial<Meta> = {}
  /** Changes collected by `together`, waiting to be saved as one. */
  private held: { recs: Map<string, Rec>; blobs: Map<string, Blob>; meta: Partial<Meta> } | null = null
  /** `channel` links tabs that share the same storage. */
  constructor(public repo: Repo, private channel: BroadcastChannel | null = null) {
    if (channel)
      channel.onmessage = (e: MessageEvent<{ recs: Rec[]; meta: Partial<Meta> } | 'reload'>) => {
        if (e.data === 'reload') return location.reload()
        // Another tab saved; take its newer records so this tab doesn't later overwrite them.
        const recs = new Map(this.state.recs)
        for (const r of e.data.recs) if ((recs.get(r.id)?.v ?? 0) <= r.v) recs.set(r.id, r)
        this.set({ recs, meta: { ...this.state.meta, ...e.data.meta } })
      }
  }
  subscribe = (cb: () => void) => {
    this.subs.add(cb)
    return () => void this.subs.delete(cb)
  }
  private set(p: Partial<State>) {
    this.state = { ...this.state, ...p }
    this.subs.forEach((s) => s())
  }

  async init() {
    const { records, meta } = await this.repo.load()
    const cutoff = Date.now() - KEEP_DELETED_DAYS * DAY
    const gone = new Set(records.filter((r) => r.deletedAt && r.deletedAt < cutoff).map((r) => r.id))
    for (const r of records) {
      const parent = 'projectId' in r && r.kind !== 'ideas' ? r.projectId : r.kind === 'listItems' ? r.listId : null
      if (parent && gone.has(parent)) gone.add(r.id)
    }
    if (gone.size) await this.repo.purge([...gone])
    this.set({ recs: new Map(records.filter((r) => !gone.has(r.id)).map((r) => [r.id, r])), meta: meta ?? freshMeta() })
    if (!this.state.meta.seeded) await this.seed()
  }
  private async seed() {
    // One save, so closing the tab partway can't leave half the starter data or add it twice.
    this.together(() => {
      const areas = AREA_NAMES.map((name) => this.add('areas', { name }))
      for (const s of STARTERS)
        this.addFromTemplate(s, areas.find((a) => a.name === s.area)!.id, { name: s.name, priority: 'High', pinned: true })
      for (const name of ['Someday', 'Weekend Jobs']) this.add('lists', { name })
      this.setMeta({ seeded: true, lastEdit: null })
    })
    await this.flush()
  }

  /** Live records of a kind in the user's order. */
  list<K extends Kind>(kind: K, opts: { archived?: boolean } = {}): RecOf<K>[] {
    const out: Rec[] = []
    for (const r of this.state.recs.values())
      if (r.kind === kind && !r.deletedAt && r.archived === !!opts.archived) out.push(r)
    return out.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt) as RecOf<K>[]
  }
  get<K extends Kind>(kind: K, id: string | null | undefined): RecOf<K> | undefined {
    const r = id ? this.state.recs.get(id) : undefined
    return r?.kind === kind && !r.deletedAt ? (r as RecOf<K>) : undefined
  }
  tasksOf = (projectId: string) => this.list('tasks').filter((t) => t.projectId === projectId)
  materialsOf = (projectId: string) => this.list('materials').filter((m) => m.projectId === projectId)
  photosOf = (projectId: string) => this.list('photos').filter((p) => p.projectId === projectId)
  areaName = (id: string | null) => this.get('areas', id)?.name ?? 'No area'

  private commit(changed: Rec[], blobs?: Map<string, Blob>, meta: Partial<Meta> = {}) {
    const recs = new Map(this.state.recs)
    for (const r of changed) recs.set(r.id, r)
    const patch = { lastEdit: Date.now(), ...meta }
    this.set({ recs, meta: { ...this.state.meta, ...patch } })
    this.persist(changed, patch, blobs)
  }
  /** Saves every change made inside `fn` (which can't be async) in one transaction. */
  together<T>(fn: () => T): T {
    if (this.held) return fn()
    const held = (this.held = { recs: new Map<string, Rec>(), blobs: new Map<string, Blob>(), meta: {} as Partial<Meta> })
    try {
      return fn()
    } finally {
      this.held = null
      this.persist([...held.recs.values()], held.meta, held.blobs)
    }
  }
  private persist(changed: Rec[], patch: Partial<Meta>, blobs = new Map<string, Blob>()) {
    if (this.held) {
      for (const r of changed) this.held.recs.set(r.id, r)
      for (const [id, b] of blobs) this.held.blobs.set(id, b)
      Object.assign(this.held.meta, patch)
      return
    }
    const meta = this.state.meta
    let error: unknown = null
    const save = async (recs: Rec[], bytes: Map<string, Blob>) => {
      try {
        await this.repo.save(recs, meta, bytes)
      } catch (e) {
        error = e
        for (const r of recs) this.unsaved.set(r.id, bytes.get(r.id) ?? this.unsaved.get(r.id))
        return
      }
      // A photo's record alone isn't enough; it stays unsaved until its bytes are written too.
      for (const r of recs) if (!this.unsaved.get(r.id) || bytes.has(r.id)) this.unsaved.delete(r.id)
      this.channel?.postMessage({ recs, meta: this.unsentMeta })
      this.unsentMeta = {}
    }
    // Chained so saves land in the order they were made, even when one carries a photo.
    this.pending = this.pending.then(async () => {
      Object.assign(this.unsentMeta, patch)
      const earlier = [...this.unsaved.keys()]
      await save(changed, blobs)
      // One at a time, so a photo that still doesn't fit can't block the rest.
      for (const id of earlier) {
        const r = this.state.recs.get(id)
        const blob = this.unsaved.get(id)
        // Deleting a photo that won't fit settles the warning. Its bytes stay here in case of Undo.
        if (r && this.unsaved.has(id) && !(blob && r.deletedAt)) await save([r], new Map(blob && [[id, blob]]))
      }
      const full = error instanceof DOMException && error.name === 'QuotaExceededError'
      const saveError = !error ? null : full ? 'This browser is out of storage space.' : 'This browser refused to save.'
      if (saveError !== this.state.saveError) this.set({ saveError })
    })
  }
  /** A photo's bytes, including one that hasn't reached the disk yet. */
  getBlob = async (id: string) => this.unsaved.get(id) ?? this.repo.getBlob(id)
  /** Resolves once the latest edit is on disk. */
  flush = () => this.pending
  setMeta(m: Partial<Meta>) {
    this.set({ meta: { ...this.state.meta, ...m } })
    this.persist([], m)
  }

  private make<K extends Kind>(kind: K, data: Data<K>, order: number): RecOf<K> {
    const now = Date.now()
    return { ...data, kind, id: crypto.randomUUID(), v: 1, createdAt: now, updatedAt: now, order, archived: false, deletedAt: null } as unknown as RecOf<K>
  }
  private nextOrder(kind: Kind) {
    let max = 0
    for (const r of this.state.recs.values()) if (r.kind === kind && r.order > max) max = r.order
    return max + 1
  }
  add<K extends Kind>(kind: K, data: Data<K>, blob?: Blob): RecOf<K> {
    const r = this.make(kind, data, this.nextOrder(kind))
    this.commit([r], blob && new Map([[r.id, blob]]))
    return r
  }
  private bump = <R extends Rec>(r: R, p: Partial<R>): R => ({ ...r, ...p, v: r.v + 1, updatedAt: Date.now() })
  patch<R extends Rec>(rec: R, p: Partial<R>) {
    const cur = this.state.recs.get(rec.id) as R | undefined
    if (cur) this.commit([this.bump(cur, p)])
  }
  setDeleted(ids: string[], deleted: boolean) {
    this.commit(ids.flatMap((id) => {
      const r = this.state.recs.get(id)
      return r ? [this.bump(r, { deletedAt: deleted ? Date.now() : null })] : []
    }))
  }
  /** Swap a record with its neighbor in the list as shown. */
  move(rec: Rec, siblings: Rec[], by: -1 | 1) {
    const i = siblings.findIndex((s) => s.id === rec.id)
    const other = siblings[i + by]
    if (i < 0 || !other) return
    const a = this.state.recs.get(rec.id)!
    const b = this.state.recs.get(other.id)!
    this.commit([this.bump(a, { order: b.order }), this.bump(b, { order: a.order })])
  }

  async duplicate(rec: Rec): Promise<Rec> {
    const blobs = new Map<string, Blob>()
    const out: Rec[] = []
    const copy = <R extends Rec>(r: R, p: Partial<R>, order: number) => {
      const { id: _i, v: _v, createdAt: _c, updatedAt: _u, order: _o, archived: _a, deletedAt: _d, kind, ...data } = { ...r, ...p }
      const c = this.make(kind, data as never, order) as unknown as R
      out.push(c)
      return c
    }
    const name = 'name' in rec ? { name: rec.name + ' (copy)' } : {}
    const top = copy(rec, name as Partial<Rec>, this.nextOrder(rec.kind))
    if (top.kind === 'projects') {
      Object.assign(top, { actual: null, pinned: false })
      for (const t of this.tasksOf(rec.id)) copy(t, { projectId: top.id, done: false }, t.order)
      for (const m of this.materialsOf(rec.id)) copy(m, { projectId: top.id, purchased: false }, m.order)
      for (const p of this.photosOf(rec.id)) {
        const b = await this.getBlob(p.id)
        if (b) blobs.set(copy(p, { projectId: top.id }, p.order).id, b)
      }
    }
    if (top.kind === 'lists')
      for (const i of this.list('listItems').filter((i) => i.listId === rec.id)) copy(i, { listId: top.id }, i.order)
    this.commit(out, blobs)
    return top
  }

  /** Adds a template's tasks and materials to a project, sizing them if the project has measurements. */
  addTemplateTo(t: TemplateItem, projectId: string) {
    const intake = this.get('projects', projectId)?.intake ?? newIntake()
    let to = this.nextOrder('tasks')
    let mo = this.nextOrder('materials')
    const recs: Rec[] = [
      ...t.tasks.map((text) => this.make('tasks', { projectId, text, done: false }, to++)),
      ...t.materials.map((m) => {
        const sized = m.sizing && sizedQty(m.sizing, intake)
        return this.make('materials', { projectId, ...m, qty: m.qty ?? sized, qtyAuto: !!m.sizing, store: '', purchased: false }, mo++)
      }),
    ]
    this.commit(recs)
    return recs.map((r) => r.id)
  }
  addFromTemplate(t: TemplateItem, areaId: string | null, extra: Partial<Data<'projects'>> = {}): Project {
    return this.together(() => {
      const p = this.add('projects', newProject(t.name, { areaId, description: t.description, rangeLow: t.low, rangeHigh: t.high, ...extra }))
      this.addTemplateTo(t, p.id)
      return p
    })
  }
  convertIdea(idea: Idea): Project {
    const p = this.make('projects', newProject(idea.name, { areaId: idea.areaId, notes: idea.notes, colors: idea.colors, style: idea.style }), this.nextOrder('projects'))
    this.commit([p, this.bump(idea, { projectId: p.id })])
    return p
  }
  undoConvert(ideaId: string, projectId: string) {
    const idea = this.get('ideas', ideaId)
    const p = this.get('projects', projectId)
    if (idea && p) this.commit([this.bump(idea, { projectId: null }), this.bump(p, { deletedAt: Date.now() })])
  }
  /** Saves the measurement answers and fills quantities the user hasn't typed over. Returns how many were filled. */
  applyIntake(p: Project, answers: Partial<Project>): number {
    const cur = this.get('projects', p.id)
    if (!cur) return 0
    const next = this.bump(cur, answers)
    const mats = this.materialsOf(p.id).flatMap((m): Material[] => {
      if (!m.sizing || !(m.qtyAuto || m.qty == null)) return []
      const qty = sizedQty(m.sizing, next.intake)
      return qty == null || qty === m.qty ? [] : [this.bump(m, { qty, qtyAuto: true })]
    })
    this.commit([next, ...mats])
    return mats.length
  }

  async replaceAll(records: Rec[], meta: Meta, blobs: Map<string, Blob>) {
    await this.flush()
    await this.repo.replaceAll(records, meta, blobs)
    this.unsaved.clear()
    this.unsentMeta = {}
    this.set({ recs: new Map(records.map((r) => [r.id, r])), meta, saveError: null })
    this.channel?.postMessage('reload')
  }
  async addCopies(records: Rec[], blobs: Map<string, Blob>) {
    await this.repo.save(records, undefined, blobs)
    this.commit(records)
    await this.flush()
  }
}

export const store = new Store(new LocalRepo(), typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('renovation-tracker'))
export const useStore = () => {
  useSyncExternalStore(store.subscribe, () => store.state)
  return store
}
