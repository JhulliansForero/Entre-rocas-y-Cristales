import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import '@fontsource/sansita/800.css'
import '@fontsource-variable/archivo/wght.css'
import './index.css'

// La vista previa vive dentro de otra página y no controla la URL
const Router = import.meta.env.VITE_DEMO ? MemoryRouter : BrowserRouter

if (import.meta.env.VITE_DEMO) {
  // Algunos visores bloquean localStorage
  try { localStorage.removeItem('access') } catch {
    const mem = new Map()
    Object.defineProperty(window, 'localStorage', { value: {
      getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k),
    } })
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
)
