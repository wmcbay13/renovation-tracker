import { useSyncExternalStore } from 'react'

/** Hash routes, because GitHub Pages has no server to rewrite deep links. */
const sub = (cb: () => void) => {
  addEventListener('hashchange', cb)
  return () => removeEventListener('hashchange', cb)
}
export const useRoute = () =>
  useSyncExternalStore(sub, () => location.hash).replace(/^#\/?/, '').split('/').map(decodeURIComponent)
export const go = (path: string) => {
  location.hash = '/' + path
}
