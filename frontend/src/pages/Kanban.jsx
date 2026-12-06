import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import useNow from '../hooks/useNow'
import { simMs, fmt } from '../utils/time'
import { ESCALATE_MIN } from '../data/config'

const COLS = [
  { id: 'new', title: 'Just started', border: 'border-slate-300' },
  { id: 'progress', title: 'Clearance in progress', border: 'border-sky-400' },
  { id: 'ready', title: 'Ready to leave', border: 'border-emerald-400' },
  { id: 'gone', title: 'Departed', border: 'border-slate-300' },
]

function colOf(c) {
  if (c.departedAt) return 'gone'
  const done = c.tasks.filter((x) => x.status === 'done').length
  return done === 0 ? 'new' : done === c.tasks.length ? 'ready' : 'progress'
}

export default function Kanban() {
  const { t } = useTranslation()
  const { cases } = useDischarge()
  const now = useNow()

  const byCol = (id) => {
    const list = cases.filter((c) => colOf(c) === id)
    return id === 'gone'
      ? list.sort((a, b) => b.departedAt - a.departedAt).slice(0, 8)
      : list.sort((a, b) => a.decisionAt - b.decisionAt)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{t('Kanban Board')}</h1>
      <p className="mt-1 text-slate-600">{t('See every discharge by stage at a glance.')}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {COLS.map((col) => {
          const list = byCol(col.id)
          return (
            <div key={col.id} className={`rounded-xl border-t-4 bg-slate-100 p-3 ${col.border}`}>
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-bold text-slate-900">{t(col.title)}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-700">{list.length}</span>
              </div>

              <div className="space-y-3">
                {list.length === 0 && <p className="px-1 text-sm text-slate-500">{t('No patients here.')}</p>}
                {list.map((c) => {
                  const done = c.tasks.filter((x) => x.status === 'done').length
                  const min = simMs(c.decisionAt, c.departedAt || now) / 60000
                  const late = !c.departedAt && min >= ESCALATE_MIN
                  return (
                    <div key={c.id} className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="font-bold text-slate-900">{c.patient.name}</div>
                      <div className="text-xs text-slate-500">{t('Bed {{bed}}', { bed: c.patient.bed })}</div>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className={late ? 'font-bold text-red-700' : 'text-slate-700'}>{fmt(min * 60000)}</span>
                        <span className="text-xs text-slate-500">
                          {done}/{c.tasks.length}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-teal-600" style={{ width: `${(done / c.tasks.length) * 100}%` }} />
                      </div>
                      {late && <p className="mt-1 text-xs font-semibold text-red-700">{t('Escalated to supervisor')}</p>}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}