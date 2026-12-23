import type { Room, Sizing, TemplateItem, TemplateMaterial } from '../types'

const floor = (per = 1, extra = 1.1): Sizing => ({ basis: 'floor', per, extra })
const walls = (per = 350, extra = 2): Sizing => ({ basis: 'walls', per, extra })
const edge = (per = 1, extra = 1.1): Sizing => ({ basis: 'perimeter', per, extra })
/** Pass a Sizing instead of a number when the quantity depends on the room, so it stays blank until measured. */
const m = (item: string, qty: number | Sizing | null, unit: string, unitCost: number): TemplateMaterial =>
  typeof qty === 'object' ? { item, qty: null, unit, unitCost, sizing: qty } : { item, qty, unit, unitCost, sizing: null }
const t = (
  name: string, rooms: Room[], description: string, low: number, high: number,
  difficulty: TemplateItem['difficulty'], time: string, tasks: string[], materials: TemplateMaterial[],
): TemplateItem => ({
  type: 'template', id: 'template-' + name.toLowerCase().replace(/\W+/g, '-'),
  name, rooms, description, low, high, difficulty, time, tasks, materials,
})
const wallPaint = m('Interior wall paint', walls(), 'gallon', 45)
const paintKit = m('Rollers, brushes and tape', 1, 'kit', 35)

export const TEMPLATES: TemplateItem[] = [
  t('Bathroom Paint Refresh', ['bath'], 'New color with paint made for damp rooms.', 90, 350, 'Easy', '1 weekend',
    ['Patch and sand walls', 'Clean and tape edges', 'Prime stains', 'Paint two coats', 'Replace caulk'],
    [m('Moisture-resistant paint', walls(), 'gallon', 50), m('Stain-blocking primer', 1, 'gallon', 28), paintKit, m('Bathroom caulk', 1, 'tube', 9)]),
  t('Vanity and Faucet Swap', ['bath'], 'Replace a dated vanity, top and faucet.', 400, 2500, 'Moderate', '1–2 days',
    ['Measure the space and pipe locations', 'Shut off water', 'Remove old vanity', 'Set and level new vanity', 'Connect faucet and drain', 'Check for leaks'],
    [m('Vanity with top', 1, 'each', 600), m('Faucet', 1, 'each', 130), m('Supply lines and drain kit', 1, 'set', 40), m('Silicone sealant', 1, 'tube', 9)]),
  t('Bathroom Lighting Update', ['bath'], 'Brighter, more even light at the mirror.', 150, 900, 'Moderate', '1 day',
    ['Turn off the breaker', 'Remove old light fixture', 'Install damp-rated light fixture', 'Add dimmer', 'Test'],
    [m('Damp-rated vanity light', 1, 'each', 160), m('Dimmer switch', 1, 'each', 30), m('LED bulbs', 4, 'each', 6)]),
  t('Bathroom Floor Replacement', ['bath'], 'Water-resistant flooring over a sound subfloor.', 400, 3000, 'Hard', '2–4 days',
    ['Remove toilet and old flooring', 'Repair subfloor', 'Lay out pattern', 'Install new flooring', 'Refit toilet and trim'],
    [m('Porcelain tile or waterproof plank', floor(), 'sq ft', 5), m('Underlayment', floor(), 'sq ft', 1.75), m('Thinset and grout', floor(50, 1), 'bag set', 45), m('Toilet wax ring', 1, 'each', 8)]),
  t('Tub to Walk-In Shower', ['bath'], 'A full wet-area conversion.', 3500, 15000, 'Hard', '1–3 weeks',
    ['Get plumbing quotes', 'Check permit rules', 'Remove tub', 'Move drain and shower valve', 'Waterproof walls and base', 'Tile and grout', 'Install glass'],
    [m('Shower base', 1, 'each', 500), m('Shower valve and trim', 1, 'set', 300), m('Waterproofing kit', 1, 'kit', 250), m('Wall tile', null, 'sq ft', 6), m('Glass panel or door', 1, 'each', 900)]),
  t('Garage Storage Wall', ['garage'], 'Get everything off the floor.', 250, 1800, 'Easy', '1 weekend',
    ['Sort and donate', 'Find and mark studs', 'Install wall track', 'Hang hooks and shelves', 'Label bins'],
    [m('Wall track system', 2, 'set', 130), m('Heavy-duty shelving unit', 2, 'each', 140), m('Hooks and holders', 1, 'set', 45), m('Lidded storage bins', 10, 'each', 12)]),
  t('Garage Workbench', ['garage'], 'A solid bench with tool storage above.', 180, 900, 'Moderate', '1 weekend',
    ['Choose bench size and height', 'Cut lumber', 'Assemble frame', 'Attach top', 'Mount pegboard'],
    [m('Framing lumber', 10, 'board', 6), m('Plywood top', 1, 'sheet', 65), m('Structural screws', 1, 'box', 18), m('Pegboard and hooks', 1, 'set', 60)]),
  t('Garage Floor Coating', ['garage'], 'A tough finish that is easier to clean.', 250, 3500, 'Moderate', '3–5 days',
    ['Empty the garage', 'Test concrete for moisture', 'Degrease and etch', 'Repair cracks', 'Apply coating and flakes', 'Let cure before parking'],
    [m('Floor coating kit', floor(250, 1), 'kit', 160), m('Concrete crack filler', 2, 'tube', 14), m('Degreaser', 1, 'gallon', 20)]),
  t('Garage Lighting Upgrade', ['garage'], 'Bright, even light for working and parking.', 120, 900, 'Moderate', '1 day',
    ['Plan light layout', 'Turn off the breaker', 'Mount LED lights', 'Connect wiring', 'Add motion switch'],
    [m('Linked LED shop lights', 4, 'each', 40), m('Motion sensor switch', 1, 'each', 28)]),
  t('Paver Patio', ['patio'], 'A long-lasting surface on a proper gravel base.', 1200, 9000, 'Hard', '1–3 weekends',
    ['Call 811 to mark buried lines', 'Mark area and slope', 'Dig out base', 'Compact gravel and sand', 'Lay pavers', 'Add edging', 'Sweep in joint sand'],
    [m('Pavers', floor(), 'sq ft', 5), m('Paver base gravel (4 in deep)', floor(81, 1.1), 'cu yd', 55), m('Bedding sand (1 in deep)', floor(324, 1.1), 'cu yd', 50), m('Edging', edge(), 'ft', 2.5), m('Joint sand', floor(75, 1), 'bag', 28)]),
  t('Patio Surface Repair', ['patio'], 'Clean, patch and seal tired concrete.', 100, 900, 'Easy', '1 weekend',
    ['Pressure wash', 'Fill cracks', 'Patch chips', 'Apply sealer'],
    [m('Concrete patch', 1, 'pail', 30), m('Crack filler', 2, 'tube', 14), m('Concrete sealer', floor(200, 1), 'gallon', 38)]),
  t('Patio Shade', ['patio'], 'Make the patio usable on hot afternoons.', 150, 5000, 'Moderate', '1–3 days',
    ['Track the sun through the day', 'Choose sail, umbrella or pergola', 'Check permit and HOA rules', 'Set anchors or posts', 'Install shade'],
    [m('Shade sail or large umbrella', 1, 'each', 160), m('Mounting posts', 2, 'each', 70), m('Hardware kit', 1, 'kit', 40), m('Post concrete', 4, 'bag', 7)]),
  t('Patio Lights and Plants', ['patio'], 'Easy atmosphere without major work.', 150, 900, 'Easy', '1 weekend',
    ['Plan light path to an outdoor outlet', 'Hang string lights', 'Choose plants for the sun you get', 'Fill planters', 'Set watering routine'],
    [m('Outdoor string lights', 2, 'strand', 40), m('Large planters', 4, 'each', 45), m('Potting mix', 6, 'bag', 14), m('Plants', 8, 'each', 15)]),
  t('Kitchen Cabinet Repaint', ['kitchen'], 'A big change without new cabinets.', 200, 900, 'Moderate', '1–2 weeks',
    ['Remove and label doors', 'Degrease', 'Sand and prime', 'Paint two or three coats', 'Install new hardware'],
    [m('Bonding primer', 1, 'gallon', 40), m('Cabinet enamel', 1, 'gallon', 75), m('Cabinet hardware', 25, 'each', 5), paintKit]),
  t('Kitchen Backsplash', ['kitchen'], 'Protect the wall and add pattern.', 250, 1800, 'Moderate', '1 weekend',
    ['Measure backsplash area', 'Turn off outlets at the breaker', 'Dry-lay tile', 'Set tile', 'Grout and seal'],
    [m('Backsplash tile', null, 'sq ft', 9), m('Tile adhesive', 1, 'pail', 35), m('Grout and sealer', 1, 'set', 35)]),
  t('Under-Cabinet Lighting', ['kitchen'], 'Light the counters where you work.', 80, 600, 'Easy', '1 day',
    ['Measure cabinet runs', 'Choose plug-in or hardwired', 'Mount LED strips', 'Hide cords'],
    [m('LED strip kit', 2, 'kit', 50), m('Cord covers', 1, 'pack', 15)]),
  t('Bedroom Makeover', ['bed'], 'Paint, light and textiles for a calmer room.', 250, 1500, 'Easy', '1 weekend',
    ['Choose a palette', 'Paint walls', 'Hang curtains', 'Swap lamps', 'Refresh bedding'],
    [wallPaint, paintKit, m('Curtains and rod', 1, 'set', 90), m('Bedside lamps', 2, 'each', 50), m('Bedding set', 1, 'set', 130)]),
  t('Closet Organizer', ['bed'], 'Double the usable hanging and shelf space.', 150, 1500, 'Moderate', '1 weekend',
    ['Empty and sort', 'Measure closet', 'Plan rods and shelves', 'Install system', 'Add lighting'],
    [m('Closet system kit', 1, 'kit', 280), m('Matching hangers', 3, 'pack', 18), m('Battery closet light', 1, 'each', 25)]),
  t('Bedroom Accent Wall', ['bed', 'living'], 'Wood trim or bold paint on one wall.', 80, 600, 'Moderate', '1 weekend',
    ['Choose the wall', 'Plan trim layout', 'Attach trim to studs', 'Fill and sand', 'Paint'],
    [m('Primed trim boards', null, 'ft', 1.5), m('Accent paint', 1, 'gallon', 45), m('Construction adhesive', 2, 'tube', 7), paintKit]),
  t('Living Room Built-In Shelves', ['living'], 'Storage and display that looks original to the house.', 500, 4000, 'Hard', '2–4 weekends',
    ['Measure wall', 'Set base cabinets', 'Build shelf boxes', 'Attach to studs', 'Trim and paint'],
    [m('Base cabinets', 2, 'each', 220), m('Paint-grade plywood', 4, 'sheet', 65), m('Trim', null, 'ft', 2), m('Primer and paint', 1, 'set', 85)]),
  t('Living Room Paint and Trim', ['living'], 'Fresh walls with crisp trim.', 150, 700, 'Easy', '1 weekend',
    ['Move furniture', 'Patch walls', 'Cut in edges', 'Roll two coats', 'Paint trim'],
    [wallPaint, m('Trim paint', 1, 'gallon', 50), paintKit]),
  t('Plank Floor Replacement', ['bed', 'living', 'kitchen'], 'Click-together flooring for a whole room.', 600, 5000, 'Moderate', '2–4 days',
    ['Let flooring adjust to the room', 'Remove old flooring', 'Level subfloor', 'Install planks', 'Fit baseboards'],
    [m('Plank flooring', floor(), 'sq ft', 3.5), m('Underlayment', floor(), 'sq ft', 0.6), m('Baseboard', edge(), 'ft', 1.8)]),
  t('Front Door Refresh', ['exterior'], 'Curb appeal in a day.', 80, 700, 'Easy', '1 day',
    ['Clean and sand door', 'Prime and paint', 'Replace handle set', 'Update house numbers', 'Add planters'],
    [m('Exterior door paint', 1, 'quart', 28), m('Handle set', 1, 'each', 130), m('House numbers', 1, 'set', 35), m('Planters', 2, 'each', 45)]),
  t('Front Bed Landscaping', ['exterior'], 'Layered, low-care planting along the front.', 250, 2500, 'Moderate', '1–2 weekends',
    ['Call 811 to mark buried lines', 'Remove old plants', 'Improve soil', 'Edge beds', 'Plant shrubs and perennials', 'Mulch'],
    [m('Shrubs', 5, 'each', 38), m('Perennials', 12, 'each', 14), m('Bed edging', null, 'ft', 2), m('Mulch', 12, 'bag', 5)]),
]

/** The three first projects. Quantities that depend on size are blank until measured. */
export const STARTERS: (TemplateItem & { area: string })[] = [
  {
    area: 'Downstairs Bathroom',
    ...t('Downstairs Bathroom Refresh', ['bath'], 'Ideas to weigh: paint, vanity, fixtures, lighting and flooring.', 1200, 8000, 'Moderate', 'Depends on scope',
      ['Measure the room and take photos', 'Choose paint color', 'Choose vanity and check pipe locations', 'Choose faucet, toilet and hardware', 'Choose lighting and check wiring', 'Choose flooring and check subfloor', 'Get quotes for plumbing and electrical work'],
      [m('Moisture-resistant paint', walls(), 'gallon', 50), paintKit, m('Vanity with top', 1, 'each', 600), m('Faucet', 1, 'each', 130), m('Damp-rated vanity light', 1, 'each', 160), m('Water-resistant flooring', floor(), 'sq ft', 5), m('Towel bar and hardware', 1, 'set', 60)]),
  },
  {
    area: 'Garage',
    ...t('Garage Organization and Upgrade', ['garage'], 'Ideas to weigh: storage, shelving, workbench, lighting and floor coating.', 800, 6000, 'Moderate', 'Depends on scope',
      ['Measure walls, floor and ceiling height', 'Sort: keep, donate, recycle', 'Plan storage zones', 'Install shelving', 'Build or buy workbench', 'Upgrade lighting and check wiring', 'Repair and coat floor'],
      [m('Heavy-duty shelving unit', 2, 'each', 140), m('Wall track system', 1, 'set', 130), m('Lidded storage bins', 10, 'each', 12), m('Workbench', 1, 'each', 250), m('LED shop lights', 4, 'each', 40), m('Floor coating kit', floor(250, 1), 'kit', 160)]),
  },
  {
    area: 'Back Patio',
    ...t('Back Patio Makeover', ['patio'], 'Ideas to weigh: surface repair or pavers, shade, seating, lighting and plants.', 1000, 12000, 'Moderate', 'Depends on scope',
      ['Measure patio and note sun and drainage', 'Decide: repair surface or lay pavers', 'Choose shade', 'Choose seating', 'Plan outdoor lighting', 'Choose plants for the light', 'Check permit and HOA rules'],
      [m('Pavers (skip if repairing)', floor(), 'sq ft', 5), m('Shade sail or large umbrella', 1, 'each', 160), m('Seating set', 1, 'set', 600), m('Outdoor string lights', 2, 'strand', 40), m('Large planters', 3, 'each', 45), m('Plants', 6, 'each', 15)]),
  },
]
export const AREA_NAMES = ['Downstairs Bathroom', 'Bathroom 2', 'Bathroom 3', 'Bedroom 1', 'Bedroom 2', 'Bedroom 3', 'Bedroom 4', 'Bedroom 5', 'Kitchen', 'Living Room', 'Garage', 'Back Patio', 'Front Exterior']

/** Guess the room type from an area's name; null when the name gives no clue. */
export function roomOf(area: string): Room | null {
  const rules: [Room, RegExp][] = [
    ['bath', /bath|powder|shower|restroom/i], ['kitchen', /kitchen|pantry/i], ['garage', /garage|shop|shed/i],
    ['patio', /patio|deck|back ?yard|porch|pool/i], ['exterior', /front|exterior|yard|outside|facade|driveway/i],
    ['bed', /bed|nursery|guest|closet/i], ['living', /living|family|den|office|dining|hall|room/i],
  ]
  return rules.find(([, re]) => re.test(area))?.[0] ?? null
}
