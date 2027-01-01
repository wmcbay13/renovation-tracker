import type { Intake, Material, Project, Sizing } from '../types'

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export const lineTotal = (m: Pick<Material, 'qty' | 'unitCost'>) =>
  m.qty == null || m.unitCost == null ? null : cents(m.qty * m.unitCost)

export interface Estimate {
  materials: number
  labor: number
  contingency: number
  total: number
  /** Materials with no quantity or price yet. */
  missing: number
  laborMissing: boolean
  /** none: nothing priced. partial: a running total with gaps. full: every line has a figure. */
  state: 'none' | 'partial' | 'full'
}

export function estimate(p: Pick<Project, 'labor' | 'contingency' | 'mode'>, mats: Pick<Material, 'qty' | 'unitCost'>[]): Estimate {
  const lines = mats.map(lineTotal)
  const priced = lines.filter((l) => l != null)
  const materials = cents(priced.reduce((a, b) => a + b, 0))
  const labor = p.labor ?? 0
  const contingency = cents(((materials + labor) * p.contingency) / 100)
  const missing = lines.length - priced.length
  // Doing it yourself means blank labor is $0; otherwise blank labor is unknown.
  const laborMissing = p.labor == null && p.mode !== 'DIY'
  const nothing = priced.length === 0 && p.labor == null
  return {
    materials, labor, contingency, missing, laborMissing,
    total: cents(materials + labor + contingency),
    state: nothing ? 'none' : missing || laborMissing ? 'partial' : 'full',
  }
}

export interface Spending {
  spent: number
  /** True when `spent` is the estimated cost of checked-off materials, because no actual figure was entered. */
  fromPurchases: boolean
  /** The most they want to spend, or a complete estimate if they haven't said. Null when neither exists. */
  limit: number | null
  level: 'ok' | 'near' | 'over'
}
/** Money out so far against the limit. "Near" starts at 80%. */
export function spending(p: Pick<Project, 'labor' | 'contingency' | 'mode' | 'actual' | 'targetBudget'>, mats: Pick<Material, 'qty' | 'unitCost' | 'purchased'>[]): Spending {
  const e = estimate(p, mats)
  const limit = p.targetBudget ?? (e.state === 'full' ? e.total : null)
  const spent = p.actual ?? cents(mats.reduce((a, m) => a + (m.purchased ? (lineTotal(m) ?? 0) : 0), 0))
  const level = limit == null || spent === 0 ? 'ok' : spent > limit ? 'over' : spent >= limit * 0.8 ? 'near' : 'ok'
  return { spent, fromPurchases: p.actual == null && spent > 0, limit, level }
}

/** Quantity from measurements, or null when a needed measurement is missing. */
export function sizedQty(s: Sizing, i: Pick<Intake, 'lengthFt' | 'widthFt' | 'heightFt'>): number | null {
  if (!i.lengthFt || !i.widthFt) return null
  const perimeter = 2 * (i.lengthFt + i.widthFt)
  let basis: number
  if (s.basis === 'floor') basis = i.lengthFt * i.widthFt
  else if (s.basis === 'perimeter') basis = perimeter
  else if (i.heightFt) basis = perimeter * i.heightFt
  else return null
  // Trim float noise first so 100 × 1.1 rounds to 110, not 111.
  return Math.ceil(Number(((basis * s.extra) / s.per).toFixed(6)))
}
