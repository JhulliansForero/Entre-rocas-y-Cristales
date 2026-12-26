// Miniatura redonda del alojamiento: su foto o, si no tiene, su inicial
export default function CabinBadge({ cabin, size = 100 }) {
  const name = cabin?.short_name || cabin?.name || ''
  const base = { width: size, height: size, borderRadius: '50%', flexShrink: 0 }
  if (cabin?.main_image_url) {
    return <img src={cabin.main_image_url} alt="" style={{ ...base, objectFit: 'cover' }} />
  }
  return (
    <span className="font-display" aria-hidden="true" style={{
      ...base, display: 'grid', placeItems: 'center', color: '#fff',
      background: cabin?.accent_color || 'var(--color-forest)', fontSize: size * 0.42,
    }}>
      {name.replace(/^(La|El|Los|Las) /, '')[0]}
    </span>
  )
}
