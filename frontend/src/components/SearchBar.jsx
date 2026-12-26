import { useState } from 'react'
import { toYMD } from '../utils/format'

const addDays = (ymd, n) => {
  const d = new Date(ymd + 'T00:00:00'); d.setDate(d.getDate() + n)
  return toYMD(d)
}

export default function SearchBar({ initial = {}, onSearch, action = 'Ver qué hay libre' }) {
  const today = toYMD(new Date())
  const [entrada,  setEntrada]  = useState(initial.entrada ?? '')
  const [salida,   setSalida]   = useState(initial.salida ?? '')
  const [personas, setPersonas] = useState(initial.personas ?? '2')

  function changeEntrada(v) {
    setEntrada(v)
    if (v && (!salida || salida <= v)) setSalida(addDays(v, 1))
  }

  return (
    <form className="search" onSubmit={e => { e.preventDefault(); onSearch({ entrada, salida, personas }) }}>
      <label>Llegada
        <input type="date" required min={today} value={entrada} onChange={e => changeEntrada(e.target.value)} />
      </label>
      <label>Salida
        <input type="date" required min={entrada ? addDays(entrada, 1) : today} value={salida} onChange={e => setSalida(e.target.value)} />
      </label>
      <label>Personas
        <select value={personas} onChange={e => setPersonas(e.target.value)}>
          {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button className="btn btn-maiz btn-lg">{action}</button>
    </form>
  )
}
