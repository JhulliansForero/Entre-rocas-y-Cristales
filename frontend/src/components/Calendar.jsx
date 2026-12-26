import { useMemo, useState } from 'react'
import { toYMD } from '../utils/format'

const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/** occupied: noches ocupadas en YYYY-MM-DD. Se puede salir el día en que otro llega. */
export default function Calendar({ value, onChange, occupied = [] }) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const [view, setView] = useState(() => {
    const d = value?.start ?? today
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const blocked = useMemo(() => new Set(occupied), [occupied])
  const { start, end } = value ?? {}
  const choosingEnd = Boolean(start && !end)

  // Última salida posible: la primera noche ocupada después de la entrada
  const limit = useMemo(() => {
    if (!start) return null
    const s = toYMD(start)
    return [...blocked].filter(d => d >= s).sort()[0] ?? null
  }, [start, blocked])

  const year = view.getFullYear(), month = view.getMonth()
  const lead  = (view.getDay() + 6) % 7
  const total = new Date(year, month + 1, 0).getDate()
  const days  = [
    ...Array(lead).fill(null),
    ...Array.from({ length: total }, (_, i) => new Date(year, month, i + 1)),
  ]
  const isFirstMonth = year === today.getFullYear() && month === today.getMonth()

  const canEndOn = d => choosingEnd && d > start && (!limit || toYMD(d) <= limit)

  function pick(d) {
    if (canEndOn(d)) onChange({ start, end: d })
    else onChange({ start: d, end: null })
  }

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" aria-label="Mes anterior" disabled={isFirstMonth}
          onClick={() => setView(new Date(year, month - 1, 1))}>‹</button>
        <strong aria-live="polite">
          {view.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}
        </strong>
        <button type="button" aria-label="Mes siguiente"
          onClick={() => setView(new Date(year, month + 1, 1))}>›</button>
      </div>
      <div className="cal-grid cal-dow" aria-hidden="true">
        {DAYS.map(d => <span key={d}>{d}</span>)}
      </div>
      <div className="cal-grid">
        {days.map((d, i) => {
          if (!d) return <span key={`b${i}`} />
          const ymd   = toYMD(d)
          const occ   = blocked.has(ymd)
          const past  = d < today
          const isEnd = ymd === toYMD(start) || ymd === toYMD(end)
          const mid   = start && end && d > start && d < end
          const state = isEnd ? 'sel' : mid ? 'mid' : occ ? 'occ' : ''
          return (
            <button type="button" key={ymd} data-state={state}
              disabled={past || (occ && !canEndOn(d))}
              aria-pressed={isEnd}
              aria-label={`${d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}${occ ? ', ocupado' : ''}`}
              onClick={() => pick(d)}>
              {d.getDate()}
            </button>
          )
        })}
      </div>
      <p className="cal-help">
        {choosingEnd ? 'Ahora elige el día de salida.' : 'Los días tachados ya están ocupados.'}
      </p>
    </div>
  )
}
