export default function Wordmark({ size = 'md', variant = 'ink' }) {
  const px = { sm: 17, md: 21, lg: 30, xl: 40 }[size] ?? 21
  return (
    <span className="font-display" style={{
      fontSize: px, lineHeight: 1, whiteSpace: 'nowrap',
      color: variant === 'light' ? '#fff' : 'var(--color-ink)',
    }}>
      Entre Rocas y Cristales
    </span>
  )
}

export function Monogram({ size = 36 }) {
  return (
    <span style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, background: '#f7f7f7', display: 'block' }}>
      <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="" width={size} height={size}
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 85%' }} />
    </span>
  )
}
