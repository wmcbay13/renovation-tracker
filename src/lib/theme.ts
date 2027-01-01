import { useSyncExternalStore } from 'react'

export type ThemeChoice = 'system' | 'light' | 'dark'
const system = matchMedia('(prefers-color-scheme: dark)')
const subs = new Set<() => void>()
const read = (): ThemeChoice => {
  const t = localStorage.getItem('theme')
  return t === 'light' || t === 'dark' ? t : 'system'
}
const isDark = () => (read() === 'system' ? system.matches : read() === 'dark')
function apply() {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark() ? '#1c1814' : '#faf6f0')
  subs.forEach((f) => f())
}
system.addEventListener('change', apply)
addEventListener('storage', (e) => e.key === 'theme' && apply())
apply()

export function setTheme(t: ThemeChoice) {
  if (t === 'system') localStorage.removeItem('theme')
  else localStorage.setItem('theme', t)
  apply()
}
const sub = (f: () => void) => { subs.add(f); return () => void subs.delete(f) }
export const useTheme = () => ({ choice: useSyncExternalStore(sub, read), dark: useSyncExternalStore(sub, isDark) })
