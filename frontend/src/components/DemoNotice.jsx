export default function DemoNotice() {
  if (!import.meta.env.VITE_DEMO) return null
  return (
    <p className="demo-note">
      Vista previa: las reservas son de prueba y no se guardan. Para ver el panel, entra con admin@demo.co y cualquier clave inventada.
    </p>
  )
}
