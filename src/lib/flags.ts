const RULES: [string, RegExp][] = [
  ['Plumbing', /\b(plumb\w*|toilets?|faucets?|sinks?|vanity|vanities|shower|tub|bathtub|valves?|drains?|drainage|water lines?|dishwasher|hose bibs?)\b/i],
  ['Electrical', /\b(electric\w*|wiring|rewire|outlets?|gfci|circuits?|light fixtures?|sconces?|ceiling fan|exhaust fan|hardwired|chandelier|pendants?|under-cabinet light\w*|recessed light\w*|ev charger)\b/i],
  ['Structural', /\b(structural|load[- ]bearing|remove (a |the )?wall|joists?|beams?|footings?|foundation|framing|pergola|roof|retaining wall|deck)\b/i],
  ['Gas', /\b(gas line|gas range|natural gas|propane line|fire pit)\b/i],
]
/** Kinds of work in the text that often need a licensed pro or a permit. A prompt to check, not a ruling. */
export const proFlags = (texts: string[]) => {
  const all = texts.join('\n')
  return RULES.filter(([, re]) => re.test(all)).map(([name]) => name)
}
