import { useEffect, useState } from 'react'
import { useRoute } from './lib/router'
import { setTheme, useTheme } from './lib/theme'
import { useStore } from './store/store'
import { Dashboard } from './pages/Dashboard'
import { Ideas } from './pages/Ideas'
import { Inspiration } from './pages/Inspiration'
import { Preview } from './pages/Preview'
import { Print } from './pages/Print'
import { ProjectPage } from './pages/ProjectPage'
import { Projects } from './pages/Projects'
import { Search } from './pages/Search'
import { exportBackup, Settings } from './pages/Settings'
import { Shopping } from './pages/Shopping'
import { Feedback } from './ui/feedback'
import { Icon } from './ui/parts'

const NAV = [['', 'Home', 'home'], ['projects', 'Projects', 'projects'], ['ideas', 'Ideas', 'ideas'], ['inspiration', 'Inspire', 'inspire'], ['shopping', 'Shopping', 'shopping'], ['preview', 'Preview', 'preview'], ['search', 'Search', 'search'], ['settings', 'Settings', 'settings']] as const
const WEEK = 7 * 86_400_000

export function App() {
  const s = useStore()
  const route = useRoute()
  const [page, a, b] = route
  const { dark } = useTheme()
  const [later, setLater] = useState(() => Number(sessionStorage.getItem('later')) || 0)
  useEffect(() => { scrollTo(0, 0) }, [page, a])
  if (page === 'print') return <Print what={a} id={b} />
  const { meta, saveError } = s.state
  const firstUse = Math.min(...[...s.state.recs.values()].map((r) => r.createdAt))
  const due = !later && meta.lastEdit != null && Date.now() - (meta.lastBackup ?? firstUse) > WEEK && meta.lastEdit > (meta.lastBackup ?? 0)
  const link = ([to, label, icon]: (typeof NAV)[number]) => <a key={to} href={'#/' + to} aria-current={page === to ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a>
  const theme = <button className="theme-btn" aria-pressed={dark} aria-label="Dark mode" onClick={() => setTheme(dark ? 'light' : 'dark')}><Icon name={dark ? 'sun' : 'moon'} /><span aria-hidden="true">{dark ? 'Light mode' : 'Dark mode'}</span></button>
  return (
    <div className="app">
      <nav className="side" aria-label="Main"><strong>{meta.homeName}</strong>{NAV.map(link)}{theme}</nav>
      <div className="topbar"><a href="#/"><strong>{meta.homeName}</strong></a><div>{NAV.slice(5).map(link)}{theme}</div></div>
      <main>
        {saveError && <p className="banner error" role="alert"><b>Your last change was not saved.</b> {saveError} Download a backup from Settings before closing this page.</p>}
        {due && <p className="banner">It's been a while since your last backup. <button className="link" onClick={() => void exportBackup()}>Download one now</button> <button className="link" onClick={() => { sessionStorage.setItem('later', '1'); setLater(1) }}>Later</button></p>}
        {page === '' && <Dashboard />}
        {page === 'projects' && (a && a !== 'status' ? <ProjectPage id={a} /> : <Projects key={b} status={b} />)}
        {page === 'ideas' && <Ideas tab={a} />}
        {page === 'inspiration' && <Inspiration tab={a} />}
        {page === 'preview' && <Preview key={`${a}/${b}`} from={a} id={b} />}
        {page === 'shopping' && <Shopping />}
        {page === 'search' && <Search />}
        {page === 'settings' && <Settings />}
        {!NAV.some(([to]) => to === page) && <p>That page doesn't exist. <a href="#/">Go home</a></p>}
      </main>
      <nav className="tabs" aria-label="Main tabs">{NAV.slice(0, 5).map(link)}</nav>
      <Feedback />
    </div>
  )
}
