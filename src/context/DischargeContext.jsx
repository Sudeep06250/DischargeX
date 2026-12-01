import { createContext, useContext, useEffect, useState } from 'react'
import { DEPARTMENTS } from '../data/config'
import { makeDemoCases } from '../utils/seed'

const DischargeContext = createContext(null)
const STORAGE_KEY = 'dischargex-cases'

export function DischargeProvider({ children }) {
  const [cases, setCases] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cases))
  }, [cases])

  const startDischarge = (patient) => {
    const newCase = {
      id: Date.now(),
      patient,
      decisionAt: Date.now(),
      departedAt: null,
      tasks: DEPARTMENTS.map((d) => ({
        key: d.key,
        status: 'waiting',
        startedAt: null,
        doneAt: null,
        reason: '',
      })),
    }
    setCases((prev) => [newCase, ...prev])
  }

  const updateTask = (caseId, key, changes) =>
    setCases((prev) =>
      prev.map((c) =>
        c.id !== caseId
          ? c
          : { ...c, tasks: c.tasks.map((t) => (t.key === key ? { ...t, ...changes } : t)) }
      )
    )

  const startTask = (caseId, key) =>
    updateTask(caseId, key, { status: 'inprogress', startedAt: Date.now() })
  const finishTask = (caseId, key) => updateTask(caseId, key, { status: 'done', doneAt: Date.now() })
  const setReason = (caseId, key, reason) => updateTask(caseId, key, { reason })

  const logDeparture = (caseId) =>
    setCases((prev) => prev.map((c) => (c.id === caseId ? { ...c, departedAt: Date.now() } : c)))

  const loadDemo = () => setCases((prev) => [...prev, ...makeDemoCases(100)])
  const clearAll = () => setCases([])

  return (
    <DischargeContext.Provider
      value={{ cases, startDischarge, startTask, finishTask, setReason, logDeparture, loadDemo, clearAll }}
    >
      {children}
    </DischargeContext.Provider>
  )
}

export const useDischarge = () => useContext(DischargeContext)