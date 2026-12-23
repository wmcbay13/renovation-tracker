import type { Material, Project, Task } from '../types'
import { estimate, lineTotal } from './estimate'

type Cell = string | number | null
const cell = (v: Cell) => {
  if (v == null) return ''
  if (typeof v === 'number') return String(v)
  // A leading = + - @ would run as a formula in a spreadsheet.
  const s = /^[=+\-@\t\r]/.test(v) ? "'" + v : v
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const toCsv = (rows: Cell[][]) => rows.map((r) => r.map(cell).join(',')).join('\r\n')

export function projectCsv(p: Project, area: string, tasks: Task[], mats: Material[]) {
  const e = estimate(p, mats)
  return toCsv([
    ['Project', p.name], ['Area', area], ['Status', p.status], ['Priority', p.priority],
    ['Target date', p.targetDate], ['DIY or hire', p.mode], ['Style', p.style],
    ['Colors', p.colors.map((c) => `${c.name} ${c.hex}`).join('; ')],
    ['Description', p.description], ['Notes', p.notes], [],
    ['Item', 'Quantity', 'Unit', 'Est. unit cost', 'Est. total', 'Store or link', 'Purchased'],
    ...mats.map((m): Cell[] => [m.item, m.qty, m.unit, m.unitCost, lineTotal(m) ?? 'Needs estimate', m.store, m.purchased ? 'Yes' : 'No']),
    [],
    ['Materials subtotal', e.materials],
    ['Labor', p.labor ?? (e.laborMissing ? 'Needs estimate' : 0)],
    [`Contingency (${p.contingency}%)`, e.contingency],
    ['Estimated total (rough, not a quote)', e.state === 'none' ? 'Needs estimate' : e.total],
    ...(e.state === 'partial' ? [['Note', 'Total is incomplete: some figures are missing'] as Cell[]] : []),
    ['Actual spent', p.actual], [],
    ['Task', 'Done'], ...tasks.map((t): Cell[] => [t.text, t.done ? 'Yes' : 'No']),
  ])
}
export const shoppingCsv = (rows: { m: Material; project: string }[]) =>
  toCsv([
    ['Item', 'Quantity', 'Unit', 'Est. unit cost', 'Est. total', 'Store or link', 'Project'],
    ...rows.map(({ m, project }): Cell[] => [m.item, m.qty, m.unit, m.unitCost, lineTotal(m) ?? 'Needs estimate', m.store, project]),
  ])
export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
/** The BOM makes Excel read accents correctly. */
export const downloadCsv = (name: string, csv: string) => download(name, '\ufeff' + csv, 'text/csv;charset=utf-8')
export const fileName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'
