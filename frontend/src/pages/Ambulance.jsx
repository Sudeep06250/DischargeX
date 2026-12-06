import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Logo from '../components/Logo'
import { useRole } from '../context/RoleContext'
import {
  CASE_TYPES,
  SEVERITY,
  DOCTORS,
  NURSES,
  OTS,
  BED_STEPS,
  PUBLIC_STEPS,
  pickTeam,
} from '../data/emergency'

const ROUTES = {
  hosp: { d: 'M60 250L60 170L200 170L200 100L380 100L380 70L520 70', km: 6.4 },
  pub: { d: 'M520 70L520 160L340 160L340 230L180 230', km: 5.0 },
}
const SPEED_KMH = 40
const KM_PER_SEC = 0.278 // demo ko tez chalane ke liye (real time se ~25x)

function ripple(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const size = Math.max(r.width, r.height) * 2
  const s = document.createElement('span')
  s.className = 'ripple'
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`
  el.appendChild(s)
  setTimeout(() => s.remove(), 600)
}

function useTrip(km) {
  const [p, setP] = useState(0)
  const [run, setRun] = useState(true)

  useEffect(() => {
    if (!run) return
    const id = setInterval(() => {
      setP((v) => {
        const n = v + (KM_PER_SEC * 0.05) / km
        return n >= 1 ? 1 : n
      })
    }, 50)
    return () => clearInterval(id)
  }, [run, km])

  useEffect(() => {
    if (p >= 1) setRun(false)
  }, [p])

  const restart = () => {
    setP(0)
    setRun(true)
  }
  return { p, restart }
}

function stats(p, km) {
  const remain = Math.max(0, km * (1 - p))
  const eta = Math.ceil((remain / SPEED_KMH) * 60 - 1e-9)
  const speed = p >= 1 ? 0 : 36 + Math.round(Math.sin(p * 60) * 6)
  return { remain, eta: Math.max(0, eta), speed }
}

function RouteMap({ route, p, kind }) {
  const pathRef = useRef(null)
  const [len, setLen] = useState(1)
  const [start, setStart] = useState({ x: 0, y: 0 })
  const [end, setEnd] = useState({ x: 0, y: 0 })
  const [pt, setPt] = useState({ x: 0, y: 0 })

  useLayoutEffect(() => {
    const el = pathRef.current
    const L = el.getTotalLength()
    setLen(L)
    setStart(el.getPointAtLength(0))
    setEnd(el.getPointAtLength(L))
  }, [route.d])

  useLayoutEffect(() => {
    setPt(pathRef.current.getPointAtLength(p * len))
  }, [p, len])

  const Hospital = ({ at, label }) => (
    <g>
      <rect x={at.x - 16} y={at.y - 16} width="32" height="32" rx="8" fill="#0f766e" stroke="#5eead4" strokeWidth="2" />
      <path d={`M${at.x - 2} ${at.y - 9}h4v7h7v4h-7v7h-4v-7h-7v-4h7z`} fill="#fff" />
      {label && (
        <text x={at.x} y={at.y + 32} textAnchor="middle" fontSize="11" fill="#94a3b8">
          Hospital
        </text>
      )}
    </g>
  )

  return (
    <svg viewBox="0 0 600 300" className="block h-auto w-full" role="img" aria-label="Live ambulance map">
      <rect width="600" height="300" fill="#0f172a" />
      <g stroke="#1e293b" strokeWidth="10" strokeLinecap="round" fill="none">
        <path d="M20 250H300M60 20V280M200 20V280M380 20V280M20 170H580M20 100H580M20 70H580M20 230H300M340 20V280M520 20V280M20 160H580" />
      </g>
      <g fill="#162033">
        <rect x="80" y="110" width="100" height="50" rx="6" />
        <rect x="220" y="115" width="140" height="40" rx="6" />
        <rect x="400" y="180" width="100" height="40" rx="6" />
        <rect x="80" y="180" width="100" height="40" rx="6" />
        <rect x="220" y="180" width="100" height="40" rx="6" />
      </g>

      <path ref={pathRef} d={route.d} stroke="#334155" strokeWidth="4" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
      <path
        d={route.d}
        stroke="#2dd4bf"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        strokeDasharray={len}
        strokeDashoffset={len - p * len}
      />

      {kind === 'hospital' ? (
        <Hospital at={end} label />
      ) : (
        <>
          <Hospital at={start} />
          <circle cx={end.x} cy={end.y} r="9" fill="#ef4444">
            <animate attributeName="r" values="9;26" dur="1.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.6;0" dur="1.6s" repeatCount="indefinite" />
          </circle>
          <circle cx={end.x} cy={end.y} r="9" fill="#dc2626" stroke="#fecaca" strokeWidth="2" />
          <text x={end.x} y={end.y + 30} textAnchor="middle" fontSize="11" fill="#fca5a5">
            You are here
          </text>
        </>
      )}

      <g transform={`translate(${pt.x} ${pt.y})`}>
        <circle r="8" fill="#2dd4bf">
          <animate attributeName="r" values="8;26" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;0" dur="1.6s" repeatCount="indefinite" />
        </circle>
        <circle r="15" fill="#0f766e" stroke="#5eead4" strokeWidth="2" />
        <text y="5" textAnchor="middle" fontSize="16">🚑</text>
      </g>
    </svg>
  )
}

function Stat({ value, label }) {
  return (
    <div>
      <div className="text-3xl font-extrabold leading-none text-teal-700">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{label}</div>
    </div>
  )
}

function Card({ title, children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
      {title && <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3>}
      {children}
    </div>
  )
}

/* ---------------- Hospital view ---------------- */

function HospitalView({ canControl }) {
  const { t } = useTranslation()
  const route = ROUTES.hosp
  const { p, restart } = useTrip(route.km)
  const { remain, eta, speed } = stats(p, route.km)
  const reached = BED_STEPS.filter((s) => eta <= s.at || p >= 1)
  const last = reached[reached.length - 1]

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="overflow-hidden !p-0">
        <RouteMap route={route} p={p} kind="hospital" />
      </Card>

      <div className="space-y-4">
        <Card title={t('Ambulance AMB-07 to hospital')}>
          <div className="flex gap-8">
            <Stat value={remain.toFixed(1)} label={t('km away')} />
            <Stat value={eta} label={t('min ETA')} />
            <Stat value={speed} label="km/h" />
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-teal-500 transition-all duration-100" style={{ width: `${p * 100}%` }} />
          </div>
          <div className="mt-3 text-sm leading-relaxed text-slate-600">
            <b className="text-slate-800">{t('Patient')}:</b> Male, 34{' '}
            <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">Critical</span>
            <br />
            <b className="text-slate-800">{t('Case')}:</b> Road accident, head injury
            <br />
            <b className="text-slate-800">{t('Assigned bed')}:</b> ER-3, Trauma bay
          </div>
        </Card>

        <Card title={t('Bed preparation (auto)')}>
          {BED_STEPS.map((s) => {
            const done = eta <= s.at || p >= 1
            return (
              <div key={s.at} className="flex items-center gap-3 border-b border-slate-100 py-2 last:border-0">
                <span
                  className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border text-xs transition-all duration-300 ${
                    done ? 'scale-110 border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span className={`text-sm ${done ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{t(s.text)}</span>
                <span className="ml-auto text-xs text-slate-400">{s.tag}</span>
              </div>
            )
          })}
          <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-800">
            {last ? `${t(last.text)}.` : t('Ambulance dispatched. Live tracking started.')}
          </div>
          <button
            onClick={(e) => {
              ripple(e)
              restart()
            }}
            disabled={!canControl}
            className="relative mt-3 w-full overflow-hidden rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            {canControl ? t('Replay demo') : t('Only Transport or Admin can restart')}
          </button>
        </Card>
      </div>
    </div>
  )
}

/* ---------------- Emergency team assignment ---------------- */

function Row({ name, sub, free, state, tag }) {
  const styles = {
    idle: free ? 'border-transparent' : 'border-transparent opacity-50',
    sel: 'border-teal-300 bg-teal-50',
    warn: 'border-amber-300 bg-amber-50',
    ack: 'border-emerald-300 bg-emerald-50',
  }
  const tagStyles = {
    idle: free ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500',
    sel: 'bg-teal-700 text-white',
    warn: 'bg-amber-600 text-white',
    ack: 'bg-emerald-600 text-white',
  }
  return (
    <div className={`mb-1 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-all duration-300 ${styles[state]}`}>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-slate-800">{name}</div>
        <div className="truncate text-xs text-slate-500">{sub}</div>
      </div>
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${tagStyles[state]}`}>{tag}</span>
    </div>
  )
}

function Assignment({ canControl }) {
  const { t } = useTranslation()
  const [type, setType] = useState('Trauma')
  const [sev, setSev] = useState('Critical')
  const [team, setTeam] = useState(null)
  const [acked, setAcked] = useState([])
  const [log, setLog] = useState([])
  const [ringing, setRinging] = useState(false)
  const [msg, setMsg] = useState('')
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const reset = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setTeam(null)
    setAcked([])
    setLog([])
    setRinging(false)
    setMsg('')
  }

  const confirm = () => {
    reset()
    const tm = pickTeam(type, sev)
    setTeam(tm)

    const staff = [
      ...tm.doctors.map((d) => ({ key: d.name, label: d.name + (d.backup ? ' (backup)' : '') })),
      ...(tm.anaesthetist ? [{ key: tm.anaesthetist.name, label: `${tm.anaesthetist.name} (anaesthesia)` }] : []),
      ...tm.nurses.map((x) => ({ key: x.name, label: x.name })),
      ...(tm.ot ? [{ key: tm.ot.name, label: `${tm.ot.name} prep team` }] : []),
    ]
    const n = tm.need
    setLog([
      `T+0s Paramedic confirmed: ${type}, ${sev}`,
      `T+1s Rule check: ${n.doctors} doctor${n.doctors > 1 ? 's' : ''}${n.anaesthetist ? ' + anaesthetist' : ''}, ${n.nurses} nurse${n.nurses > 1 ? 's' : ''}, ${n.ot ? '1 OT' : 'no OT needed'}`,
      `T+2s Team picked from free staff: ${staff.length} alerts sent`,
    ])
    setMsg(
      `AMB-07 arriving in 7 min. ${type} case, ${sev.toLowerCase()}. Report to ER${tm.ot ? `; ${tm.ot.name} is reserved` : ''}.`
    )
    setRinging(true)

    staff.forEach((s, k) => {
      const delay = 1200 + k * 700 + Math.round(Math.random() * 500)
      timers.current.push(
        setTimeout(() => {
          setAcked((a) => [...a, s.key])
          setLog((l) => [
            ...l,
            `T+${2 + Math.round(delay / 1000)}s ${s.label} acknowledged`,
            ...(k === staff.length - 1 ? ['Done. Team confirmed. Beds and OT are being prepared.'] : []),
          ])
          if (k === staff.length - 1) setRinging(false)
        }, delay)
      )
    })
  }

  const stateOf = (key, backup) => {
    if (!team) return 'idle'
    const assigned =
      team.doctors.some((d) => d.name === key) ||
      team.anaesthetist?.name === key ||
      team.nurses.some((x) => x.name === key) ||
      team.ot?.name === key
    if (!assigned) return 'idle'
    if (acked.includes(key)) return 'ack'
    return backup ? 'warn' : 'sel'
  }

  const tagOf = (state, free) =>
    state === 'ack' ? 'Acknowledged' : state === 'warn' ? 'Backup' : state === 'sel' ? 'Assigned' : free ? 'Free' : 'Busy'

  const chip = (active, extra = '') =>
    `relative overflow-hidden rounded-lg border px-3 py-1.5 text-sm font-semibold transition active:scale-95 ${
      active ? extra || 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-slate-600 hover:border-teal-600 hover:text-teal-800'
    }`
  const sevStyle = { Stable: '', Serious: 'border-amber-600 bg-amber-600 text-white', Critical: 'border-red-700 bg-red-700 text-white' }

  return (
    <div className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900">{t('Emergency team assignment')}</h2>
        <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">ETA 7 min</span>
      </div>

      <Card>
        <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{t('Paramedic confirms: case type')}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.keys(CASE_TYPES).map((k) => (
            <button
              key={k}
              onClick={(e) => {
                ripple(e)
                setType(k)
                reset()
              }}
              className={chip(type === k)}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500">{t('Paramedic confirms: severity')}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.keys(SEVERITY).map((k) => (
            <button
              key={k}
              onClick={(e) => {
                ripple(e)
                setSev(k)
                reset()
              }}
              className={chip(sev === k, sevStyle[k])}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          onClick={(e) => {
            ripple(e)
            confirm()
          }}
          disabled={!canControl}
          className="relative mt-4 w-full overflow-hidden rounded-lg bg-teal-700 py-2.5 font-semibold text-white transition hover:bg-teal-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        >
          {canControl ? t('Confirm and auto-assign team') : t('Only Transport or Admin can confirm')}
        </button>
      </Card>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card title={t('Doctors')}>
          {DOCTORS.map((d) => {
            const s = stateOf(d.name, team?.doctors.find((x) => x.name === d.name)?.backup)
            return <Row key={d.name} name={d.name} sub={d.free ? d.dept : `${d.dept} · ${d.note}`} free={d.free} state={s} tag={tagOf(s, d.free)} />
          })}
        </Card>
        <Card title={t('Nurses')}>
          {NURSES.map((x) => {
            const s = stateOf(x.name)
            return <Row key={x.name} name={x.name} sub={x.free ? x.ward : `${x.ward} · ${x.note}`} free={x.free} state={s} tag={tagOf(s, x.free)} />
          })}
        </Card>
        <Card title={t('OT rooms')}>
          {OTS.map((o) => {
            const s = stateOf(o.name)
            return (
              <Row
                key={o.name}
                name={o.name}
                sub={o.free ? o.type : `${o.type} · ${o.note}`}
                free={o.free}
                state={s}
                tag={s === 'idle' ? (o.free ? 'Free' : 'Busy') : s === 'ack' ? 'Acknowledged' : 'Reserved'}
              />
            )
          })}
          <p className="mt-2 text-xs font-semibold text-amber-600">
            {team?.otNote || (team && !team.need.ot ? 'Stable case: no OT reserved.' : '')}
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div
          className={`rounded-xl border bg-white p-4 transition-all duration-300 ${
            ringing ? 'border-red-400 shadow-[0_0_0_3px_rgba(239,68,68,0.18)]' : 'border-slate-200'
          }`}
        >
          <div className="mb-1 text-xs text-slate-500">🔔 DischargeX alert · now</div>
          <div className="font-bold text-slate-900">{team ? `Emergency: ${type} (${sev})` : t('No alert yet')}</div>
          <div className="mt-1 text-sm text-slate-600">
            {team ? msg : t('Confirm a case to see the alert doctors and nurses receive.')}
          </div>
        </div>
        <Card title={t('Live log')}>
          <div className="max-h-36 space-y-1 overflow-auto text-xs text-slate-600">
            {log.length === 0 && <div className="text-slate-400">{t('Nothing yet.')}</div>}
            {log.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ---------------- Public view ---------------- */

function PublicView() {
  const { t } = useTranslation()
  const route = ROUTES.pub
  const { p, restart } = useTrip(route.km)
  const { remain, eta } = stats(p, route.km)
  const [loc, setLoc] = useState('')

  const share = () => {
    if (!navigator.geolocation) {
      setLoc('Location is not supported on this device.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setLoc(`Location shared: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`),
      () => setLoc('Location permission was denied.')
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="overflow-hidden !p-0">
        <RouteMap route={route} p={p} kind="user" />
      </Card>

      <div className="space-y-4">
        <Card title={t('Help is on the way')}>
          <div className="flex gap-8">
            <Stat value={remain.toFixed(1)} label={t('km away')} />
            <Stat value={eta} label={t('min ETA')} />
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-teal-500 transition-all duration-100" style={{ width: `${p * 100}%` }} />
          </div>
          <div className="mt-3 text-sm leading-relaxed text-slate-600">
            <b className="text-slate-800">{t('Ambulance')}:</b> AMB-02 · OD-02-AX-1108
            <br />
            <b className="text-slate-800">{t('Driver')}:</b> Sanjay P.
            <br />
            <b className="text-slate-800">{t('Nearest hospital')}:</b> DischargeX Hospital
          </div>
          <div className="mt-3 flex gap-2">
            <a
              href="tel:108"
              onClick={ripple}
              className="relative flex-1 overflow-hidden rounded-lg bg-red-600 py-2 text-center text-sm font-semibold text-white transition hover:bg-red-700 active:scale-[0.97]"
            >
              {t('Call 108')}
            </a>
            <button
              onClick={(e) => {
                ripple(e)
                share()
              }}
              className="relative flex-1 overflow-hidden rounded-lg border border-slate-300 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-800 active:scale-[0.97]"
            >
              {t('Share my live location')}
            </button>
          </div>
          {loc && <p className="mt-2 text-xs text-teal-700">{loc}</p>}
        </Card>

        <Card title={t('What you should do')}>
          {PUBLIC_STEPS.map((s) => {
            const done = s.at === 99 || eta <= s.at || p >= 1
            return (
              <div key={s.text} className="flex items-center gap-3 border-b border-slate-100 py-2 last:border-0">
                <span
                  className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border text-xs transition-all duration-300 ${
                    done ? 'scale-110 border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span className={`text-sm ${done ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{t(s.text)}</span>
              </div>
            )
          })}
          <button
            onClick={(e) => {
              ripple(e)
              restart()
            }}
            className="relative mt-3 w-full overflow-hidden rounded-lg border border-slate-300 py-2 text-sm font-semibold text-slate-600 transition hover:border-teal-600 hover:text-teal-800 active:scale-[0.98]"
          >
            {t('Replay demo')}
          </button>
          <p className="mt-2 text-xs text-slate-400">{t('Demo: the ambulance moves on a simulated route.')}</p>
        </Card>
      </div>
    </div>
  )
}

/* ---------------- Page ---------------- */

export default function Ambulance({ publicOnly = false }) {
  const { t } = useTranslation()
  const { user, can } = useRole()
  const [tab, setTab] = useState(publicOnly ? 'public' : 'hospital')
  const canControl = can('transport')

  const tabClass = (on) =>
    `relative overflow-hidden rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-95 ${
      on ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-slate-600 hover:border-teal-600 hover:text-teal-800'
    }`

  return (
    <div>
      {publicOnly && !user && (
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <Link to="/login">
            <Logo />
          </Link>
          <Link to="/login" className="text-sm font-semibold text-teal-700 hover:underline">
            {t('Staff login')}
          </Link>
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-3xl font-extrabold text-slate-900">
          {publicOnly ? t('Emergency help') : t('Ambulance Tracker')}
        </h1>
        <p className="mt-1 text-slate-600">
          {publicOnly
            ? t('See where the ambulance is and how long it will take to reach you.')
            : t('Live ambulance location, ETA, automatic bed preparation and emergency team assignment.')}
        </p>

        {!publicOnly && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={(e) => {
                ripple(e)
                setTab('hospital')
              }}
              className={tabClass(tab === 'hospital')}
            >
              {t('Hospital view')}
            </button>
            <button
              onClick={(e) => {
                ripple(e)
                setTab('public')
              }}
              className={tabClass(tab === 'public')}
            >
              {t('Public view (injured person)')}
            </button>
          </div>
        )}

        <div className="mt-5">
          {tab === 'hospital' && !publicOnly ? (
            <>
              <HospitalView key="h" canControl={canControl} />
              <Assignment canControl={canControl} />
            </>
          ) : (
            <PublicView key="p" />
          )}
        </div>
      </div>
    </div>
  )
}