import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { COLORS } from '../../src/data/colors'
import { dress, FINISHES, ROOMS, shuffleLook, startLook } from '../../src/data/rooms'
import { STYLES } from '../../src/data/styles'
import { AREA_NAMES, roomOf, STARTERS, TEMPLATES } from '../../src/data/templates'
import { importCopy, importReplace, makeBackup, readBackup } from '../../src/lib/backup'
import { projectCsv, toCsv } from '../../src/lib/csv'
import { estimate, sizedQty, spending } from '../../src/lib/estimate'
import { proFlags } from '../../src/lib/flags'
import { safeUrl } from '../../src/lib/format'
import { LocalRepo } from '../../src/store/repo'
import { newProject, Store } from '../../src/store/store'
import { SLOTS, type Meta, type Rec, type Room } from '../../src/types'

let n = 0
let s: Store
const open = async (name: string) => { const x = new Store(new LocalRepo(name)); await x.init(); return x }
let db = ''
beforeEach(async () => { db = 'test' + ++n; s = await open(db) })

describe('library', () => {
  it('meets the requested sizes, with valid unique entries', () => {
    expect(COLORS.length).toBeGreaterThanOrEqual(60)
    expect(STYLES.length).toBeGreaterThanOrEqual(12)
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(20)
    const names = COLORS.map((c) => c.name)
    for (const list of [names, COLORS.map((c) => c.hex), STYLES.map((x) => x.id), TEMPLATES.map((x) => x.id)]) expect(new Set(list).size).toBe(list.length)
    for (const c of COLORS) {
      expect(c.hex).toMatch(/^#[0-9A-F]{6}$/)
      expect(c.undertone).toBeTruthy()
      expect(c.pairs).toHaveLength(3)
      for (const p of c.pairs) expect(names, `${c.name} pairs`).toContain(p)
    }
    for (const x of STYLES) expect(x.description && x.materials.length && x.features.length && x.palette.length).toBeTruthy()
    for (const t of TEMPLATES) expect(t.tasks.length && t.materials.length && t.time && t.low < t.high).toBeTruthy()
    for (const room of ['bath', 'garage', 'patio'] as const) expect(TEMPLATES.some((t) => t.rooms.includes(room))).toBe(true)
  })
  it('recognizes every starting area', () => { for (const a of AREA_NAMES) expect(roomOf(a), a).not.toBeNull() })
})

describe('budget', () => {
  const base = { labor: null, contingency: 15, mode: 'DIY' as const }
  it('adds materials, labor and contingency', () => {
    const e = estimate({ ...base, labor: 200 }, [{ qty: 3, unitCost: 19.99 }, { qty: 2.5, unitCost: 4 }])
    expect(e).toMatchObject({ materials: 69.97, contingency: 40.5, total: 310.47, state: 'full' })
  })
  it('labels gaps instead of treating them as zero', () => {
    expect(estimate(base, []).state).toBe('none')
    expect(estimate(base, [{ qty: null, unitCost: 5 }]).state).toBe('none')
    expect(estimate(base, [{ qty: null, unitCost: 5 }, { qty: 1, unitCost: 5 }])).toMatchObject({ state: 'partial', missing: 1, total: 5.75 })
    expect(estimate({ ...base, mode: 'Hire Out' }, [{ qty: 1, unitCost: 5 }])).toMatchObject({ state: 'partial', laborMissing: true })
  })
  it('sizes quantities only when it has the measurements', () => {
    const room = { lengthFt: 10, widthFt: 10, heightFt: null }
    expect(sizedQty({ basis: 'floor', per: 1, extra: 1.1 }, room)).toBe(110)
    expect(sizedQty({ basis: 'walls', per: 350, extra: 2 }, room)).toBeNull()
    expect(sizedQty({ basis: 'walls', per: 350, extra: 2 }, { ...room, heightFt: 8 })).toBe(2)
    expect(sizedQty({ basis: 'floor', per: 1, extra: 1 }, { ...room, widthFt: null })).toBeNull()
  })
})

describe('text helpers', () => {
  it('flags pro work without flagging paint', () => {
    expect(proFlags(['Install vanity', 'Check wiring', 'Remove load-bearing wall'])).toEqual(['Plumbing', 'Electrical', 'Structural'])
    expect(proFlags(['Paint two coats', 'Hang curtains'])).toEqual([])
  })
  it('escapes CSV and defuses formulas', () => {
    expect(toCsv([['a,b', 'say "hi"', '=SUM(A1)', 2, null]])).toBe('"a,b","say ""hi""",\'=SUM(A1),2,')
  })
  it('only links http addresses', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('https://example.com/x')).toBe('https://example.com/x')
  })
})

describe('store', () => {
  it('starts with 13 areas and three pinned projects, sizes blank', () => {
    expect(s.list('areas')).toHaveLength(13)
    const ps = s.list('projects')
    expect(ps.map((p) => p.pinned)).toEqual([true, true, true])
    expect(ps.map((p) => s.areaName(p.areaId))).toEqual(STARTERS.map((x) => x.area))
    for (const p of ps) {
      expect(s.materialsOf(p.id).some((m) => m.qty == null && m.sizing)).toBe(true)
      expect(p.rangeLow).toBeGreaterThan(0)
      expect(p.intake.lengthFt).toBeNull()
    }
  })
  it('keeps edits after reopening and does not seed twice', async () => {
    const p = s.list('projects')[0]
    s.patch(p, { name: 'Powder room' })
    s.patch(p, { notes: 'x' })
    await s.flush()
    const again = await open(db)
    expect(again.list('projects')).toHaveLength(3)
    expect(again.get('projects', p.id)).toMatchObject({ name: 'Powder room', notes: 'x', v: 3 })
  })
  it('deletes and undoes, hiding children meanwhile', async () => {
    const p = s.list('projects')[0]
    s.setDeleted([p.id], true)
    expect(s.list('projects')).toHaveLength(2)
    s.setDeleted([p.id], false)
    expect(s.tasksOf(p.id).length).toBeGreaterThan(0)
  })
  it('removes long-deleted projects with their children', async () => {
    const p = s.list('projects')[0]
    s.patch(p, { deletedAt: Date.now() - 31 * 86_400_000 })
    await s.flush()
    const again = await open(db)
    expect([...again.state.recs.values()].some((r) => r.id === p.id || ('projectId' in r && r.projectId === p.id))).toBe(false)
  })
  it('reorders', () => {
    const [a, b] = s.list('areas')
    s.move(a, s.list('areas'), 1)
    expect(s.list('areas').slice(0, 2).map((x) => x.id)).toEqual([b.id, a.id])
  })
  it('duplicates a project with its contents, reset for a new run', async () => {
    const p = s.list('projects')[0]
    s.patch(s.tasksOf(p.id)[0], { done: true })
    s.patch(p, { actual: 50 })
    const c = await s.duplicate(p)
    expect(s.tasksOf(c.id)).toHaveLength(s.tasksOf(p.id).length)
    expect(s.tasksOf(c.id).some((t) => t.done)).toBe(false)
    expect(s.get('projects', c.id)).toMatchObject({ actual: null, pinned: false })
  })
  it('turns an idea into a project and back', () => {
    const i = s.add('ideas', { name: 'Nook', areaId: null, notes: 'window seat', colors: [{ name: 'Sage', hex: '#AABBCC' }], style: 'Japandi', projectId: null })
    const p = s.convertIdea(i)
    expect(p).toMatchObject({ name: 'Nook', notes: 'window seat', style: 'Japandi', colors: i.colors })
    s.undoConvert(i.id, p.id)
    expect(s.get('projects', p.id)).toBeUndefined()
    expect(s.get('ideas', i.id)?.projectId).toBeNull()
  })
  it('fills sized quantities but keeps typed ones', () => {
    const p = s.list('projects')[0]
    const typed = s.materialsOf(p.id).find((m) => m.sizing?.basis === 'floor')!
    s.patch(typed, { qty: 7, qtyAuto: false })
    const filled = s.applyIntake(p, { intake: { ...p.intake, lengthFt: 8, widthFt: 5, heightFt: 8, done: true } })
    expect(filled).toBe(1)
    expect(s.get('materials', typed.id)!.qty).toBe(7)
    expect(s.materialsOf(p.id).find((m) => m.sizing?.basis === 'walls')!.qty).toBe(2)
  })
  it('exports a project to CSV', () => {
    const p = s.list('projects')[0]
    const csv = projectCsv(p, 'Bath', s.tasksOf(p.id), s.materialsOf(p.id))
    expect(csv).toContain('Vanity with top,1,each,600,600')
    expect(csv).toContain('Needs estimate')
  })
})

describe('backup', () => {
  const photo = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' })
  it('restores everything, photos included, on another device', async () => {
    const p = s.list('projects')[0]
    const ph = s.add('photos', { projectId: p.id, caption: 'Before' }, photo())
    s.setDeleted([s.list('ideas')[0]?.id ?? s.list('lists')[0].id], true)
    await s.flush()
    const b = readBackup(await makeBackup(s))
    const other = await open(db + 'b')
    await importReplace(other, b)
    const again = await open(db + 'b')
    expect(again.list('projects').map((x) => x.id)).toEqual(s.list('projects').map((x) => x.id))
    expect(new Uint8Array(await (await again.repo.getBlob(ph.id))!.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]))
    expect(again.list('lists')).toHaveLength(1)
  })
  it('adds a copy without touching what is there', async () => {
    const p = s.list('projects')[0]
    s.add('photos', { projectId: p.id, caption: '' }, photo())
    await s.flush()
    const b = readBackup(await makeBackup(s))
    s.patch(p, { name: 'Changed since' })
    expect(await importCopy(s, b)).toBe(3)
    expect(s.list('projects')).toHaveLength(6)
    expect(s.list('areas')).toHaveLength(13)
    expect(s.get('projects', p.id)!.name).toBe('Changed since')
    const copy = s.list('projects').find((x) => x.name === p.name)!
    expect(s.tasksOf(copy.id)).toHaveLength(s.tasksOf(p.id).length)
    expect(await s.repo.getBlob(s.photosOf(copy.id)[0].id)).toBeTruthy()
  })
  it('rejects other files', () => {
    expect(() => readBackup(new Uint8Array([1, 2, 3]))).toThrow(/isn't a Renovation Tracker backup/)
  })
})

it('leaves labor and measurements unset on new projects', () => expect(newProject('x')).toMatchObject({ labor: null, contingency: 15 }))

describe('preview looks', () => {
  const rooms = Object.keys(ROOMS) as Room[]
  it('gives every room valid starting parts and finishes', () => {
    for (const r of rooms) for (const k of SLOTS) {
      const spec = ROOMS[r].slots[k]
      expect(spec.start.hex, `${r} ${k}`).toMatch(/^#[0-9A-F]{6}$/)
      for (const f of spec.finishes) expect(FINISHES[f], f).toBeTruthy()
    }
  })
  it('dresses any room in any style palette', () => {
    for (const r of rooms) for (const st of STYLES) {
      const used = SLOTS.map((k) => dress(r, st.palette)[k].hex)
      expect(st.palette.filter((c) => used.includes(c.hex)).length).toBeGreaterThanOrEqual(3)
    }
    expect(dress('bath', [])).toEqual(startLook('bath'))
  })
  it('shuffles only what is unlocked, with allowed finishes', () => {
    const now = startLook('kitchen')
    for (let i = 0; i < 50; i++) {
      const next = shuffleLook('kitchen', now, new Set(['wall', 'floor']))
      expect([next.wall, next.floor]).toEqual([now.wall, now.floor])
      for (const k of SLOTS) expect(ROOMS.kitchen.slots[k].finishes).toContain(next[k].finish)
    }
  })
  it('backs up saved looks and refuses broken ones', async () => {
    const look = s.add('looks', { name: 'Calm', room: 'bed', parts: startLook('bed') })
    await s.flush()
    expect(readBackup(await makeBackup(s)).records.find((r) => r.id === look.id)).toMatchObject({ name: 'Calm', room: 'bed' })
    s.patch(look, { parts: {} as never })
    const bad = await makeBackup(s)
    expect(() => readBackup(bad)).toThrow(/cannot read/)
  })
})

describe('saving', () => {
  /** A repo whose saves fail while `refuse` says so. */
  class Flaky extends LocalRepo {
    refuse: (records: Rec[], blobs?: Map<string, Blob>) => boolean = () => false
    saves = 0
    async save(records: Rec[], meta?: Meta, blobs?: Map<string, Blob>) {
      this.saves++
      if (this.refuse(records, blobs)) throw new DOMException('full', 'QuotaExceededError')
      return super.save(records, meta, blobs)
    }
  }
  const bytes = async (b: Blob | undefined) => b && [...new Uint8Array(await b.arrayBuffer())]
  const pic = () => new Blob([new Uint8Array([7, 8, 9])], { type: 'image/jpeg' })

  it('retries an edit that failed to save, along with the next one', async () => {
    const repo = new Flaky(db)
    const x = new Store(repo)
    await x.init()
    const [a, b] = x.list('projects')
    repo.refuse = () => true
    x.patch(a, { notes: 'nearly lost' })
    await x.flush()
    expect(x.state.saveError).toMatch(/out of storage/)
    repo.refuse = () => false
    x.patch(b, { notes: 'later' })
    await x.flush()
    expect(x.state.saveError).toBeNull()
    expect((await open(db)).get('projects', a.id)!.notes).toBe('nearly lost')
  })
  it('keeps warning about a photo that does not fit, without blocking other edits', async () => {
    const repo = new Flaky(db)
    const x = new Store(repo)
    await x.init()
    const p = x.list('projects')[0]
    repo.refuse = (_, blobs) => !!blobs?.size
    const ph = x.add('photos', { projectId: p.id, caption: '' }, pic())
    x.patch(p, { notes: 'small edit' })
    x.patch(ph, { caption: 'Sink' })
    await x.flush()
    expect(x.state.saveError).toMatch(/out of storage/)
    expect((await open(db)).get('projects', p.id)!.notes).toBe('small edit')
    // The warning says to download a backup, so the backup has to hold the photo.
    expect(await bytes(readBackup(await makeBackup(x)).blobs.get(ph.id))).toEqual([7, 8, 9])
    repo.refuse = () => false
    x.setMeta({ homeName: 'Lake House' })
    await x.flush()
    expect(x.state.saveError).toBeNull()
    expect(await bytes(await new LocalRepo(db).getBlob(ph.id))).toEqual([7, 8, 9])
  })
  it('stops warning once a photo that does not fit is deleted', async () => {
    const repo = new Flaky(db)
    const x = new Store(repo)
    await x.init()
    repo.refuse = (_, blobs) => !!blobs?.size
    const ph = x.add('photos', { projectId: x.list('projects')[0].id, caption: '' }, pic())
    await x.flush()
    expect(x.state.saveError).not.toBeNull()
    x.setDeleted([ph.id], true)
    await x.flush()
    expect(x.state.saveError).toBeNull()
  })
  it('saves the starter data all at once, or starts over', async () => {
    const repo = new Flaky('first' + db)
    repo.refuse = () => repo.saves > 1
    await new Store(repo).init()
    const again = await open('first' + db)
    expect([again.list('areas').length, again.list('projects').length, again.list('lists').length]).toEqual([13, 3, 2])
    const never = new Flaky('never' + db)
    never.refuse = () => true
    await new Store(never).init()
    expect((await open('never' + db)).list('areas')).toHaveLength(13)
  })
  it('saves a project from a template together with its contents', async () => {
    const repo = new Flaky(db)
    const x = new Store(repo)
    await x.init()
    repo.saves = 0
    const p = x.addFromTemplate(TEMPLATES[0], null)
    await x.flush()
    expect(repo.saves).toBe(1)
    expect((await open(db)).tasksOf(p.id)).toHaveLength(TEMPLATES[0].tasks.length)
  })
  it('shares the home name and backup date between tabs', async () => {
    const [one, two] = [new BroadcastChannel(db), new BroadcastChannel(db)]
    try {
      const a = new Store(new LocalRepo(db), one)
      const b = new Store(new LocalRepo(db), two)
      await a.init()
      await b.init()
      a.setMeta({ homeName: 'Lake House', lastBackup: 123 })
      await expect.poll(() => b.state.meta.homeName).toBe('Lake House')
      b.add('lists', { name: 'From the other tab' })
      await b.flush()
      expect((await open(db)).state.meta).toMatchObject({ homeName: 'Lake House', lastBackup: 123 })
    } finally {
      one.close()
      two.close()
    }
  })
})

describe('backup of deleted things', () => {
  it('leaves out what was inside a deleted project or list, but keeps archived ones whole', async () => {
    const [gone, archived] = s.list('projects')
    const ph = s.add('photos', { projectId: gone.id, caption: '' }, new Blob([new Uint8Array([1])], { type: 'image/jpeg' }))
    const list = s.list('lists')[0]
    const item = s.add('listItems', { listId: list.id, text: 'x', done: false, refId: null })
    const idea = s.add('ideas', { name: 'Nook', areaId: null, notes: '', colors: [], style: '', projectId: gone.id })
    s.patch(archived, { archived: true })
    s.setDeleted([gone.id, list.id], true)
    await s.flush()
    const b = readBackup(await makeBackup(s))
    expect(b.records.some((r) => r.kind !== 'ideas' && 'projectId' in r && r.projectId === gone.id)).toBe(false)
    expect(b.records.some((r) => r.id === item.id)).toBe(false)
    expect(b.blobs.has(ph.id)).toBe(false)
    expect(b.records.some((r) => r.id === idea.id)).toBe(true)
    expect(b.records.filter((r) => r.kind === 'tasks' && r.projectId === archived.id)).toHaveLength(s.tasksOf(archived.id).length)
  })
  it('does not double a restored project when the backup is added as a copy', async () => {
    const p = s.list('projects')[0]
    const before = s.materialsOf(p.id).length
    s.setDeleted([p.id], true)
    await s.flush()
    const b = readBackup(await makeBackup(s))
    s.setDeleted([p.id], false)
    await importCopy(s, b)
    expect(s.materialsOf(p.id)).toHaveLength(before)
  })
  it('keeps before and after marks', async () => {
    const ph = s.add('photos', { projectId: s.list('projects')[0].id, caption: '', stage: 'before' }, new Blob([new Uint8Array([1])], { type: 'image/jpeg' }))
    await s.flush()
    expect(readBackup(await makeBackup(s)).records.find((r) => r.id === ph.id)).toMatchObject({ stage: 'before' })
  })
})

describe('spending', () => {
  const p = { labor: null, contingency: 0, mode: 'DIY' as const, actual: null, targetBudget: 1000 }
  const mat = (unitCost: number | null, purchased = false) => ({ qty: 1, unitCost, purchased })
  it('turns from ok to near at 80% and to over past the limit', () => {
    const level = (actual: number) => spending({ ...p, actual }, []).level
    expect([0, 799, 800, 1000, 1000.01].map(level)).toEqual(['ok', 'ok', 'near', 'near', 'over'])
  })
  it('uses purchases until an actual figure is entered', () => {
    const mats = [mat(300, true), mat(50), mat(null, true)]
    expect(spending(p, mats)).toMatchObject({ spent: 300, fromPurchases: true })
    expect(spending({ ...p, actual: 450 }, mats)).toMatchObject({ spent: 450, fromPurchases: false })
  })
  it('falls back to a complete estimate as the limit, never a partial one', () => {
    expect(spending({ ...p, targetBudget: null }, [mat(300), mat(50)]).limit).toBe(350)
    expect(spending({ ...p, targetBudget: null }, [mat(300), mat(null)]).limit).toBeNull()
  })
  it('treats any spending against a $0 limit as over', () => {
    expect(spending({ ...p, targetBudget: 0, actual: 5 }, []).level).toBe('over')
    expect(spending({ ...p, targetBudget: 0 }, []).level).toBe('ok')
  })
})
