import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import { simMs, fmt } from '../utils/time'
import { DEPARTMENTS, ESCALATE_MIN } from '../data/config'

const Card = ({ title, sub, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="font-bold text-slate-900">{title}</h2>
    {sub && <p className="text-xs text-slate-500">{sub}</p>}
    <div className="mt-3">{children}</div>
  </div>
)

export default function Extras() {
  const { t, i18n } = useTranslation()
  const { cases } = useDischarge()
  const [sel, setSel] = useState('')
  const locale = i18n.language === 'hi' ? 'hi-IN' : 'en-IN'

  const c = cases.find((x) => String(x.id) === sel) || cases[0]

  // Timeline
  const events = c
    ? [
        { label: t('Doctor decision'), at: c.decisionAt },
        ...c.tasks
          .filter((x) => x.doneAt)
          .map((x) => ({
            label: t('{{dept}} done', { dept: t(DEPARTMENTS.find((d) => d.key === x.key).name) }),
            at: x.doneAt,
          })),
        ...(c.departedAt ? [{ label: t('Patient departed'), at: c.departedAt }] : []),
      ].sort((a, b) => a.at - b.at)
    : []

  // Audit log
  const log = []
  cases.forEach((x) => {
    log.push({
      at: x.decisionAt,
      who: t('Doctor'),
      text: t('Marked {{name}} (Bed {{bed}}) fit for discharge', { name: x.patient.name, bed: x.patient.bed }),
    })
    x.tasks.forEach((k) => {
      const d = DEPARTMENTS.find((z) => z.key === k.key)
      const vars = { dept: t(d.name), name: x.patient.name }
      if (k.startedAt) log.push({ at: k.startedAt, who: t(d.owner), text: t('{{dept}} started for {{name}}', vars) })
      if (k.doneAt) log.push({ at: k.doneAt, who: t(d.owner), text: t('{{dept}} marked done for {{name}}', vars) })
    })
    if (x.departedAt)
      log.push({ at: x.departedAt, who: t('Nurse'), text: t('Logged departure of {{name}}', { name: x.patient.name }) })
  })
  log.sort((a, b) => b.at - a.at)

  // CSV export
  const exportCsv = () => {
    const done = cases.filter((x) => x.departedAt)
    const head = [
      t('Patient'),
      t('Bed'),
      t('Ward'),
      t('Diagnosis'),
      t('Decision time'),
      ...DEPARTMENTS.map((d) => t('{{dept}} (min)', { dept: t(d.name) })),
      t('Total (min)'),
    ]
    const rows = done.map((x) => [
      x.patient.name,
      x.patient.bed,
      t(x.patient.ward || ''),
      t(x.patient.diagnosis || ''),
      new Date(x.decisionAt).toLocaleString(locale),
      ...x.tasks.map((k) => Math.round(simMs(x.decisionAt, k.doneAt) / 60000)),
      Math.round(simMs(x.decisionAt, x.departedAt) / 60000),
    ])
    const csv = [head, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'dischargex-report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{t('Extras')}</h1>
      <p className="mt-1 text-slate-600">{t('Timeline, audit log and report export.')}</p>

      <div className="mt-6 space-y-5">
        <Card title={t('Discharge journey timeline')} sub={t('Red = step completed after the escalation limit')}>
          {!c ? (
            <p className="text-sm text-slate-500">
              {t('No case yet. Start a discharge in Workflow or generate demo data in Analyzer.')}
            </p>
          ) : (
            <>
              <select
                value={c.id}
                onChange={(e) => setSel(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {cases.slice(0, 30).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.patient.name} ({t('Bed {{bed}}', { bed: x.patient.bed })})
                  </option>
                ))}
              </select>
              <div className="mt-5 flex gap-0 overflow-x-auto pb-2">
                {events.map((e, i) => {
                  const min = simMs(c.decisionAt, e.at) / 60000
                  const late = i > 0 && min >= ESCALATE_MIN
                  return (
                    <div
                      key={i}
                      className={`min-w-32 flex-1 border-t-4 pt-2 text-center ${late ? 'border-red-500' : 'border-teal-600'}`}
                    >
                      <div className={`text-sm font-bold ${late ? 'text-red-600' : 'text-teal-700'}`}>
                        +{fmt(min * 60000)}
                      </div>
                      <div className="px-1 text-xs text-slate-600">{e.label}</div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </Card>

        <Card title={t('Export report')} sub={t('CSV of all completed discharges (opens in Excel)')}>
          <button
            onClick={exportCsv}
            className="rounded-lg bg-teal-700 px-5 py-2.5 font-semibold text-white hover:bg-teal-800"
          >
            {t('Download CSV')}
          </button>
          <p className="mt-2 text-xs text-slate-500">
            {t('{{n}} completed discharges will be in this report.', { n: cases.filter((x) => x.departedAt).length })}
          </p>
        </Card>

        <Card title={t('Audit log')} sub={t('Who marked what and when (latest 25)')}>
          {log.length === 0 && <p className="text-sm text-slate-500">{t('No activity yet.')}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {log.slice(0, 25).map((l, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="whitespace-nowrap py-2 pr-4 text-slate-500">{new Date(l.at).toLocaleString(locale)}</td>
                    <td className="whitespace-nowrap pr-4 font-semibold text-teal-800">{l.who}</td>
                    <td className="text-slate-700">{l.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}