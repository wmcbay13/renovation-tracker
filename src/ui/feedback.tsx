import { useEffect, useRef, useState, type ReactNode } from 'react'

/** App-wide toast, confirm and prompt, callable from anywhere. */
interface Toast { text: string; undo?: () => void; key: number }
interface Ask { title: string; body?: string; action: string; danger?: boolean; input?: string; done: (v: string | null) => void }
let showToast: (t: Toast) => void = () => {}
let showAsk: (a: Ask) => void = () => {}
let n = 0
export const toast = (text: string, undo?: () => void) => showToast({ text, undo, key: ++n })
export const confirmBox = (a: Pick<Ask, 'title' | 'body' | 'action' | 'danger'>) =>
  new Promise<boolean>((ok) => showAsk({ ...a, done: (v) => ok(v !== null) }))
export const promptBox = (title: string, input = '', action = 'Save') =>
  new Promise<string | null>((ok) => showAsk({ title, input, action, done: (v) => ok(v?.trim() || null) }))

export function Feedback() {
  const [t, setT] = useState<Toast | null>(null)
  const [a, setA] = useState<Ask | null>(null)
  useEffect(() => {
    showToast = setT
    showAsk = setA
  }, [])
  useEffect(() => {
    if (!t) return
    const h = setTimeout(() => setT(null), t.undo ? 9000 : 4000)
    return () => clearTimeout(h)
  }, [t])
  const finish = (v: string | null) => {
    a?.done(v)
    setA(null)
  }
  return (
    <>
      <div className="toast-area" role="status">
        {t && (
          <div className="toast" key={t.key}>
            <span>{t.text}</span>
            {t.undo && <button onClick={() => { t.undo!(); setT(null) }}>Undo</button>}
            <button aria-label="Dismiss" onClick={() => setT(null)}>✕</button>
          </div>
        )}
      </div>
      {a && (
        <Modal title={a.title} onClose={() => finish(null)}>
          <form onSubmit={(e) => { e.preventDefault(); finish(String(new FormData(e.currentTarget).get('v') ?? '')) }}>
            {a.body && <p>{a.body}</p>}
            {a.input !== undefined && <input name="v" aria-label={a.title} defaultValue={a.input} autoFocus maxLength={120} />}
            <div className="actions end">
              <button type="button" className="btn" onClick={() => finish(null)}>Cancel</button>
              <button className={'btn ' + (a.danger ? 'danger' : 'primary')}>{a.action}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="modal">
        <header><h2>{title}</h2><button className="icon-btn" aria-label="Close" onClick={onClose}>✕</button></header>
        {children}
      </div>
    </dialog>
  )
}
