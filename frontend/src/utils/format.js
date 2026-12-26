export function fmtCOP(n) {
  return new Intl.NumberFormat('es-CO', {
    style:                 'currency',
    currency:              'COP',
    maximumFractionDigits: 0,
  }).format(n)
}

export function fmtDate(d) {
  if (!d) return '—'
  const dt = d instanceof Date ? d : new Date(d + 'T00:00:00')
  return dt.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

// Fecha local en YYYY-MM-DD. No usar toISOString(): convierte a UTC y puede correr el día.
export function toYMD(d) {
  if (!d) return null
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function nightsBetween(start, end) {
  if (!start || !end) return 0
  const a = start instanceof Date ? start : new Date(start)
  const b = end   instanceof Date ? end   : new Date(end)
  return Math.max(0, Math.round((b - a) / 86400000))
}

// Mismas reglas que backend/apps/reservations/pricing.py
const CLEANING_FEE = 0
const TAX_RATE     = 0

export function calcTotal(cabin, nights, guests = 1) {
  if (!cabin || !nights) return { subtotal: 0, cleaning: 0, taxes: 0, total: 0 }
  const units    = cabin.price_per_person ? guests : 1
  const subtotal = Number(cabin.price_per_night) * nights * units
  const taxes    = Math.round(subtotal * TAX_RATE)
  return { subtotal, cleaning: CLEANING_FEE, taxes, total: subtotal + CLEANING_FEE + taxes }
}

export const priceUnit = cabin => (cabin.price_per_person ? 'por persona y noche' : 'por noche')

// Fotos de public/fotos, respetando la ruta base del build
export const foto = name => `${import.meta.env.BASE_URL}fotos/${name}.jpg`
