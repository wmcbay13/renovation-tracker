import type { StyleItem } from '../types'
import { COLORS } from './colors'

// name | description | materials | palette (color names) | signature features
const RAW = `
Modern Farmhouse|Relaxed and practical, mixing country warmth with clean lines.|Painted wood, butcher block, matte black metal, white tile|Warm Chalk,Dove Wing,Soft Black,Honey Oak|Shaker cabinets; apron-front sinks; board-and-batten walls; simple black hardware
Scandinavian|Light, calm and useful, with very little clutter.|Pale wood, wool, cotton, matte ceramic|Clear Morning White,Silver Mist,Toasted Oat,Dusty Denim|Bare light floors; layered soft lighting; open space; simple wood furniture
Mid-Century Modern|Low, tidy shapes with warm wood and confident color.|Walnut, brass, terrazzo, molded plastic|Walnut Shell,Marigold,Lagoon Teal,Fresh Linen|Tapered legs; flat-front cabinets; globe lights; graphic patterns
Industrial|Raw, honest materials with a workshop feel.|Brick, concrete, steel, reclaimed wood|Charcoal Smoke,Rusted Copper,Wet Cement,Cedar Plank|Exposed pipes and ducts; metal shelving; cage lights; concrete floors
Coastal|Breezy and bright, inspired by beach light instead of beach signs.|White oak, linen, rattan, glazed tile|Clear Morning White,Sea Glass Blue,Desert Sand,Rain Barrel|Airy curtains; woven textures; pale floors; watery tile
Traditional|Classic, balanced rooms with detailed trim.|Cherry wood, marble, polished nickel, wool rugs|Eggshell Cream,Deep Harbor,Cranberry Jam,Walnut Shell|Crown molding; raised-panel doors; matched pairs; framed art
Transitional|A comfortable middle ground between classic and modern.|Quartz, painted wood, brushed nickel, linen|Warm Greige,Fresh Linen,Stormy Slate,Espresso Bean|Simple trim; neutral walls; soft curves; mixed textures
Japandi|Japanese restraint with Scandinavian comfort.|Ash wood, bamboo, paper, stone|Oyster Shell,Mushroom Cap,Soft Black,Sage Leaf|Low furniture; hidden storage; natural texture; handmade pottery
Bohemian|Collected, colorful and personal.|Rattan, patterned tile, macrame, aged brass|Terracotta Pot,Marigold,Plum Wine,Warm Chalk|Layered rugs; many plants; mixed patterns; open display shelves
Mediterranean|Sun-warmed textures made for indoor and outdoor living.|Plaster, terracotta tile, wrought iron, olive wood|Warm Chalk,Baked Clay,Olive Branch,Lagoon Teal|Arches; textured walls; patterned tile; shaded patios
Craftsman|Sturdy, handmade character with built-in storage.|Oak, slate, art glass, hammered copper|Forest Floor,Honey Oak,Rusted Copper,Eggshell Cream|Built-in benches; wide trim; tapered columns; lantern lights
Contemporary Minimal|Quiet spaces where a few good pieces stand out.|Large-format tile, glass, smooth cabinets, stone|Clear Morning White,Pebble Path,Soft Black,Warm Greige|Handle-free cabinets; hidden lighting; clear counters; wide tile
Rustic|Cozy and rugged, with visible wood and stone.|Knotty pine, fieldstone, leather, iron|Cedar Plank,Forest Floor,Barn Door Red,Eggshell Cream|Rough wood shelves; stone accents; warm lamps; heavy hardware
Art Deco|Glamorous shapes, dark color and shine.|Marble, lacquer, velvet, polished brass|Ink Blue,Pine Shadow,Honey Oak,Blush Petal|Fan and chevron patterns; rounded mirrors; fluted panels; statement lights
`
const hexOf = (n: string) => COLORS.find((c) => c.name === n)!.hex
export const STYLES: StyleItem[] = RAW.trim().split('\n').map((r) => {
  const [name, description, materials, palette, features] = r.split('|')
  return {
    type: 'style' as const, id: 'style-' + name.toLowerCase().replace(/\W+/g, '-'), name, description,
    materials: materials.split(', '), features: features.split('; '),
    palette: palette.split(',').map((n) => ({ name: n, hex: hexOf(n) })),
  }
})
