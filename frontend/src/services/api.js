import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

function clearSession() {
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
  delete api.defaults.headers.common['Authorization']
}

// Una sola renovación a la vez: el backend invalida cada refresh token al usarlo,
// así que dos peticiones simultáneas con el mismo token cerrarían la sesión.
let refreshing = null

function renewAccess(refresh) {
  refreshing ??= axios
    .post(`${api.defaults.baseURL}/auth/refresh/`, { refresh })
    .then(({ data }) => {
      localStorage.setItem('access', data.access)
      if (data.refresh) localStorage.setItem('refresh', data.refresh)
      api.defaults.headers.common['Authorization'] = `Bearer ${data.access}`
      return data.access
    })
    .finally(() => { refreshing = null })
  return refreshing
}

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config
    const refresh  = localStorage.getItem('refresh')
    const isLogin  = original?.url?.startsWith('/auth/login')
    if (err.response?.status === 401 && refresh && !isLogin && !original._retry) {
      original._retry = true
      let access
      try {
        access = await renewAccess(refresh)
      } catch {
        clearSession()
        window.location.href = '/login'
        return Promise.reject(err)
      }
      original.headers['Authorization'] = `Bearer ${access}`
      return api(original)
    }
    return Promise.reject(err)
  }
)

// Vista previa sin servidor (npm run build:demo): datos en memoria, nada se envía
if (import.meta.env.VITE_DEMO) {
  api.defaults.adapter = cfg => import('#demo').then(m => m.demoAdapter(cfg))
}

export default api
