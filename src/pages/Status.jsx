import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import useNow from '../hooks/useNow'
import { simMs, fmt } from '../utils/time'
import { DEPARTMENTS } from '../data/config'

const badge = {
  waiting: ['Pending', 'bg-slate-100 text-slate-600'],
  inprogress: ['In progress', 'bg-sky-100 text-sky-800'],
  done: ['Done', 'bg-emerald-600 text-white'],
}

export default function Status() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { cases } = useDischarge()
  const now = useNow()
  const c = cases.find((x) => String(x.id) === id)

  if (!c) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-slate-600">{t('This case was not found. Demo data is saved in this browser only.')}</p>
        <Link to="/" className="mt-4 inline-block font-semibold text-teal-700 underline">
          {t('Home')}
        </Link>
      </div>
    )
  }

  const left = c.tasks.filter((x) => x.status !== 'done').length
  const ready = c.departedAt || left === 0

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="text-sm text-slate-500">{t('Discharge status')}</div>
        <h1 className="text-2xl font-extrabold text-slate-900">{c.patient.name}</h1>
        <div className="text-sm text-slate-600">{t('Bed {{bed}}', { bed: c.patient.bed })}</div>

        <div
          className={`mt-4 rounded-lg px-4 py-3 font-bold ${
            ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
          }`}
        >
          {c.departedAt
            ? t('Discharged. Wishing you good health.')
            : left === 0
            ? t('All clearances done. You can go home.')
            : t('{{n}} steps remaining', { n: left })}
        </div>
        <div className="mt-1 text-xs text-slate-500">
          {t('Time so far: {{t}}', { t: fmt(simMs(c.decisionAt, c.departedAt || now)) })}
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {c.tasks.map((x) => {
            const d = DEPARTMENTS.find((k) => k.key === x.key)
            const [label, cls] = badge[x.status]
            return (
              <div key={x.key} className="flex items-center justify-between py-3">
                <span className="font-semibold text-slate-800">
                  {d.icon} {t(d.name)}
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${cls}`}>{t(label)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}