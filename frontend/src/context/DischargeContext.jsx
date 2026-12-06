import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api, getToken, SOCKET_URL } from '../api'
import { useRole } from './RoleContext'
import { makeDemoCases } from '../utils/seed'

const DischargeContext = createContext(null)

export function DischargeProvider({ children }) {
  const { user, logout } = useRole()
  const [cases, setCases] = useState([])

  const logoutRef = useRef(logout)
  logoutRef.current = logout

  const refresh = useCallback(async () => {
    try {
      setCases(await api('/cases'))
    } catch (e) {
      if (e.status === 401) logoutRef.current()
    }
  }, [])

  // Login hote hi data lao aur live updates sunna shuru karo
  useEffect(() => {
    if (!user) {
      setCases([])
      return
    }
    refresh()
    const socket = io(SOCKET_URL, { auth: { token: getToken() } })
    socket.on('cases:changed', refresh)
    return () => socket.disconnect()
  }, [user, refresh])

  const act = async (path, method = 'POST', body) => {
    try {
      await api(path, { method, body })
    } catch (e) {
      if (e.status === 401) logoutRef.current()
      else console.error(e.message)
    }
    refresh()
  }

  const startDischarge = (patient) => act('/cases', 'POST', { patient })
  const startTask = (id, key) => act(`/cases/${id}/tasks/${key}`, 'PATCH', { action: 'start' })
  const finishTask = (id, key) => act(`/cases/${id}/tasks/${key}`, 'PATCH', { action: 'finish' })
  const setReason = (id, key, reason) => act(`/cases/${id}/tasks/${key}`, 'PATCH', { action: 'reason', reason })
  const logDeparture = (id) => act(`/cases/${id}/departure`)
  const loadDemo = () => act('/cases/bulk', 'POST', { cases: makeDemoCases(100) })
  const clearAll = () => act('/cases', 'DELETE')

  return (
    <DischargeContext.Provider
      value={{ cases, startDischarge, startTask, finishTask, setReason, logDeparture, loadDemo, clearAll }}
    >
      {children}
    </DischargeContext.Provider>
  )
}

export const useDischarge = () => useContext(DischargeContext)