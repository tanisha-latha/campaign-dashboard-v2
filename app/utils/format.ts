// Formatting helpers (auto-imported by Nuxt from app/utils/).

// Dates and times are always shown in this time zone, on the server AND in
// the browser. If each used its own clock zone, the server-rendered page and
// the browser would disagree (a server usually runs on UTC).
export const DISPLAY_TIME_ZONE = 'America/Edmonton'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
const dayParts = (day: string) => day.split('-').map(Number) as [number, number, number]

const numberFormat = new Intl.NumberFormat('en-CA')

export const formatNumber = (n: number) => numberFormat.format(n)

export const formatMoney = (dollars: number) => `$${numberFormat.format(Math.round(dollars))}`

// Whole-number percentage, e.g. percent(48100, 60000) -> 80
export const percent = (part: number, whole: number) => (whole > 0 ? Math.round((100 * part) / whole) : 0)

// "2 h ago", "1 d ago", "just now"
export function timeAgo(iso: string | null, now = Date.now()) {
  if (!iso) return '—'
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.floor(hours / 24)
  if (days < 60) return `${days} d ago`
  return `${Math.floor(days / 30)} mo ago`
}

// "Nov 19" from an ISO date-time or a YYYY-MM-DD day
export function shortDate(value: string) {
  if (isDay(value)) {
    const [, m, d] = dayParts(value)
    return `${MONTHS[m - 1]} ${d}`
  }
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: DISPLAY_TIME_ZONE })
}

// 2026, from an ISO date-time or a YYYY-MM-DD day
export function yearOf(value: string) {
  if (isDay(value)) return dayParts(value)[0]
  return Number(new Date(value).toLocaleDateString('en-US', { year: 'numeric', timeZone: DISPLAY_TIME_ZONE }))
}

// "Oct" / "October 2026" from a YYYY-MM-DD day
export function monthName(day: string, long = false) {
  const [y, m] = dayParts(day)
  return long ? `${MONTHS_LONG[m - 1]} ${y}` : MONTHS[m - 1]!
}

// "Oct 22 – Nov 20, 2026"
export function dateRange(from: string, to: string) {
  return `${shortDate(from)} – ${shortDate(to)}, ${yearOf(to)}`
}

// "Nov 20, 10:42 AM" in the viewer's own time zone.
// Only call this in the browser (e.g. inside <ClientOnly>): the server's time
// zone data can differ from the browser's (Node 22.16 doesn't know Alberta's
// 2026 switch to permanent UTC-6), which would make the page flicker.
export function dateTime(ms: number) {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}
