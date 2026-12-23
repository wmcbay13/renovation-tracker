import { COLORS } from '../data/colors'
import { STYLES } from '../data/styles'
import { TEMPLATES } from '../data/templates'
import { useStore } from '../store/store'
import type { ColorItem, LibraryItem, OwnItem, StyleItem, TemplateItem } from '../types'

/** Built-in entries plus the user's own. An own entry's id is its record id. */
export function useLibrary() {
  const s = useStore()
  const own = s.list('library')
  const mine = <T extends LibraryItem>(type: T['type']) => own.filter((o) => o.item.type === type).map((o) => ({ ...o.item, id: o.id }) as T)
  return {
    colors: [...mine<ColorItem>('color'), ...COLORS],
    styles: [...mine<StyleItem>('style'), ...STYLES],
    templates: [...mine<TemplateItem>('template'), ...TEMPLATES],
    own: new Map<string, OwnItem>(own.map((o) => [o.id, o])),
    favs: new Set(s.list('favorites').map((f) => f.itemId)),
  }
}
