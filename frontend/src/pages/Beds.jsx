import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import useNow from '../hooks/useNow'
import { simMs } from '../utils/time'

const KEY = 'dischargex-beds'
const initBeds = () =>
  Array.from({ length: 16 }, (_, i) => ({
    id: `B-${String(i + 1).padStart(2, '0')}`,
    status: i === 3 ? 'cleaning' : i === 9 || i === 14 ? 'available' : 'occupied',
  }))

const STYLE = {
  occupied: 'bg-slate-100 border-slate-300 text-slate-700',
  pending: 'bg-amber-100 border-amber-400 text-amber-900',
  cleaning: 'bg-sky-100 border-sky-400 text-sky-900',
  available: 'bg-emerald-100 border-emerald-400 text-emerald-900',
}
const LABEL = { occupied: 'Occupied', pending: 'Discharge pending', cleaning: 'Cleaning', available: 'Available' }
const NEXT = { occupied: 'cleaning', cleaning: 'available', available: 'occupied' }

export default function Beds() {
  const { t } = useTranslation()
  const { cases } = useDischarge()
  const now = useNow()
  const [beds, setBeds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || initBeds()
    } catch {
      return initBeds()
    }
  })
  const [queue, setQueue] = useState([
    { name: 'Kavita Nayak', from: 'Emergency' },
    { name: 'Mohan Sahoo', from: 'OPD admit' },
  ])
  const [qf, setQf] = useState({ name: '', from: '' })
  const [suggest, setSuggest] = useState(null)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(beds))
  }, [beds])

  const active = cases.filter((c) => !c.departedAt)
  const completed = cases.filter((c) => c.departedAt)
  const pendingBeds = new Set(active.map((c) => c.patient.bed))
  const statusOf = (b) => (pendingBeds.has(b.id) ? 'pending' : b.status)

  const setStatus = (id, status) => setBeds(beds.map((b) => (b.id === id ? { ...b, status } : b)))

  const click = (b) => {
    const st = statusOf(b)
    if (st === 'pending') return
    const next = NEXT[st]
    setStatus(b.id, next)
    setSuggest(next === 'available' && queue.length ? b.id : null)
  }

  const assign = () => {
    setStatus(suggest, 'occupied')
    setQueue(queue.slice(1))
    setSuggest(null)
  }

  const addQueue = (e) => {
    e.preventDefault()
    if (!qf.name) return
    setQueue([...queue, qf])
    setQf({ name: '', from: '' })
  }

  const liveHrs = active.reduce((s, c) => s + simMs(c.decisionAt, now), 0) / 3600000
  const doneHrs = completed.reduce((s, c) => s + simMs(c.decisionAt, c.departedAt), 0) / 3600000
  const cleaning = beds.filter((b) => b.status === 'cleaning' && !pendingBeds.has(b.id))
  const count = (st) => beds.filter((b) => statusOf(b) === st).length
  const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600'

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{t('Bed Management')}</h1>
      <p className="mt-1 text-slate-600">
        {t('Live bed board. Beds with a pending discharge turn amber automatically from Workflow.')}
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        {Object.keys(LABEL).map((k) => (
          <div key={k} className={`rounded-xl border p-4 ${STYLE[k]}`}>
            <div className="text-3xl font-extrabold">{count(k)}</div>
            <div className="text-sm font-semibold">{t(LABEL[k])}</div>
          </div>
        ))}
      </div>

      {suggest && queue.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3">
          <span className="text-sm font-semibold text-emerald-800">
            {t('Bed {{id}} is free. Suggestion: assign {{name}} ({{from}}).', {
              id: suggest,
              name: queue[0].name,
              from: t(queue[0].from),
            })}
          </span>
          <button onClick={assign} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
            {t('Assign bed')}
          </button>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">{t('Bed board')}</h2>
        <p className="text-xs text-slate-500">
          {t('Click a bed to change: Occupied, Cleaning, Available, then Occupied again.')}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {beds.map((b) => {
            const st = statusOf(b)
            return (
              <button
                key={b.id}
                onClick={() => click(b)}
                className={`rounded-lg border-2 px-2 py-4 text-center ${STYLE[st]} ${
                  st === 'pending' ? 'cursor-default' : 'hover:brightness-95'
                }`}
              >
                <div className="text-lg font-extrabold">{b.id}</div>
                <div className="text-xs font-semibold">{t(LABEL[st])}</div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <h2 className="font-bold text-red-800">{t('Blocked bed hours')}</h2>
          <div className="mt-2 text-4xl font-extrabold text-red-700">{t('{{n}} hrs', { n: liveHrs.toFixed(1) })}</div>
          <p className="text-xs text-red-700">{t('Discharge-ready patients are holding beds for this long right now.')}</p>
          <div className="mt-3 border-t border-red-200 pt-2 text-sm text-red-800">
            {t('All discharges so far: {{n}} hrs', { n: doneHrs.toFixed(0) })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">{t('Waiting patient queue')}</h2>
          <div className="mt-2 space-y-1.5">
            {queue.length === 0 && <p className="text-sm text-slate-500">{t('Queue is empty.')}</p>}
            {queue.map((q, i) => (
              <div key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                {i + 1}. <b>{q.name}</b> <span className="text-slate-500">({t(q.from)})</span>
              </div>
            ))}
          </div>
          <form onSubmit={addQueue} className="mt-3 flex gap-2">
            <input placeholder={t('Name')} value={qf.name} onChange={(e) => setQf({ ...qf, name: e.target.value })} className={input} />
            <input placeholder={t('From')} value={qf.from} onChange={(e) => setQf({ ...qf, from: e.target.value })} className={input} />
            <button className="rounded-lg bg-teal-700 px-3 text-sm font-semibold text-white">{t('Add')}</button>
          </form>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">{t('Housekeeping tasks')}</h2>
          <div className="mt-2 space-y-2">
            {cleaning.length === 0 && <p className="text-sm text-slate-500">{t('No bed is waiting for cleaning.')}</p>}
            {cleaning.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-lg bg-sky-50 px-3 py-2 text-sm">
                <span>{t('Clean bed {{id}}', { id: b.id })}</span>
                <button
                  onClick={() => {
                    setStatus(b.id, 'available')
                    if (queue.length) setSuggest(b.id)
                  }}
                  className="rounded bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  {t('Cleaning done')}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}