import type { ColorItem } from '../types'

// name | hex | undertone | three coordinating colors (names in this list)
const RAW: Record<string, string> = {
  Whites: `
Warm Chalk|#F6F1E7|Soft yellow|Olive Branch|Baked Clay|Walnut Shell
Fresh Linen|#F3EDE2|Cream|Dusty Denim|Sage Leaf|Toasted Oat
Clear Morning White|#F7F8F6|Neutral|Deep Harbor|Soft Black|Pine Shadow
Cool Porcelain|#EEF1F3|Blue|Stormy Slate|Ink Blue|Silver Mist
Eggshell Cream|#F2E8D5|Yellow|Forest Floor|Rusted Copper|Honey Oak
Rose Milk|#F5EAE4|Pink|Faded Rose|Plum Wine|Warm Greige`,
  Beiges: `
Toasted Oat|#DCCBB0|Yellow|Fresh Linen|Olive Branch|Espresso Bean
Warm Greige|#CFC5B6|Gray-brown|Clear Morning White|Stormy Slate|Dusty Plum
Desert Sand|#D9C0A0|Orange|Warm Chalk|Baked Clay|Lagoon Teal
Oyster Shell|#D8D1C3|Green-gray|Sage Leaf|Charcoal Smoke|Fresh Linen
Biscuit|#E4D3BA|Peach|Rusted Copper|Dusty Denim|Walnut Shell
Mushroom Cap|#B8A999|Pink-brown|Rose Milk|Aubergine Night|Pine Shadow`,
  Grays: `
Silver Mist|#D5D8D8|Neutral-cool|Clear Morning White|Deep Harbor|Butter Yellow
Dove Wing|#C3C3BE|Green|Warm Chalk|Forest Floor|Faded Rose
Pebble Path|#A5A49D|Warm|Fresh Linen|Rusted Copper|Soft Black
Stormy Slate|#6F7A82|Blue|Cool Porcelain|Honey Oak|Ink Blue
Wet Cement|#8A8C8B|Neutral|Clear Morning White|Marigold|Charcoal Smoke
Lavender Ash|#B4B0B8|Violet|Rose Milk|Aubergine Night|Silver Mist`,
  Blues: `
Morning Sky|#BCD4E2|Clear blue|Clear Morning White|Desert Sand|Deep Harbor
Dusty Denim|#7F9BB3|Gray|Fresh Linen|Walnut Shell|Baked Clay
Deep Harbor|#1F3A52|Green-blue|Warm Chalk|Honey Oak|Silver Mist
Ink Blue|#26304A|Violet|Cool Porcelain|Marigold|Faded Rose
Sea Glass Blue|#A9CBC9|Green|Clear Morning White|Coral Reef|Toasted Oat
Lagoon Teal|#2F7378|Green|Desert Sand|Warm Chalk|Rusted Copper
Rain Barrel|#4F6D84|Gray|Oyster Shell|Biscuit|Soft Black`,
  Greens: `
Sage Leaf|#A9B49A|Gray|Fresh Linen|Terracotta Pot|Walnut Shell
Olive Branch|#7A7B4B|Yellow|Warm Chalk|Toasted Oat|Baked Clay
Pine Shadow|#2F4A3C|Blue|Clear Morning White|Honey Oak|Mushroom Cap
Forest Floor|#4A5638|Brown|Eggshell Cream|Rusted Copper|Dove Wing
Garden Mint|#C5DCC8|Blue|Clear Morning White|Pine Shadow|Blush Petal
Eucalyptus|#8DA399|Blue-gray|Warm Chalk|Charcoal Smoke|Faded Rose
Fern Frond|#6B8E5A|Yellow|Fresh Linen|Espresso Bean|Butter Yellow`,
  Yellows: `
Butter Yellow|#F3E0A0|Cream|Clear Morning White|Stormy Slate|Fern Frond
Marigold|#E0A030|Orange|Ink Blue|Warm Chalk|Charcoal Smoke
Honey Oak|#C9954C|Brown|Deep Harbor|Pine Shadow|Fresh Linen
Pale Straw|#EFE3BC|Green|Olive Branch|Dusty Denim|Walnut Shell
Lemon Peel|#EFD35F|Clear yellow|Silver Mist|Rain Barrel|Clear Morning White`,
  'Oranges and clays': `
Terracotta Pot|#C1704D|Red|Sage Leaf|Warm Chalk|Deep Harbor
Baked Clay|#B0603F|Brown|Fresh Linen|Olive Branch|Dusty Denim
Rusted Copper|#98502F|Red-brown|Eggshell Cream|Lagoon Teal|Forest Floor
Apricot Glow|#EDB68C|Pink|Warm Chalk|Eucalyptus|Espresso Bean
Ripe Persimmon|#D5673A|Red|Cool Porcelain|Ink Blue|Toasted Oat`,
  'Reds and pinks': `
Blush Petal|#EFD1C8|Peach|Clear Morning White|Garden Mint|Charcoal Smoke
Faded Rose|#CC9A94|Brown|Rose Milk|Eucalyptus|Ink Blue
Coral Reef|#E07F6B|Orange|Sea Glass Blue|Clear Morning White|Deep Harbor
Barn Door Red|#8C2F2B|Brown|Eggshell Cream|Pebble Path|Soft Black
Cranberry Jam|#7A2638|Blue|Rose Milk|Mushroom Cap|Pine Shadow
Dried Peony|#B56F76|Violet|Warm Greige|Aubergine Night|Fresh Linen`,
  Purples: `
Lilac Haze|#D3C8DC|Blue|Clear Morning White|Stormy Slate|Sage Leaf
Dusty Plum|#8B7284|Gray|Rose Milk|Oyster Shell|Pine Shadow
Aubergine Night|#40303F|Red|Mushroom Cap|Faded Rose|Warm Chalk
Plum Wine|#643848|Red|Blush Petal|Toasted Oat|Eucalyptus
Lavender Field|#A79BC0|Blue|Cool Porcelain|Olive Branch|Ink Blue`,
  Browns: `
Walnut Shell|#6B4F3A|Red|Warm Chalk|Sage Leaf|Dusty Denim
Espresso Bean|#3E2D25|Red-black|Fresh Linen|Apricot Glow|Fern Frond
Cedar Plank|#A07150|Orange|Clear Morning White|Pine Shadow|Rain Barrel
Milk Chocolate|#85634D|Neutral-warm|Blush Petal|Sea Glass Blue|Eggshell Cream
Driftwood Tan|#A8937B|Gray|Cool Porcelain|Lagoon Teal|Soft Black`,
  'Charcoals and blacks': `
Charcoal Smoke|#43474A|Blue-gray|Oyster Shell|Marigold|Eucalyptus
Soft Black|#2B2A29|Warm|Clear Morning White|Cedar Plank|Dove Wing
Iron Gate|#54524E|Brown|Biscuit|Terracotta Pot|Fresh Linen
Midnight Pine|#1F2B28|Green|Pale Straw|Honey Oak|Oyster Shell`,
}
const slug = (s: string) => s.toLowerCase().replace(/\W+/g, '-')
export const COLORS: ColorItem[] = Object.entries(RAW).flatMap(([family, rows]) =>
  rows.trim().split('\n').map((r) => {
    const [name, hex, undertone, ...pairs] = r.split('|')
    return { type: 'color' as const, id: 'color-' + slug(name), name, hex, family, undertone, pairs }
  }),
)
