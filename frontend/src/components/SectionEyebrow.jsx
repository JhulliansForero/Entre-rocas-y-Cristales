// Rótulo corto encima de un título
export default function SectionEyebrow({ children, color }) {
  return <p className="kicker" style={color ? { color } : undefined}>{children}</p>
}
