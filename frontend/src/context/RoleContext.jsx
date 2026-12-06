import { createContext, useContext, useEffect, useState } from 'react'
import { getToken, setToken } from '../api'

export const ROLES = ['Patient', 'Doctor', 'Nurse', 'Billing', 'Pharmacy', 'Transport', 'Admin']

// UI ke liye. Asli permission check server karta hai.
// null = sab kuch kar sakta hai. 'start' = naya discharge shuru karna.
const PERMS = {
  Admin: null,
  Doctor: ['summary', 'start'],
  Nurse: ['nursing'],
  Billing: ['billing'],
  Pharmacy: ['pharmacy'],
  Transport: ['transport'],
  Patient: [],
}

const KEY = 'dischargex-user'
const RoleContext = createContext(null)

export function RoleProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const u = JSON.parse(localStorage.getItem(KEY))
      // valid role aur token dono ho tabhi accept karo
      return getToken() && u && ROLES.includes(u.role) ? u : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (user) localStorage.setItem(KEY, JSON.stringify(user))
    else localStorage.removeItem(KEY)
  }, [user])

  const role = user?.role ?? null
  const can = (key) => role !== null && (PERMS[role] === null || PERMS[role].includes(key))

  // Server se aaya {token, user}
  const login = (data) => {
    setToken(data.token)
    setUser(data.user)
  }
  const logout = () => {
    setToken(null)
    setUser(null)
  }

  return (
    <RoleContext.Provider value={{ user, role, can, login, logout }}>
      {children}
    </RoleContext.Provider>
  )
}

export const useRole = () => useContext(RoleContext)