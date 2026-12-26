import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { getCabin, getAvailability } from '../services/cabins'
import { fmtCOP, nightsBetween, priceUnit, toYMD } from '../utils/format'
import { HOTEL, POLICIES, whatsappUrl } from '../config/hotel'
import { useAuth } from '../context/AuthContext'
import Calendar from '../components/Calendar'
import PriceBreakdown from '../components/PriceBreakdown'
import Spinner from '../components/Spinner'
import Footer from '../components/Footer'

/* ── Lightbox ── */
function Lightbox({ images, startIdx, onClose }) {
  const [idx, setIdx] = useState(startIdx)
  const total = images.length

  const prev = useCallback(() => setIdx(i => (i - 1 + total) % total), [total])
  const next = useCallback(() => setIdx(i => (i + 1) % total), [total])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape')     onClose()
      if (e.key === 'ArrowLeft')  prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, onClose])

  // Bloquear scroll del body
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,.92)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>

      {/* Image */}
      <img
        src={images[idx].image}
        alt={images[idx].caption || `Foto ${idx + 1}`}
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '90vw', maxHeight: '88vh',
          objectFit: 'contain', borderRadius: 8,
          boxShadow: '0 24px 80px rgba(0,0,0,.6)',
          userSelect: 'none',
        }}
      />

      {/* Cerrar */}
      <button
        onClick={onClose}
        style={{
          position: 'fixed', top: 20, right: 24,
          background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)',
          color: 'white', width: 44, height: 44, borderRadius: '50%',
          fontSize: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(4px)',
        }} aria-label="Cerrar">×</button>

      {/* Contador */}
      <div style={{
        position: 'fixed', top: 24, left: '50%', transform: 'translateX(-50%)',
        color: 'rgba(255,255,255,.7)', fontSize: 13, fontFamily: 'var(--font-body)',
      }}>{images[idx].caption && `${images[idx].caption} · `}{idx + 1} de {total}</div>

      {/* ← Anterior */}
      {total > 1 && (
        <button
          onClick={e => { e.stopPropagation(); prev() }}
          style={{
            position: 'fixed', left: 20, top: '50%', transform: 'translateY(-50%)',
            background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)',
            color: 'white', width: 52, height: 52, borderRadius: '50%',
            fontSize: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)',
          }} aria-label="Foto anterior">‹</button>
      )}

      {/* → Siguiente */}
      {total > 1 && (
        <button
          onClick={e => { e.stopPropagation(); next() }}
          style={{
            position: 'fixed', right: 20, top: '50%', transform: 'translateY(-50%)',
            background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)',
            color: 'white', width: 52, height: 52, borderRadius: '50%',
            fontSize: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)',
          }} aria-label="Foto siguiente">›</button>
      )}

      {/* Thumbnails */}
      {total > 1 && (
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
            display: 'flex', gap: 8, maxWidth: '90vw', overflowX: 'auto', padding: '4px 8px',
          }}>
          {images.map((img, i) => (
            <button key={i} onClick={() => setIdx(i)}
              style={{
                width: 54, height: 40, borderRadius: 6, overflow: 'hidden',
                border: i === idx ? '2px solid white' : '2px solid transparent',
                padding: 0, cursor: 'pointer', flexShrink: 0, opacity: i === idx ? 1 : 0.55,
                transition: 'opacity .2s, border-color .2s',
              }}>
              <img src={img.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const parseDate = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? new Date(v + 'T00:00:00') : null)

export default function CabinDetail() {
  const { slug }  = useParams()
  const navigate  = useNavigate()
  const { user }  = useAuth()
  const [query]   = useSearchParams()

  const [cabin,       setCabin]       = useState(null)
  const [blocked,     setBlocked]     = useState([])
  const [loading,     setLoading]     = useState(true)
  const [dates,       setDates]       = useState({ start: null, end: null })
  const [guests,      setGuests]      = useState(1)
  const [lightboxIdx, setLightboxIdx] = useState(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([getCabin(slug), getAvailability(slug)])
      .then(([cr, ar]) => {
        const nightsTaken = ar.data.blocked_dates ?? []
        setCabin(cr.data)
        setBlocked(nightsTaken)
        setGuests(Math.min(Number(query.get('personas')) || Math.min(2, cr.data.capacity), cr.data.capacity))
        // Fechas elegidas en la búsqueda, si siguen libres
        const start = parseDate(query.get('entrada'))
        const end   = parseDate(query.get('salida'))
        const today = new Date(); today.setHours(0, 0, 0, 0)
        const clash = nightsTaken.some(d => d >= query.get('entrada') && d < query.get('salida'))
        if (start && end && start >= today && end > start && !clash) setDates({ start, end })
      })
      .catch(() => navigate('/cabinas'))
      .finally(() => setLoading(false))
  }, [slug, navigate, query])

  if (loading) return <div className="home-wait"><Spinner size="lg" /></div>
  if (!cabin) return null

  const checkIn  = toYMD(dates.start)
  const checkOut = toYMD(dates.end)
  const nights   = nightsBetween(checkIn, checkOut)

  const photos = [
    ...(cabin.main_image_url ? [{ id: 'cover', image: cabin.main_image_url, caption: cabin.name }] : []),
    ...(cabin.images ?? []).filter(i => i.image),
  ]
  const place = (cabin.location || '').split('·')[0].trim()
  const facts = [
    `Hasta ${cabin.capacity} personas`,
    `${cabin.bedrooms} ${cabin.bedrooms === 1 ? 'cama' : 'camas'}`,
    cabin.size_sqm && `${cabin.size_sqm} m²`,
    place,
  ].filter(Boolean)

  function handleReserve() {
    const p  = new URLSearchParams({ cabin: slug, check_in: checkIn, check_out: checkOut, guests })
    const to = `/reservas/nueva?${p}`
    if (user) navigate(to)
    else navigate('/login', { state: { from: to } })
  }

  return (
    <div className="page">
      {lightboxIdx !== null && (
        <Lightbox images={photos} startIdx={lightboxIdx} onClose={() => setLightboxIdx(null)} />
      )}

      <section className="det-head" style={{ background: cabin.accent_color }}>
        <div className="wrap">
          <h1>{cabin.name}</h1>
          <p>{cabin.tagline}</p>
        </div>
      </section>

      {photos.length > 0 && (
        <div className="wrap det-photos" data-n={Math.min(photos.length, 4)}>
          {photos.slice(0, 4).map((img, i) => (
            <button type="button" key={img.id} onClick={() => setLightboxIdx(i)} aria-label={`Ampliar foto: ${img.caption || cabin.name}`}>
              <img src={img.image} alt={img.caption || cabin.name} />
            </button>
          ))}
        </div>
      )}

      <div className="wrap det-grid">
        <div className="det-text">
          <ul className="facts">{facts.map(f => <li key={f}>{f}</li>)}</ul>
          <p className="det-lead">{cabin.description}</p>

          {cabin.amenities?.length > 0 && (
            <>
              <h2>Qué incluye</h2>
              <ul className="ticks">{cabin.amenities.map(a => <li key={a}>{a}</li>)}</ul>
            </>
          )}
          {cabin.experiences?.length > 0 && (
            <>
              <h2>Qué puedes hacer</h2>
              <ul className="ticks">{cabin.experiences.map(a => <li key={a}>{a}</li>)}</ul>
            </>
          )}
          <h2>Condiciones</h2>
          <ul className="rules">{POLICIES.map(p => <li key={p}>{p}</li>)}</ul>
        </div>

        <aside className="book" aria-label="Reservar">
          <p className="book-price"><strong>{fmtCOP(cabin.price_per_night)}</strong> {priceUnit(cabin)}</p>
          {cabin.is_available ? (
            <>
              <Calendar value={dates} onChange={setDates} occupied={blocked} />
              <label className="field-label" htmlFor="guests">Personas</label>
              <select id="guests" className="field-select" value={guests} onChange={e => setGuests(Number(e.target.value))}>
                {Array.from({ length: cabin.capacity }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
              </select>
              {nights > 0 && <PriceBreakdown cabin={cabin} nights={nights} guests={guests} />}
              <button onClick={handleReserve} disabled={!nights} className="btn btn-primary btn-lg btn-block">
                {!checkIn ? 'Elige tu fecha de llegada' : !checkOut ? 'Elige tu fecha de salida' : 'Reservar'}
              </button>
              {!user && <p className="book-note">Te pediremos iniciar sesión o crear una cuenta.</p>}
            </>
          ) : (
            <p>Este alojamiento no está recibiendo reservas por ahora.</p>
          )}
          <p className="book-note">
            ¿Prefieres hablar con alguien?{' '}
            <a href={whatsappUrl(`Hola, quisiera información sobre ${cabin.name}.`)}>WhatsApp {HOTEL.phone}</a>
          </p>
        </aside>
      </div>
      <Footer />
    </div>
  )
}
