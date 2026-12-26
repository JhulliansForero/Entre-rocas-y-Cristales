// Backend simulado para la vista previa sin servidor. Todo vive en memoria.
import { AxiosError } from 'axios'
import fixture from '../../../backend/apps/cabins/fixtures/initial_cabins.json'
import { calcTotal, nightsBetween, toYMD } from '../utils/format'

const photo = p => p && import.meta.env.BASE_URL + p.replace(/^\//, '')
const rows  = m => fixture.filter(x => x.model === m)

const cabins = rows('cabins.cabin').map(({ pk, fields }) => ({
  ...fields, id: pk, main_image_url: photo(fields.photo_url),
  images: rows('cabins.cabinimage').filter(i => i.fields.cabin === pk)
    .map(i => ({ id: i.pk, image: photo(i.fields.image_url), caption: i.fields.caption })),
}))

const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return toYMD(d) }
let user = null
let seq  = 0
const reservations = []

function add(data, guest) {
  const cabin = cabins.find(c => c.id === data.cabin)
  const r = {
    status: 'active', notes: '', payment_method: '', ...data,
    id: ++seq, reservation_id: `ERC-DEMO-${String(seq).padStart(4, '0')}`,
    guest_name: guest.name, guest_email: guest.email, cabin_name: cabin.name,
  }
  price(r); reservations.unshift(r)
  return r
}
function price(r) {
  r.nights = nightsBetween(r.check_in, r.check_out)
  r.total_price = calcTotal(cabins.find(c => c.id === r.cabin), r.nights, r.guests_count).total
}
const sample = { name: 'Huésped de prueba', email: 'huesped@demo.co' }
add({ cabin: 'bunker',          check_in: day(3), check_out: day(5), guests_count: 2 }, sample)
add({ cabin: 'casa-del-arbol',  check_in: day(6), check_out: day(9), guests_count: 2 }, sample)
add({ cabin: 'chalet-familiar', check_in: day(1), check_out: day(3), guests_count: 4 }, sample)

const busy = (r, skip) => reservations.some(o => o !== skip && o.status === 'active' &&
  o.cabin === r.cabin && o.check_in < r.check_out && o.check_out > r.check_in)

function blockedDates(id) {
  return reservations.filter(r => r.cabin === id && r.status === 'active').flatMap(r =>
    Array.from({ length: r.nights }, (_, n) => {
      const d = new Date(r.check_in + 'T00:00:00'); d.setDate(d.getDate() + n)
      return toYMD(d)
    }))
}

const list = a => [200, { count: a.length, results: a }]
const mine = () => reservations.filter(r => user?.role === 'admin' || r.guest_email === user?.email)

function analytics() {
  const live = reservations.filter(r => r.status !== 'cancelled')
  const sum  = a => a.reduce((s, r) => s + Number(r.total_price), 0)
  const year = new Date().getFullYear()
  const row  = a => ({ revenue: sum(a), bookings: a.length })
  const years = [...new Set([year, ...live.map(r => +r.check_in.slice(0, 4))])].sort()
  const count = s => reservations.filter(r => r.status === s).length
  return {
    selected_year: year, years_available: years,
    summary: {
      total_revenue: sum(live), total_bookings: live.length,
      avg_booking_value: live.length ? sum(live) / live.length : 0,
      active_bookings: count('active'), completed_bookings: count('completed'), cancelled_bookings: count('cancelled'),
    },
    monthly: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'].map((label, i) => ({
      month: i + 1, label, ...row(live.filter(r => r.check_in.startsWith(`${year}-${String(i + 1).padStart(2, '0')}`))),
    })),
    annual: years.map(y => ({ year: y, label: String(y), ...row(live.filter(r => r.check_in.startsWith(y))) })),
    by_cabin: cabins.map(c => ({ id: c.id, name: c.name, accent_color: c.accent_color, ...row(live.filter(r => r.cabin === c.id)) })),
  }
}

function route(method, url, params, body) {
  const [, area, id, sub] = url.split('/')
  if (area === 'auth') {
    if (id === 'login' || id === 'register') {
      const name = body.first_name || body.email.split('@')[0]
      user = { id: 1, email: body.email, first_name: name, last_name: body.last_name || '', phone: body.phone || '',
        role: body.email.startsWith('admin') ? 'admin' : 'client' }
      return [200, { access: 'demo', refresh: 'demo', user }]
    }
    if (id === 'logout') { user = null; return [200, {}] }
    if (!user) return [401, { detail: 'Inicia sesión.' }]
    if (method === 'patch') Object.assign(user, body)
    return [200, { ...user }]
  }
  if (area === 'cabins') {
    if (id === 'hero-images') return list([])
    if (!id) return method === 'get' ? list(cabins) : [400, { detail: 'La vista previa no crea alojamientos.' }]
    const c = cabins.find(x => x.id === id)
    if (!c) return [404, { detail: 'No encontrado.' }]
    if (sub === 'availability') {
      return [200, {
        is_available: c.is_available, blocked_dates: blockedDates(id),
        available: params?.check_in ? c.is_available && !busy({ cabin: id, ...params }) : undefined,
      }]
    }
    if (sub) return [400, { detail: 'La vista previa no guarda fotos.' }]
    if (method === 'patch') Object.assign(c, body)
    return [200, c]
  }
  if (area === 'reservations') {
    if (!user) return [401, { detail: 'Inicia sesión.' }]
    if (id === 'analytics') return [200, analytics()]
    if (method === 'post') {
      if (busy(body)) return [400, { check_in: 'El alojamiento no está disponible en esas fechas.' }]
      const guest = id === 'admin-create'
        ? { name: body.guest_name || body.guest_email, email: body.guest_email }
        : { name: `${user.first_name} ${user.last_name}`.trim(), email: user.email }
      return [201, add(body, guest)]
    }
    if (!id) {
      const q = (params?.search || '').toLowerCase()
      return list(mine().filter(r => (!params?.mine || r.guest_email === user.email) && (!params?.status || r.status === params.status) &&
        (!params?.cabin || r.cabin === params.cabin) &&
        (!q || `${r.reservation_id} ${r.guest_name} ${r.guest_email}`.toLowerCase().includes(q))))
    }
    const r = mine().find(x => x.id === +id)
    if (!r) return [404, { detail: 'No encontrada.' }]
    if (method === 'delete') r.status = 'cancelled'
    if (method === 'patch') {
      if (busy({ ...r, ...body }, r)) return [400, { check_in: 'El alojamiento no está disponible en esas fechas.' }]
      Object.assign(r, body); price(r)
    }
    return [200, { ...r }]
  }
  return [404, {}]
}

export async function demoAdapter(config) {
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const [status, data] = route(config.method, config.url, config.params, body)
  const response = { status, data: structuredClone(data), headers: {}, config, statusText: '' }
  if (status >= 400) throw new AxiosError('Demo', undefined, config, null, response)
  return response
}
