import type { Part, Parts, Room, Slot, Swatch } from '../types'
import { COLORS } from './colors'

export type Pattern = 'plain' | 'planks' | 'herringbone' | 'tile' | 'subway' | 'marble' | 'speckle' | 'brick' | 'siding' | 'beadboard' | 'shingle' | 'pavers' | 'weave' | 'grain' | 'brushed'
/** Finishes with a color of their own bring it along when picked; the color can still be changed after. */
export const FINISHES: Record<string, { name: string; pattern: Pattern; natural?: Swatch }> = {
  paint: { name: 'Paint', pattern: 'plain' },
  beadboard: { name: 'Beadboard', pattern: 'beadboard' },
  subway: { name: 'Subway tile', pattern: 'subway' },
  tile: { name: 'Square tile', pattern: 'tile' },
  planks: { name: 'Wood planks', pattern: 'planks', natural: { name: 'Natural oak', hex: '#C49A6C' } },
  herringbone: { name: 'Herringbone wood', pattern: 'herringbone', natural: { name: 'Warm walnut', hex: '#8A6245' } },
  wood: { name: 'Solid wood', pattern: 'grain', natural: { name: 'Natural oak', hex: '#C49A6C' } },
  marble: { name: 'Marble', pattern: 'marble', natural: { name: 'White marble', hex: '#F1F0ED' } },
  quartz: { name: 'Quartz', pattern: 'speckle', natural: { name: 'Pale quartz', hex: '#E3DFD8' } },
  concrete: { name: 'Concrete', pattern: 'speckle', natural: { name: 'Bare concrete', hex: '#ADABA6' } },
  epoxy: { name: 'Flake coating', pattern: 'speckle', natural: { name: 'Gray flake', hex: '#8D9194' } },
  brick: { name: 'Brick', pattern: 'brick', natural: { name: 'Red brick', hex: '#A35B45' } },
  siding: { name: 'Lap siding', pattern: 'siding' },
  shingle: { name: 'Shingles', pattern: 'shingle', natural: { name: 'Charcoal shingle', hex: '#55565A' } },
  pavers: { name: 'Stone pavers', pattern: 'pavers', natural: { name: 'Sandstone', hex: '#C0AE95' } },
  carpet: { name: 'Carpet', pattern: 'weave' },
  fabric: { name: 'Fabric', pattern: 'weave' },
  brushed: { name: 'Brushed', pattern: 'brushed' },
  polished: { name: 'Polished', pattern: 'plain' },
}
export const METALS: Swatch[] = [
  { name: 'Brass', hex: '#C2A05A' }, { name: 'Chrome', hex: '#C6CBCF' }, { name: 'Nickel', hex: '#A9A59C' },
  { name: 'Matte black', hex: '#2C2C2E' }, { name: 'Copper', hex: '#B5714C' }, { name: 'Bronze', hex: '#5E4A3A' },
]

interface SlotSpec { label: string; finishes: string[]; start: Part }
const byName = new Map(COLORS.map((c) => [c.name, c.hex]))
/** "Finish list | starting color"; the first finish is the starting one. */
const slot = (label: string, finishes: string, color?: string): SlotSpec => {
  const list = finishes.split(' ')
  const own = FINISHES[list[0]].natural
  const sw = color ? { name: color, hex: byName.get(color) ?? METALS.find((m) => m.name === color)!.hex } : own!
  return { label, finishes: list, start: { ...sw, finish: list[0] } }
}
const metal = (label: string, color: string) => slot(label, 'brushed polished', color)
export const ROOMS: Record<Room, { name: string; slots: Record<Slot, SlotSpec> }> = {
  bath: { name: 'Bathroom', slots: {
    wall: slot('Walls', 'paint beadboard subway tile', 'Sea Glass Blue'), trim: slot('Trim', 'paint wood', 'Clear Morning White'), floor: slot('Floor', 'tile marble planks herringbone', 'Dove Wing'),
    main: slot('Vanity', 'paint wood', 'Deep Harbor'), top: slot('Vanity top', 'marble quartz concrete wood'), accent: slot('Towels and mat', 'fabric', 'Apricot Glow'), metal: metal('Fixtures', 'Brass') } },
  kitchen: { name: 'Kitchen', slots: {
    wall: slot('Walls', 'paint brick beadboard', 'Warm Chalk'), trim: slot('Backsplash', 'subway tile marble brick paint', 'Clear Morning White'), floor: slot('Floor', 'planks herringbone tile concrete'),
    main: slot('Cabinets', 'paint wood beadboard', 'Eucalyptus'), top: slot('Counters', 'quartz marble wood concrete'), accent: slot('Rug and lights', 'fabric', 'Terracotta Pot'), metal: metal('Hardware', 'Brass') } },
  bed: { name: 'Bedroom', slots: {
    wall: slot('Walls', 'paint beadboard', 'Sage Leaf'), trim: slot('Trim', 'paint wood', 'Clear Morning White'), floor: slot('Floor', 'planks herringbone carpet'),
    main: slot('Bed and nightstands', 'wood paint fabric'), top: slot('Bedding', 'fabric', 'Fresh Linen'), accent: slot('Pillows and throw', 'fabric', 'Baked Clay'), metal: metal('Lamps', 'Brass') } },
  living: { name: 'Living room', slots: {
    wall: slot('Walls', 'paint beadboard brick', 'Warm Greige'), trim: slot('Trim', 'paint wood', 'Clear Morning White'), floor: slot('Floor', 'planks herringbone carpet concrete tile'),
    main: slot('Sofa', 'fabric', 'Rain Barrel'), top: slot('Tables', 'wood marble paint'), accent: slot('Pillows, rug and art', 'fabric', 'Marigold'), metal: metal('Lamp and legs', 'Matte black') } },
  garage: { name: 'Garage', slots: {
    wall: slot('Walls', 'paint brick concrete', 'Cool Porcelain'), trim: slot('Pegboard', 'paint wood', 'Silver Mist'), floor: slot('Floor', 'epoxy concrete tile'),
    main: slot('Cabinets', 'paint wood brushed', 'Rain Barrel'), top: slot('Workbench', 'wood concrete brushed'), accent: slot('Bins and tools', 'paint', 'Ripe Persimmon'), metal: metal('Shelving', 'Matte black') } },
  patio: { name: 'Patio', slots: {
    wall: slot('House wall', 'siding brick paint', 'Oyster Shell'), trim: slot('Door and trim', 'paint wood', 'Clear Morning White'), floor: slot('Patio surface', 'pavers concrete brick planks'),
    main: slot('Seating', 'wood paint brushed'), top: slot('Shade', 'fabric wood paint', 'Fresh Linen'), accent: slot('Cushions and planters', 'fabric', 'Lagoon Teal'), metal: metal('Lights', 'Bronze') } },
  exterior: { name: 'Front exterior', slots: {
    wall: slot('House wall', 'siding brick paint', 'Warm Chalk'), trim: slot('Trim', 'paint wood', 'Clear Morning White'), floor: slot('Path', 'pavers brick concrete'),
    main: slot('Front door', 'paint wood', 'Barn Door Red'), top: slot('Roof', 'shingle brushed'), accent: slot('Shutters and pots', 'paint wood', 'Pine Shadow'), metal: metal('Lights and hardware', 'Matte black') } },
}
export const startLook = (room: Room): Parts =>
  Object.fromEntries(Object.entries(ROOMS[room].slots).map(([k, s]) => [k, { ...s.start }])) as Parts

export const lightness = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}
const vivid = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255]
  return Math.max(...c) - Math.min(...c)
}
/** Spreads a palette over a room: lightest on walls, most colorful as the accent, darkest left on the main piece. */
export function dress(room: Room, colors: Swatch[], base = startLook(room)): Parts {
  const parts = { ...base }
  const pool = [...colors].sort((a, b) => lightness(b.hex) - lightness(a.hex))
  const put = (s: Slot, c?: Swatch) => {
    if (!c) return
    const own = FINISHES[parts[s].finish].natural
    // A palette color on "Solid wood" would read as tinted wood, so painted pieces switch to paint when they can.
    const finish = own && ROOMS[room].slots[s].finishes.includes('paint') ? 'paint' : parts[s].finish
    parts[s] = { name: c.name, hex: c.hex, finish }
  }
  put('wall', pool.shift())
  const accent = [...pool].sort((a, b) => vivid(b.hex) - vivid(a.hex))[0]
  put('accent', accent)
  put('main', pool.filter((c) => c !== accent).pop())
  return parts
}
const any = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]
/** A random look built from one library color and the colors listed as going with it. Locked parts stay put. */
export function shuffleLook(room: Room, now: Parts, locked: ReadonlySet<Slot>): Parts {
  const lead = any(COLORS)
  const set = [lead, ...lead.pairs.map((n) => ({ name: n, hex: byName.get(n)! }))]
  const base = startLook(room)
  for (const [k, spec] of Object.entries(ROOMS[room].slots) as [Slot, SlotSpec][]) {
    const finish = any(spec.finishes)
    base[k] = { ...(FINISHES[finish].natural ?? base[k]), finish }
  }
  base.metal = { ...any(METALS), finish: base.metal.finish }
  const next = dress(room, set, base)
  for (const k of locked) next[k] = now[k]
  return next
}
