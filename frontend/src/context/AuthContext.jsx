import { createContext, useContext, useState, useEffect } from 'react'
import { getMe, login as apiLogin } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // Beim Start: Token prüfen
  useEffect(() => {
    const token = localStorage.getItem('tl_token')
    if (!token) { setLoading(false); return }

    getMe()
      .then(({ data }) => setUser(data))
      .catch(() => localStorage.removeItem('tl_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const { data } = await apiLogin(email, password)
    localStorage.setItem('tl_token', data.access_token)
    const me = await getMe()
    setUser(me.data)
    return me.data
  }

  const logout = () => {
    localStorage.removeItem('tl_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
