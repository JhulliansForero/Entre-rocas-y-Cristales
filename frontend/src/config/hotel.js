// Datos del hotel en un solo lugar. Si cambia un teléfono o un horario, se cambia aquí.
export const HOTEL = {
  name:      'Entre Rocas y Cristales',
  phone:     '301 297 0174',
  whatsapp:  '573012970174',
  email:     'entrerocasycristales@gmail.com',
  instagram: 'entrerocasycristales',
  address:   'Vereda Resguardo Occidente, sector El Alto de la Reja, Ráquira, Boyacá',
  coords:    '5.545838,-73.659911',
  rnt:       '118048',
  checkIn:   '3:00 p. m.',
  checkOut:  '12:00 m.',
}

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${HOTEL.coords}`

export const whatsappUrl = (text = 'Hola, quisiera información sobre el alojamiento.') =>
  `https://wa.me/${HOTEL.whatsapp}?text=${encodeURIComponent(text)}`

export const POLICIES = [
  `Entrada desde las ${HOTEL.checkIn} y salida hasta las ${HOTEL.checkOut}`,
  'La reserva se confirma pagando el 50 % o el total con 7 días de anterioridad',
  'Si cancelas, la devolución se hace en los 8 días hábiles siguientes',
  'Se admiten mascotas',
]
