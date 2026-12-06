import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import { useRole } from '../context/RoleContext'
import useNow from '../hooks/useNow'
import { simMs, fmt } from '../utils/time'
import { DEPARTMENTS, ESCALATE_MIN, WARN_MIN } from '../data/config'

export default function NotificationBell() {
  const { t } = useTranslation()
  const { cases } = useDischarge()
  const { role, can } = useRole()
  const now = useNow()
  const [open, setOpen] = useState(false)

  if (!role || role === 'Patient') return null

  const items = []
  cases
    .filter((c) => !c.departedAt)
    .forEach((c) => {
      const min = simMs(c.decisionAt, now) / 60000
      if (min < WARN_MIN) return
      c.tasks
        .filter((x) => x.status !== 'done' && can(x.key))
        .forEach((x) => {
          const dep = DEPARTMENTS.find((d) => d.key === x.key)
          items.push({
            id: `${c.id}-${x.key}`,
            bad: min >= ESCALATE_MIN,
            text: t('{{dept}} pending for {{name}} ({{time}})', {
              dept: t(dep.name),
              name: c.patient.name,
              time: fmt(min * 60000),
            }),
          })
        })
    })
  items.sort((a, b) => Number(b.bad) - Number(a.bad))

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label={t('Notifications')}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-xl hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
      >
        🔔
        {items.length > 0 && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1.5 text-center text-xs font-bold text-white">
            {items.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[85vw] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
          <div className="mb-2 text-sm font-bold text-slate-900">{t('Notifications')}</div>
          {items.length === 0 && <p className="text-sm text-slate-500">{t('No pending alerts.')}</p>}
          <div className="max-h-72 space-y-2 overflow-auto">
            {items.slice(0, 15).map((i) => (
              <div
                key={i.id}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  i.bad ? 'border-red-300 bg-red-50 text-red-800' : 'border-amber-300 bg-amber-50 text-amber-800'
                }`}
              >
                {i.text}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}