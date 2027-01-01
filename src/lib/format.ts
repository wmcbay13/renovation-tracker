export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: Number.isInteger(n) ? 0 : 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })
/** Target dates are plain YYYY-MM-DD strings; parsing them as local time keeps the day right in every time zone. */
export const dateLabel = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
export const timeLabel = (t: number) =>
  new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Only http(s) links become clickable, so a pasted javascript: link can't run. */
export const safeUrl = (s: string) => (/^https?:\/\/\S+$/i.test(s.trim()) ? s.trim() : null)
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
