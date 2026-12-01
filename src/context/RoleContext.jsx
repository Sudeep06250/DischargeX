import { createContext, useContext, useEffect, useState } from 'react'

export const ROLES = ['Patient', 'Doctor', 'Nurse', 'Billing', 'Pharmacy', 'Transport', 'Admin']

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
    // sirf valid role wala user hi accept karo
    return u && ROLES.includes(u.role) ? u : null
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
  const login = (u) => setUser(u)
  const logout = () => setUser(null)

  return (
    <RoleContext.Provider value={{ user, role, can, login, logout }}>
      {children}
    </RoleContext.Provider>
  )
}

export const useRole = () => useContext(RoleContext)