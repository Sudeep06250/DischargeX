import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Logo from '../components/Logo'
import { useRole } from '../context/RoleContext'
import { api } from '../api'
import { USERS } from '../data/users'
import { homeFor } from '../data/access'

const CATEGORIES = [
  { role: 'Patient', icon: '🧑‍🤝‍🧑', title: 'Patient / Attendant', desc: 'Check your discharge status', tint: 'rgba(14,165,233,0.18)' },
  { role: 'Doctor', icon: '👨‍⚕️', title: 'Doctor', desc: 'Start discharge and write summary', tint: 'rgba(20,184,166,0.2)' },
  { role: 'Nurse', icon: '👩‍⚕️', title: 'Nurse', desc: 'Nursing checks and beds', tint: 'rgba(236,72,153,0.16)' },
  { role: 'Billing', icon: '💳', title: 'Billing', desc: 'Billing clearance', tint: 'rgba(245,158,11,0.18)' },
  { role: 'Pharmacy', icon: '💊', title: 'Pharmacy', desc: 'Medicine clearance', tint: 'rgba(168,85,247,0.18)' },
  { role: 'Transport', icon: '🚑', title: 'Transport', desc: 'Ambulance and vehicle', tint: 'rgba(239,68,68,0.18)' },
  { role: 'Admin', icon: '🛡️', title: 'Admin', desc: 'Analytics and full control', tint: 'rgba(59,130,246,0.18)' },
]

const FEATURES = ['📍 Live ambulance location', '🛏️ Bed ready before arrival', '🔔 Doctors alerted instantly']

const field =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30'

const CSS = `
@keyframes lg-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes lg-siren { 0%, 100% { box-shadow: 0 0 0 0 rgba(255,255,255,0.45); } 50% { box-shadow: 0 0 0 16px rgba(255,255,255,0); } }
@keyframes lg-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes lg-rp { to { transform: scale(1); opacity: 0; } }
.lg-ripple { position: absolute; border-radius: 9999px; background: rgba(45,212,191,0.4); transform: scale(0); animation: lg-rp 0.55s ease-out forwards; pointer-events: none; }
`

function ripple(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const size = Math.max(r.width, r.height) * 2
  const s = document.createElement('span')
  s.className = 'lg-ripple'
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`
  el.appendChild(s)
  setTimeout(() => s.remove(), 600)
}

export default function Login() {
  const { t, i18n } = useTranslation()
  const { user, login } = useRole()
  const [role, setRole] = useState(null)
  const [f, setF] = useState({ id: '', pass: '', name: '', bed: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [eta, setEta] = useState(7)

  useEffect(() => {
    const id = setInterval(() => setEta((e) => (e <= 1 ? 7 : e - 1)), 1800)
    return () => clearInterval(id)
  }, [])

  if (user) return <Navigate to={homeFor(user)} replace />

  // Sirf demo hint ke liye. Deploy se pehle data/users.js delete kar dena.
  const demo = USERS.find((u) => u.role === role)
  const current = CATEGORIES.find((c) => c.role === role)

  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.value })
    setError('')
  }
  const pick = (r) => {
    setRole(r)
    setF({ id: '', pass: '', name: '', bed: '' })
    setError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data =
        role === 'Patient'
          ? await api('/auth/patient', { method: 'POST', body: { name: f.name, bed: f.bed } })
          : await api('/auth/login', { method: 'POST', body: { role, login: f.id, password: f.pass } })
      login(data)
    } catch (err) {
      if (err.network) setError('Cannot reach the server. Is the backend running?')
      else if (err.status === 429) setError('Too many attempts. Try again later.')
      else if (role === 'Patient') setError('No discharge found for this name and bed number.')
      else setError(role === 'Admin' ? 'Incorrect email or password.' : 'Incorrect staff ID or password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative isolate min-h-screen">
      <style>{CSS}</style>
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.2),transparent_70%)]" />

      <div className="mx-auto max-w-5xl px-4 py-5">
        {/* top bar */}
        <div className="flex items-center justify-between">
          <Logo />
          <select
            value={i18n.language === 'hi' ? 'hi' : 'en'}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold transition hover:border-teal-600"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        {/* hero */}
        <div className="mt-8 text-center" style={{ animation: 'lg-in 0.5s ease both' }}>
          <span className="inline-block rounded-full bg-teal-500/15 px-4 py-1 text-xs font-bold tracking-wide text-teal-700">
            {t('Smart discharge and emergency care')}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 md:text-5xl">
            {t('Welcome to DischargeX')}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-slate-600">
            {role ? t('{{role}} login', { role: t(role) }) : t('First choose your category, then log in')}
          </p>
        </div>

        {/* emergency banner + role cards */}
        {!role && (
          <>
            <section
              className="relative mt-8 overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-red-600 to-rose-700 p-6 text-white shadow-xl sm:p-8"
              style={{ animation: 'lg-in 0.55s ease 0.1s both' }}
            >
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/10" />

              <div className="relative grid items-center gap-8 md:grid-cols-[1.5fr_1fr]">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-wide">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                    LIVE · {t('EMERGENCY CARE')}
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">
                    {t('Injured? Need an ambulance? Watch it arrive, live.')}
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-red-50 sm:text-base">
                    {t('Anyone can track the nearest ambulance with its live location and arrival time. The hospital prepares the bed and alerts the right doctors before it reaches us.')}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {FEATURES.map((x) => (
                      <span key={x} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                        {t(x)}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      to="/help"
                      onClick={ripple}
                      className="relative overflow-hidden rounded-xl px-5 py-3 text-sm font-extrabold shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
                      style={{ background: '#ffffff', color: '#b91c1c' }}
                    >
                      🚑 {t('Track ambulance')}
                    </Link>
                    <a
                      href="tel:108"
                      className="rounded-xl border-2 border-white/80 px-5 py-3 text-sm font-extrabold transition hover:bg-white/15 active:scale-95"
                    >
                      📞 {t('Call 108')}
                    </a>
                  </div>
                </div>

                <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-white/20" />
                  <span className="absolute h-3/4 w-3/4 animate-ping rounded-full bg-white/20 [animation-delay:0.7s]" />
                  <span
                    className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white/25 text-5xl backdrop-blur"
                    style={{ animation: 'lg-siren 1.6s infinite' }}
                  >
                    🚑
                  </span>
                  <span
                    className="absolute -right-2 top-3 rounded-lg bg-black/35 px-2.5 py-1 text-xs font-bold backdrop-blur"
                    style={{ animation: 'lg-float 3s ease-in-out infinite' }}
                  >
                    ETA {eta} min
                  </span>
                  <span
                    className="absolute -left-3 bottom-4 rounded-lg bg-black/35 px-2.5 py-1 text-xs font-bold backdrop-blur"
                    style={{ animation: 'lg-float 3.4s ease-in-out 0.5s infinite' }}
                  >
                    ✓ {t('Bed ready')}
                  </span>
                </div>
              </div>
            </section>

            <div className="mb-3 mt-10 flex items-end justify-between">
              <h2 className="text-xl font-bold text-slate-900">{t('Staff and patient login')}</h2>
              <span className="text-sm text-slate-500">{t('Choose your role')}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CATEGORIES.map((c, i) => (
                <button
                  key={c.role}
                  onClick={(e) => {
                    ripple(e)
                    pick(c.role)
                  }}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-teal-600 hover:shadow-lg active:scale-[0.97]"
                  style={{ animation: `lg-in 0.5s ease ${0.15 + i * 0.06}s both` }}
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl transition duration-200 group-hover:-rotate-6 group-hover:scale-110"
                    style={{ background: c.tint }}
                  >
                    {c.icon}
                  </div>
                  <div className="mt-3 font-bold text-slate-900">{t(c.title)}</div>
                  <div className="text-sm text-slate-600">{t(c.desc)}</div>
                  <span className="absolute right-4 top-4 text-lg text-teal-600 opacity-0 transition duration-200 group-hover:translate-x-1 group-hover:opacity-100">
                    →
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* login form */}
        {role && (
          <>
            <form
              onSubmit={submit}
              className="mx-auto mt-8 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg"
              style={{ animation: 'lg-in 0.4s ease both' }}
            >
              <button
                type="button"
                onClick={() => pick(null)}
                className="mb-4 text-sm font-semibold text-teal-700 transition hover:-translate-x-0.5 hover:underline"
              >
                ← {t('Change category')}
              </button>

              <div className="mb-4 flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
                  style={{ background: current?.tint }}
                >
                  {current?.icon}
                </div>
                <div>
                  <div className="font-bold text-slate-900">{t(current?.title || role)}</div>
                  <div className="text-xs text-slate-500">{t(current?.desc || '')}</div>
                </div>
              </div>

              {role === 'Patient' ? (
                <div className="space-y-3">
                  <input value={f.name} onChange={set('name')} placeholder={t('Patient name')} className={field} />
                  <input value={f.bed} onChange={set('bed')} placeholder={t('Bed number (B-12)')} className={field} />
                  <p className="text-xs text-slate-500">
                    {t('Enter the name and bed number of the patient whose discharge has started.')}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    value={f.id}
                    onChange={set('id')}
                    placeholder={role === 'Admin' ? t('Admin email') : t('Staff ID')}
                    className={field}
                  />
                  <input type="password" value={f.pass} onChange={set('pass')} placeholder={t('Password')} className={field} />
                  {demo && (
                    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span>
                        {t('Demo:')} <b>{demo.login}</b> / <b>{demo.password}</b>
                      </span>
                      <button
                        type="button"
                        onClick={() => setF({ ...f, id: demo.login, pass: demo.password })}
                        className="font-semibold text-teal-700 hover:underline"
                      >
                        {t('Fill')}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {error && <p className="mt-3 text-sm font-semibold text-red-600">{t(error)}</p>}

              <button
                type="submit"
                disabled={busy}
                onClick={ripple}
                className="relative mt-5 w-full overflow-hidden rounded-lg bg-teal-700 py-2.5 font-semibold text-white transition hover:bg-teal-800 active:scale-[0.98] disabled:opacity-60"
              >
                {t('Login as {{role}}', { role: t(role) })}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link to="/help" className="text-sm font-semibold text-red-600 hover:underline">
                🚑 {t('Emergency? Track the ambulance')}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}