import { useEffect, useState, type PointerEvent } from 'react'
import { store } from '../store/store'
import type { Photo } from '../types'

/** A link to a stored photo's bytes, or '' until they load. */
export function usePhotoUrl(id: string) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let u = ''
    let live = true
    // Wait for any save in progress, so a photo added a moment ago is readable.
    void store.flush().then(() => store.getBlob(id)).then((b) => { if (b && live) setUrl((u = URL.createObjectURL(b))) })
    return () => { live = false; setUrl(''); if (u) URL.revokeObjectURL(u) }
  }, [id])
  return url
}

/** Two photos in one frame with a divider to drag, or to move with the arrow keys. */
export function BeforeAfter({ before, after }: { before: Photo; after: Photo }) {
  const [at, setAt] = useState(50)
  const a = usePhotoUrl(before.id)
  const b = usePhotoUrl(after.id)
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setAt(Math.round(Math.min(100, Math.max(0, ((e.clientX - box.left) / box.width) * 100))))
  }
  if (!a || !b) return null
  return (
    <div className="compare" data-testid="compare"
      onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); drag(e) }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e) }}>
      <img src={b} alt={`After: ${after.caption || 'project photo'}`} draggable={false} />
      <img src={a} alt={`Before: ${before.caption || 'project photo'}`} draggable={false} style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} />
      <span className="tag" aria-hidden="true">Before</span><span className="tag right" aria-hidden="true">After</span>
      <i style={{ left: `${at}%` }} />
      {/* For keyboards and screen readers. The frame handles touch, because iPhones ignore taps beside a slider's thumb. */}
      <input type="range" min={0} max={100} value={at} aria-label="Before and after divider" aria-valuetext={`${at}% before, ${100 - at}% after`} onChange={(e) => setAt(Number(e.target.value))} />
    </div>
  )
}
