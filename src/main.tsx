import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { store } from './store/store'
import './styles.css'

const root = createRoot(document.getElementById('root')!)
store.init().then(
  () => root.render(<StrictMode><App /></StrictMode>),
  () => root.render(<main className="fatal"><h1>Can't open your projects</h1><p>This browser is blocking storage, which often happens in private windows. Open the app in a normal window and try again.</p></main>),
)
// Ask once the person has changed something; browsers judge the request by how much a site is used.
addEventListener('change', () => void navigator.storage?.persist?.(), { once: true })
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {})
