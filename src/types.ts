export const STATUSES = ['Idea', 'Planning', 'Ready', 'In Progress', 'Done'] as const
export type Status = (typeof STATUSES)[number]
export const PRIORITIES = ['High', 'Medium', 'Low'] as const
export type Priority = (typeof PRIORITIES)[number]
export const MODES = ['Undecided', 'DIY', 'Hire Out'] as const
export type Mode = (typeof MODES)[number]

/** Fields every saved record carries. `v` and `updatedAt` are what a future sync layer needs to detect conflicts. */
export interface Base {
  id: string
  v: number
  createdAt: number
  updatedAt: number
  order: number
  archived: boolean
  deletedAt: number | null
}

/** How a quantity follows from room measurements: ceil(basis × extra ÷ per). */
export interface Sizing {
  basis: 'floor' | 'walls' | 'perimeter'
  per: number
  extra: number
}
export interface Swatch {
  name: string
  hex: string
}
export interface Intake {
  lengthFt: number | null
  widthFt: number | null
  heightFt: number | null
  condition: string
  goals: string
  done: boolean
}

export interface Area extends Base {
  kind: 'areas'
  name: string
}
export interface Project extends Base {
  kind: 'projects'
  name: string
  areaId: string | null
  description: string
  notes: string
  priority: Priority
  status: Status
  targetDate: string
  mode: Mode
  pinned: boolean
  labor: number | null
  contingency: number
  actual: number | null
  targetBudget: number | null
  rangeLow: number | null
  rangeHigh: number | null
  colors: Swatch[]
  style: string
  intake: Intake
}
export interface Task extends Base {
  kind: 'tasks'
  projectId: string
  text: string
  done: boolean
}
export interface Material extends Base {
  kind: 'materials'
  projectId: string
  item: string
  qty: number | null
  unit: string
  unitCost: number | null
  store: string
  purchased: boolean
  sizing: Sizing | null
  /** True while the quantity came from measurements, so new measurements may update it. */
  qtyAuto: boolean
}
export interface Photo extends Base {
  kind: 'photos'
  projectId: string
  caption: string
  /** Its side of the before-and-after slider. Missing on photos saved before the slider existed. */
  stage?: '' | 'before' | 'after'
}
export interface Idea extends Base {
  kind: 'ideas'
  name: string
  areaId: string | null
  notes: string
  colors: Swatch[]
  style: string
  projectId: string | null
}
export interface List extends Base {
  kind: 'lists'
  name: string
}
export interface ListItem extends Base {
  kind: 'listItems'
  listId: string
  text: string
  done: boolean
  refId: string | null
}
export interface Favorite extends Base {
  kind: 'favorites'
  itemId: string
}

export interface ColorItem {
  type: 'color'
  id: string
  name: string
  hex: string
  family: string
  undertone: string
  pairs: string[]
}
export interface StyleItem {
  type: 'style'
  id: string
  name: string
  description: string
  materials: string[]
  palette: Swatch[]
  features: string[]
}
export type Room = 'bath' | 'kitchen' | 'bed' | 'living' | 'garage' | 'patio' | 'exterior'
export interface TemplateMaterial {
  item: string
  qty: number | null
  unit: string
  unitCost: number | null
  sizing: Sizing | null
}
export interface TemplateItem {
  type: 'template'
  id: string
  name: string
  rooms: Room[]
  description: string
  tasks: string[]
  materials: TemplateMaterial[]
  low: number
  high: number
  difficulty: 'Easy' | 'Moderate' | 'Hard'
  time: string
}
export const SLOTS = ['wall', 'trim', 'floor', 'main', 'top', 'accent', 'metal'] as const
export type Slot = (typeof SLOTS)[number]
export interface Part extends Swatch {
  finish: string
}
export type Parts = Record<Slot, Part>
/** A saved combination from the preview. */
export interface Look extends Base {
  kind: 'looks'
  name: string
  room: Room
  parts: Parts
}
export type LibraryItem = ColorItem | StyleItem | TemplateItem
/** A library entry the user made. */
export interface OwnItem extends Base {
  kind: 'library'
  item: LibraryItem
}

export type Rec = Area | Project | Task | Material | Photo | Idea | List | ListItem | Favorite | OwnItem | Look
export type Kind = Rec['kind']
export type RecOf<K extends Kind> = Extract<Rec, { kind: K }>
export interface Meta {
  homeName: string
  seeded: boolean
  lastBackup: number | null
  lastEdit: number | null
}
