import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Meta, Rec } from '../types'

/** Everything the app needs from storage. Phase 2 can add a synced version without touching the screens. */
export interface Repo {
  load(): Promise<{ records: Rec[]; meta: Meta | undefined }>
  save(records: Rec[], meta?: Meta, blobs?: Map<string, Blob>): Promise<void>
  getBlob(id: string): Promise<Blob | undefined>
  /** Swap in a whole new data set, or leave the old one untouched if anything fails. */
  replaceAll(records: Rec[], meta: Meta, blobs: Map<string, Blob>): Promise<void>
  purge(ids: string[]): Promise<void>
}

interface Schema extends DBSchema {
  records: { key: string; value: Rec }
  // Bytes, not Blobs: some Safari versions fail to store Blobs in IndexedDB.
  blobs: { key: string; value: { type: string; bytes: ArrayBuffer } }
  meta: { key: string; value: Meta }
}

export class LocalRepo implements Repo {
  private db: Promise<IDBPDatabase<Schema>>
  constructor(name = 'renovation-tracker') {
    this.db = openDB<Schema>(name, 1, {
      upgrade(db) {
        db.createObjectStore('records', { keyPath: 'id' })
        db.createObjectStore('blobs')
        db.createObjectStore('meta')
      },
    })
  }
  async load() {
    const db = await this.db
    return { records: await db.getAll('records'), meta: await db.get('meta', 'meta') }
  }
  async save(records: Rec[], meta?: Meta, blobs = new Map<string, Blob>()) {
    const bytes = await toBytes(blobs)
    const tx = (await this.db).transaction(['records', 'blobs', 'meta'], 'readwrite')
    for (const r of records) tx.objectStore('records').put(r)
    for (const [id, b] of bytes) tx.objectStore('blobs').put(b, id)
    if (meta) tx.objectStore('meta').put(meta, 'meta')
    await tx.done
  }
  async getBlob(id: string) {
    const b = await (await this.db).get('blobs', id)
    return b && new Blob([b.bytes], { type: b.type })
  }
  async replaceAll(records: Rec[], meta: Meta, blobs: Map<string, Blob>) {
    const bytes = await toBytes(blobs)
    const tx = (await this.db).transaction(['records', 'blobs', 'meta'], 'readwrite')
    tx.objectStore('records').clear()
    tx.objectStore('blobs').clear()
    for (const r of records) tx.objectStore('records').put(r)
    for (const [id, b] of bytes) tx.objectStore('blobs').put(b, id)
    tx.objectStore('meta').put(meta, 'meta')
    await tx.done
  }
  async purge(ids: string[]) {
    const tx = (await this.db).transaction(['records', 'blobs'], 'readwrite')
    for (const id of ids) {
      tx.objectStore('records').delete(id)
      tx.objectStore('blobs').delete(id)
    }
    await tx.done
  }
}
// Read bytes before opening a transaction, because awaiting anything else would close it.
const toBytes = (blobs: Map<string, Blob>) =>
  Promise.all([...blobs].map(async ([id, b]) => [id, { type: b.type, bytes: await b.arrayBuffer() }] as const))
