import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { useRole } from '../context/RoleContext'
import { useDischarge } from '../context/DischargeContext'
import { USERS } from '../data/users'
import { homeFor } from '../data/access'

const CATEGORIES = [
  { role: 'Patient', icon: '🧑‍🤝‍🧑', title: 'Patient / Attendant', desc: 'Apne discharge ka status dekho' },
  { role: 'Doctor', icon: '👨‍⚕️', title: 'Doctor', desc: 'Discharge start aur summary' },
  { role: 'Nurse', icon: '👩‍⚕️', title: 'Nurse', desc: 'Nursing checks aur beds' },
  { role: 'Billing', icon: '💳', title: 'Billing', desc: 'Billing clearance' },
  { role: 'Pharmacy', icon: '💊', title: 'Pharmacy', desc: 'Medicine clearance' },
  { role: 'Transport', icon: '🚑', title: 'Transport', desc: 'Ambulance aur vehicle' },
  { role: 'Admin', icon: '🛡️', title: 'Admin', desc: 'Analytics aur poora control' },
]

const field =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600'

export default function Login() {
  const { user, login } = useRole()
  const { cases } = useDischarge()
  const [role, setRole] = useState(null)
  const [f, setF] = useState({ id: '', pass: '', name: '', bed: '' })
  const [error, setError] = useState('')

  if (user) return <Navigate to={homeFor(user)} replace />

  const demo = USERS.find((u) => u.role === role)
  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.value })
    setError('')
  }
  const pick = (r) => {
    setRole(r)
    setF({ id: '', pass: '', name: '', bed: '' })
    setError('')
  }

  const submit = (e) => {
    e.preventDefault()

    if (role === 'Patient') {
      const match = cases
        .filter(
          (c) =>
            c.patient.bed.trim().toLowerCase() === f.bed.trim().toLowerCase() &&
            c.patient.name.trim().toLowerCase() === f.name.trim().toLowerCase()
        )
        .sort((a, b) => b.decisionAt - a.decisionAt)[0]
      if (!match) {
        setError('Is naam aur bed number ka koi discharge nahi mila.')
        return
      }
      login({ role: 'Patient', name: match.patient.name, caseId: match.id })
      return
    }

    const u = USERS.find(
      (x) =>
        x.role === role &&
        x.login.toLowerCase() === f.id.trim().toLowerCase() &&
        x.password === f.pass
    )
    if (!u) {
      setError(role === 'Admin' ? 'Email ya password galat hai.' : 'Staff ID ya password galat hai.')
      return
    }
    login({ role: u.role, name: u.name })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <Logo size={48} />
        <h1 className="mt-5 text-2xl font-extrabold text-slate-900 md:text-3xl">Welcome to DischargeX</h1>
        <p className="mt-1 text-slate-600">
          {role ? `${role} login` : 'Pehle apni category chuno, phir login karo'}
        </p>
      </div>

      {!role && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => (
            <button
              key={c.role}
              onClick={() => pick(c.role)}
              className="rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-teal-600 hover:shadow-md"
            >
              <div className="text-3xl">{c.icon}</div>
              <div className="mt-2 font-bold text-slate-900">{c.title}</div>
              <div className="text-sm text-slate-600">{c.desc}</div>
            </button>
          ))}
        </div>
      )}

      {role && (
        <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
          <button
            type="button"
            onClick={() => pick(null)}
            className="mb-4 text-sm font-semibold text-teal-700 hover:underline"
          >
            Category badlo
          </button>

          {role === 'Patient' ? (
            <div className="space-y-3">
              <input value={f.name} onChange={set('name')} placeholder="Patient ka naam" className={field} />
              <input value={f.bed} onChange={set('bed')} placeholder="Bed number (B-12)" className={field} />
              <p className="text-xs text-slate-500">
                Jis patient ka discharge start hua hai, uska naam aur bed number wahi daalo.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                value={f.id}
                onChange={set('id')}
                placeholder={role === 'Admin' ? 'Admin email' : 'Staff ID'}
                className={field}
              />
              <input type="password" value={f.pass} onChange={set('pass')} placeholder="Password" className={field} />
              {demo && (
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span>
                    Demo: <b>{demo.login}</b> / <b>{demo.password}</b>
                  </span>
                  <button
                    type="button"
                    onClick={() => setF({ ...f, id: demo.login, pass: demo.password })}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    Fill
                  </button>
                </div>
              )}
            </div>
          )}

          {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}

          <button
            type="submit"
            className="mt-5 w-full rounded-lg bg-teal-700 py-2.5 font-semibold text-white hover:bg-teal-800"
          >
            Login as {role}
          </button>
        </form>
      )}
    </div>
  )
}