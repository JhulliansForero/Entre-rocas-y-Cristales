import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getAvailability, getCabins } from '../services/cabins'
import { fmtCOP, fmtDate, nightsBetween, calcTotal, priceUnit } from '../utils/format'
import CabinBadge from '../components/CabinBadge'
import Footer from '../components/Footer'
import SearchBar from '../components/SearchBar'
import Spinner from '../components/Spinner'

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const entrada  = params.get('entrada')  || ''
  const salida   = params.get('salida')   || ''
  const personas = params.get('personas') || ''
  const nights   = nightsBetween(entrada, salida)

  const [cabins,  setCabins]  = useState([])
  const [free,    setFree]    = useState({})
  const [loading, setLoading] = useState(true)
  const [failed,  setFailed]  = useState(false)
  const [sort,    setSort]    = useState('order')

  useEffect(() => {
    getCabins()
      .then(r => setCabins(r.data.results ?? r.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setFree({})
    if (!nights || !cabins.length) return
    let stale = false
    Promise.all(cabins.map(c =>
      getAvailability(c.id, { check_in: entrada, check_out: salida })
        .then(r => [c.id, r.data.available])
        .catch(() => [c.id, undefined])
    )).then(rows => { if (!stale) setFree(Object.fromEntries(rows)) })
    return () => { stale = true }
  }, [cabins, entrada, salida, nights])

  const list = useMemo(() => {
    const l = cabins.map(c => ({
      ...c,
      fits: !personas || Number(personas) <= c.capacity,
      open: c.is_available && free[c.id] !== false,
    }))
    const by = {
      order: (a, b) => a.order - b.order,
      asc:   (a, b) => a.price_per_night - b.price_per_night,
      desc:  (a, b) => b.price_per_night - a.price_per_night,
    }[sort]
    // Primero lo que sí se puede reservar
    return l.sort((a, b) => (b.fits && b.open) - (a.fits && a.open) || by(a, b))
  }, [cabins, free, personas, sort])

  const usable = list.filter(c => c.fits && c.open).length
  const query  = nights ? `?${new URLSearchParams({ entrada, salida, personas })}` : ''

  return (
    <div className="page">
      <section className="cat-head">
        <div className="wrap">
          <h1>Elige a qué altura quieres dormir</h1>
          <SearchBar key={params.toString()} initial={{ entrada, salida, personas: personas || '2' }}
            onSearch={v => setParams(v)} action={nights ? 'Cambiar fechas' : 'Ver qué hay libre'} />
        </div>
      </section>

      <section className="wrap cat-body">
        <div className="cat-bar">
          <p>
            {nights
              ? `${usable} de ${list.length} disponibles del ${fmtDate(entrada)} al ${fmtDate(salida)}`
              : 'Todos incluyen desayuno, caminata, fogata y baño privado.'}
          </p>
          <label>Ordenar
            <select className="field-select" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="order">De la cima a la roca</option>
              <option value="asc">Menor precio</option>
              <option value="desc">Mayor precio</option>
            </select>
          </label>
        </div>

        {loading ? <div className="home-wait"><Spinner size="lg" /></div>
          : failed ? <p className="home-wait">No pudimos cargar los alojamientos. Recarga la página para intentar de nuevo.</p>
          : (
            <ul className="cat-list">
              {list.map(c => (
                <CatalogRow key={c.id} cabin={c} nights={nights} guests={Number(personas) || 2} query={query} />
              ))}
            </ul>
          )}
      </section>
      <Footer />
    </div>
  )
}

function CatalogRow({ cabin, nights, guests, query }) {
  const why = !cabin.is_available ? 'No recibe reservas por ahora'
    : !cabin.fits ? `Solo caben ${cabin.capacity} personas`
    : !cabin.open ? 'Ocupado en esas fechas'
    : null
  return (
    <li className={why ? 'off' : ''}>
      <Link to={`/cabinas/${cabin.id}${query}`}>
        <div className="cat-photo">
          {cabin.main_image_url
            ? <img src={cabin.main_image_url} alt="" loading="lazy" />
            : <CabinBadge cabin={cabin} size={200} />}
        </div>
        <div className="cat-text">
          <h2>{cabin.name}</h2>
          <p>{cabin.tagline}</p>
          <p className="cat-meta">{(cabin.location || '').split('·')[0].trim()}, hasta {cabin.capacity} personas</p>
        </div>
        <div className="cat-price">
          {why ? <p className="cat-why">{why}</p> : (
            <>
              <strong>{fmtCOP(nights ? calcTotal(cabin, nights, guests).total : cabin.price_per_night)}</strong>
              <span>{nights ? `en total, ${nights} ${nights === 1 ? 'noche' : 'noches'}` : priceUnit(cabin)}</span>
            </>
          )}
          <span className="cat-go">Ver detalles</span>
        </div>
      </Link>
    </li>
  )
}
