import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCabins, getHeroImages } from '../services/cabins'
import { fmtCOP, foto, priceUnit } from '../utils/format'
import { HOTEL, MAPS_URL, POLICIES, whatsappUrl } from '../config/hotel'
import Footer from '../components/Footer'
import SearchBar from '../components/SearchBar'
import Spinner from '../components/Spinner'

// La página baja por la montaña: cada alojamiento cae en su franja, de la cima a la roca.
const LEVELS = [
  { match: 'En lo alto',    cls: 'cielo'  },
  { match: 'En las ramas',  cls: 'pino'   },
  { match: 'En la ladera',  cls: 'madera' },
  { match: 'Bajo la roca',  cls: 'roca'   },
]
const placeOf = cabin => (cabin.location || '').split('·')[0].trim()

const ACTIVITIES = [
  { img: 'cascada',  title: 'Cascada El Salto de la Foca', body: 'Caminata ecológica hasta la caída de agua. Va incluida en la tarifa.' },
  { img: 'fogata',   title: 'Fogata', body: 'Al aire libre o en la chimenea, según cómo esté la noche. También incluida.' },
  { img: 'caballos', title: 'Caballos', body: 'Viven en la finca y los encuentras en el sendero, junto con el guardián de la casa.' },
  { img: 'bici',     title: 'Ciclomontañismo', body: 'Si tienes bicicleta, tráela y recorre los alrededores.' },
]
const MORE = ['Taller de pintura', 'Juegos de mesa', 'Zona de lectura con café', 'Zona para niños menores de 7 años', 'Observación de estrellas']

export default function Home() {
  const navigate = useNavigate()
  const [cabins,  setCabins]  = useState([])
  const [loading, setLoading] = useState(true)
  const [failed,  setFailed]  = useState(false)
  const [hero,    setHero]    = useState([foto('cristal')])
  const [slide,   setSlide]   = useState(0)

  useEffect(() => {
    getCabins()
      .then(r => setCabins(r.data.results ?? r.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
    // Si el administrador subió fotos de portada, reemplazan la de por defecto
    getHeroImages()
      .then(r => {
        const imgs = (r.data.results ?? r.data).filter(i => i.active && i.image_url).map(i => i.image_url)
        if (imgs.length) setHero(imgs)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (hero.length < 2) return
    const t = setInterval(() => setSlide(i => (i + 1) % hero.length), 6000)
    return () => clearInterval(t)
  }, [hero.length])

  const search = ({ entrada, salida, personas }) =>
    navigate(`/cabinas?${new URLSearchParams({ entrada, salida, personas })}`)

  // Un alojamiento nuevo con otra ubicación cae en la ladera en vez de desaparecer
  const known  = LEVELS.map(l => l.match)
  const levels = LEVELS.map(l => ({
    ...l,
    cabins: cabins.filter(c => placeOf(c) === l.match || (l.cls === 'madera' && !known.includes(placeOf(c)))),
  })).filter(l => l.cabins.length)

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-photo">
          {hero.map((src, i) => (
            <img key={src} src={src} alt={i === slide ? 'La Casa de Cristal en lo alto de la finca' : ''}
              style={{ opacity: i === slide % hero.length ? 1 : 0 }} />
          ))}
        </div>
        <div className="wrap hero-text">
          <h1>Duerme en un árbol, sobre la montaña o dentro de la roca</h1>
          <p>Cinco alojamientos en una finca de Ráquira, Boyacá, a 25 km de Villa de Leyva. Con desayuno, caminata y fogata.</p>
          <SearchBar onSearch={search} />
        </div>
      </section>

      {loading && <div className="home-wait"><Spinner size="lg" /></div>}
      {failed && (
        <div className="wrap home-wait">
          <p>No pudimos cargar los alojamientos. Recarga la página o <a href={whatsappUrl()}>escríbenos por WhatsApp</a>.</p>
        </div>
      )}

      {levels.map(l => (
        <section key={l.cls} className={`level ${l.cls}`}>
          <Ridge />
          <div className="wrap">
            <p className="level-mark">{l.match}</p>
            {l.cabins.map(c => <Lodging key={c.id} cabin={c} onHero={c.id === 'casa-de-cristal' && hero[0] === foto('cristal')} />)}
          </div>
        </section>
      ))}

      <section className="level noche">
        <div className="noche-sky" style={{ backgroundImage: `url(${foto('noche')})` }} />
        <div className="wrap">
          <h2>Qué se hace en la finca</h2>
          <ul className="acts">
            {ACTIVITIES.map(a => (
              <li key={a.img}>
                <img src={foto(a.img)} alt="" loading="lazy" />
                <h3>{a.title}</h3>
                <p>{a.body}</p>
              </li>
            ))}
          </ul>
          <p className="acts-more">También hay: {MORE.join(', ').toLowerCase()}.</p>
        </div>
      </section>

      <section className="camping">
        <img src={foto('camping')} alt="Dos carpas en la zona de camping, bajo los pinos" loading="lazy" />
        <div>
          <h2>¿Traes carpa?</h2>
          <p>La zona de camping tiene baño y ducha propios. Cuesta {fmtCOP(30000)} por persona, y el desayuno {fmtCOP(10000)} más.</p>
          <a className="btn btn-primary btn-lg" href={whatsappUrl('Hola, quisiera reservar la zona de camping.')}>Reservar camping por WhatsApp</a>
        </div>
      </section>

      <section className="wrap info" id="llegar">
        <div>
          <h2>Cómo llegar</h2>
          <p>{HOTEL.address}.</p>
          <ul className="dist">
            <li><strong>5 km</strong> desde el pueblo de Ráquira, unos 15 minutos</li>
            <li><strong>25 km</strong> desde la plaza de Villa de Leyva</li>
            <li><strong>60 km</strong> desde Tunja</li>
          </ul>
          <a className="btn btn-secondary" href={MAPS_URL}>Abrir en Google Maps</a>
        </div>
        <div>
          <h2>Antes de reservar</h2>
          <ul className="rules">{POLICIES.map(p => <li key={p}>{p}</li>)}</ul>
          <a className="btn btn-secondary" href={whatsappUrl()}>Preguntar por WhatsApp</a>
        </div>
      </section>

      <Footer />
    </div>
  )
}

/* Perfil de montaña que separa una franja de la siguiente */
function Ridge() {
  return (
    <svg className="ridge" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 90V52l96-18 74 22 121-41 88 30 143-37 97 44 132-22 88 27 151-49 112 38 126-26 98 33 114-29v66z" />
    </svg>
  )
}

// onHero: su foto principal ya se ve en la portada, así que aquí se muestra por dentro
function Lodging({ cabin, onHero }) {
  return (
    <article className="lodging">
      <Link to={`/cabinas/${cabin.id}`} className="lodging-photo" tabIndex={-1} aria-hidden="true">
        {onHero
          ? <span className="lodging-pair"><img src={foto('cristal-vista')} alt="" /><img src={foto('cristal-interior')} alt="" /></span>
          : cabin.main_image_url && <img src={cabin.main_image_url} alt="" loading="lazy" />}
      </Link>
      <div>
        <h2>{cabin.name}</h2>
        <p>{cabin.tagline}.</p>
        <p className="lodging-price">
          <strong>{fmtCOP(cabin.price_per_night)}</strong> {priceUnit(cabin)}
          <span>Hasta {cabin.capacity} personas</span>
        </p>
        <Link to={`/cabinas/${cabin.id}`} className="btn btn-lg btn-level">
          Ver {cabin.name.replace(/^(La|El) /, (_, a) => `${a.toLowerCase()} `)}
        </Link>
      </div>
    </article>
  )
}
