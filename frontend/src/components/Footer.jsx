import { Link } from 'react-router-dom'
import Wordmark from './Wordmark'
import { HOTEL, MAPS_URL, whatsappUrl } from '../config/hotel'

export default function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div>
          <Wordmark size="lg" variant="light" />
          <p>Alojamiento rural en Ráquira, Boyacá.<br />Registro Nacional de Turismo {HOTEL.rnt}.</p>
        </div>
        <nav aria-label="Pie de página">
          <h2>Reservas</h2>
          <Link to="/cabinas">Alojamientos y fechas</Link>
          <Link to="/perfil">Mis reservas</Link>
          <a href={whatsappUrl()}>WhatsApp {HOTEL.phone}</a>
        </nav>
        <div>
          <h2>Contacto</h2>
          <a href={`mailto:${HOTEL.email}`}>{HOTEL.email}</a>
          <a href={`https://www.instagram.com/${HOTEL.instagram}/`}>Instagram @{HOTEL.instagram}</a>
          <a href={MAPS_URL}>{HOTEL.address}</a>
        </div>
      </div>
      <p className="wrap foot-end">© {new Date().getFullYear()} {HOTEL.name}</p>
    </footer>
  )
}
