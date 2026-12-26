import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { foto } from '../utils/format'
import { whatsappUrl } from '../config/hotel'

export default function Login() {
  const { login } = useAuth()
  const { state } = useLocation()
  const [form,  setForm]  = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy,  setBusy]  = useState(false)

  function handle(e) { setForm(f => ({ ...f, [e.target.name]: e.target.value })) }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(form)
      // GuestRoute lleva al usuario a donde iba
    } catch (err) {
      setError(err.response?.data?.detail || 'Credenciales incorrectas')
    } finally {
      setBusy(false)
    }
  }

  return (
    // Split layout — imagen izquierda, formulario derecha
    <div className="rg-auth-split">
      <div className="rg-auth-deco">
        <img src={foto('arbol-lado')} alt="La Casa del Árbol" />
      </div>

      {/* Right — form */}
      <div className="rg-px" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '56px 32px' }}>
        <div style={{ width: '100%', maxWidth: 420 }}>
          <h1 className="font-display" style={{ fontSize: 44, margin: '10px 0 8px' }}>Inicia sesión</h1>
          <p style={{ color: 'var(--color-muted)', marginBottom: 28, fontSize: 14 }}>
            ¿Aún no tienes cuenta?{' '}
            <Link to="/register" state={state} style={{ color: 'var(--color-moss)', fontWeight: 600 }}>Crear cuenta</Link>
          </p>

          {error && (
            <div style={{ marginBottom: 20, padding: '12px 16px', background: 'rgba(184,57,43,.08)', border: '1px solid rgba(184,57,43,.2)', borderRadius: 8, fontSize: 14, color: 'var(--color-danger)', fontFamily: 'var(--font-body)' }}>
              {error}
            </div>
          )}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <label className="field-label" htmlFor="login-email">Correo electrónico</label>
              <input id="login-email" autoComplete="email" className="input input-lg" type="email" name="email" value={form.email}
                onChange={handle} required placeholder="tunombre@correo.co" />
            </div>
            <div>
              <label className="field-label" htmlFor="login-password">Contraseña</label>
              <input id="login-password" autoComplete="current-password" className="input input-lg" type="password" name="password" value={form.password}
                onChange={handle} required placeholder="••••••••" />
            </div>
            <button type="submit" disabled={busy} className="btn btn-primary btn-lg" style={{ marginTop: 10 }}>
              {busy ? 'Ingresando…' : 'Iniciar sesión'}
            </button>

            <p style={{ fontSize: 14, color: 'var(--color-muted)', margin: 0 }}>
              ¿Olvidaste tu contraseña?{' '}
              <a href={whatsappUrl('Hola, olvidé la contraseña de mi cuenta.')} style={{ color: 'var(--color-moss)', fontWeight: 600 }}>Escríbenos por WhatsApp</a>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
