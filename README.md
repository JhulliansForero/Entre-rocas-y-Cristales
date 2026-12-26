# Entre Rocas y Cristales

Sitio y sistema de reservas del alojamiento rural Entre Rocas y Cristales, en Ráquira, Boyacá.
React + Vite en el frontend; Django + PostgreSQL en el backend.

## Ponerlo en marcha

Necesitas Docker.

```bash
cp .env.example .env       # cambia SECRET_KEY y DB_PASSWORD
make up                    # construye y levanta todo en http://localhost:8080
make seed                  # carga los cinco alojamientos con sus fotos
make createsuperuser       # crea la cuenta que administra el panel
```

`make seed` vuelve a poner los textos y precios originales de esos cinco alojamientos.
Úsalo solo la primera vez.

## Mostrarlo con un enlace temporal

Con el sitio levantado:

```bash
make tunnel
```

Cloudflare imprime una dirección `https://….trycloudflare.com` que cualquiera puede abrir
mientras el comando siga corriendo.

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| Teléfono, correo, horarios y condiciones | `frontend/src/config/hotel.js` |
| Precios, textos y fotos de cada alojamiento | Panel, sección Cabañas |
| Fotos de la portada | Panel, sección Hero |
| Cobro de limpieza o impuestos | `backend/apps/reservations/pricing.py` y `frontend/src/utils/format.js` |

## Vista previa sin servidor

`cd frontend && npm ci && npm run build:demo` genera `frontend/dist-demo`, una versión del sitio
con reservas de prueba en memoria.
