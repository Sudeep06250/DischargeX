import { useTranslation } from 'react-i18next'
import { DEPARTMENTS, WARN_MIN, ESCALATE_MIN, REASONS } from '../data/config'
import { useDischarge } from '../context/DischargeContext'
import { useRole } from '../context/RoleContext'
import { simMs, fmt } from '../utils/time'

const boxStyle = {
  done: 'border-emerald-300 bg-emerald-50',
  normal: 'border-slate-200 bg-white',
  warn: 'border-amber-300 bg-amber-50',
  bad: 'border-red-300 bg-red-50',
}
const badgeStyle = {
  waiting: 'bg-slate-100 text-slate-600',
  inprogress: 'bg-sky-100 text-sky-800',
  done: 'bg-emerald-600 text-white',
}
const statusLabel = { waiting: 'Waiting', inprogress: 'In progress', done: 'Done' }

export default function TaskCard({ caseId, decisionAt, task, now, locked }) {
  const { t } = useTranslation()
  const { startTask, finishTask, setReason } = useDischarge()
  const { can } = useRole()
  const dept = DEPARTMENTS.find((d) => d.key === task.key)
  const done = task.status === 'done'
  const allowed = can(task.key)

  const ms = simMs(decisionAt, task.doneAt ?? now)
  const minutes = ms / 60000

  let level = 'done'
  if (!done) level = minutes >= ESCALATE_MIN ? 'bad' : minutes >= WARN_MIN ? 'warn' : 'normal'

  return (
    <div className={`rounded-xl border p-4 ${boxStyle[level]}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-2xl">{dept.icon}</div>
          <div className="mt-1 font-bold text-slate-900">{t(dept.name)}</div>
          <div className="text-xs text-slate-500">{t(dept.owner)}</div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${badgeStyle[task.status]}`}>
          {t(statusLabel[task.status])}
        </span>
      </div>

      <div className="mt-3 text-sm text-slate-700">
        {done ? t('Cleared in') : t('Waiting for')} <span className="font-bold">{fmt(ms)}</span>
      </div>

      {level === 'warn' && <p className="mt-1 text-xs font-semibold text-amber-700">{t('Delay is building up')}</p>}
      {level === 'bad' && <p className="mt-1 text-xs font-semibold text-red-700">{t('Escalated to supervisor')}</p>}

      {(level === 'warn' || level === 'bad' || task.reason) && !locked && (
        <select
          value={task.reason}
          onChange={(e) => setReason(caseId, task.key, e.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
        >
          <option value="">{t('Choose delay reason')}</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {t(r)}
            </option>
          ))}
        </select>
      )}
      {locked && task.reason && (
        <p className="mt-2 text-xs text-slate-500">{t('Reason: {{r}}', { r: t(task.reason) })}</p>
      )}

      {!done && !locked && (
        <button
          disabled={!allowed}
          onClick={() =>
            task.status === 'waiting' ? startTask(caseId, task.key) : finishTask(caseId, task.key)
          }
          className="mt-3 w-full rounded-lg bg-teal-700 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        >
          {!allowed
            ? t('Only {{owner}}', { owner: t(dept.owner) })
            : task.status === 'waiting'
            ? t('Start')
            : t('Mark done')}
        </button>
      )}
    </div>
  )
}