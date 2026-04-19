import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
})

// JWT automatisch anhängen
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tl_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Bei 401 → logout
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tl_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────
export const login = (email, password) =>
  api.post('/auth/login', { email, password })

export const getMe = () => api.get('/auth/me')

// ── Bots ──────────────────────────────────────
export const getBots    = ()             => api.get('/bots')
export const botAction  = (name, action) => api.post(`/bots/${name}/action`, { action })

// ── Stats ─────────────────────────────────────
export const getStats = () => api.get('/stats')

// ── Warns ─────────────────────────────────────
export const getWarns       = ()        => api.get('/warns')
export const getUserWarns   = (userId)  => api.get(`/warns/${userId}`)
export const clearUserWarns = (userId)  => api.delete(`/warns/${userId}`)

// ── Users ─────────────────────────────────────
export const getUsers    = ()                      => api.get('/users')
export const createUser  = (email, password, role) => api.post('/users', { email, password, role })
export const deleteUser  = (id)                    => api.delete(`/users/${id}`)
export const updateRole  = (id, role)              => api.patch(`/users/${id}/role?role=${role}`)

// ── WebSocket Log-Stream ──────────────────────
export const createLogSocket = (botName, onMessage) => {
  const token  = localStorage.getItem('tl_token')
  const wsBase = (import.meta.env.VITE_API_URL || window.location.origin)
    .replace(/^http/, 'ws')
    .replace(/\/api$/, '')

  const ws = new WebSocket(`${wsBase}/logs/${botName}?token=${token}&lines=100`)
  ws.onmessage = (e) => onMessage(e.data)
  ws.onerror   = () => onMessage('[WebSocket Fehler – Verbindung unterbrochen]')
  return ws
}

export default api
