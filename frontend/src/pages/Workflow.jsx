import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import { useRole } from '../context/RoleContext'
import TaskCard from '../components/TaskCard'
import useNow from '../hooks/useNow'
import { simMs, fmt } from '../utils/time'
import { DEMO_PATIENTS, DEPARTMENTS } from '../data/config'

const emptyForm = { name: '', age: '', bed: '', ward: '', diagnosis: '' }

export default function Workflow() {
  const { t } = useTranslation()
  const { cases, startDischarge, logDeparture, clearAll } = useDischarge()
  const { can } = useRole()
  const now = useNow()
  const [form, setForm] = useState(emptyForm)
  const [demoIndex, setDemoIndex] = useState(0)

  const active = cases.filter((c) => !c.departedAt)
  const completed = cases.filter((c) => c.departedAt)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const fillDemo = () => {
    setForm({ ...DEMO_PATIENTS[demoIndex % DEMO_PATIENTS.length] })
    setDemoIndex(demoIndex + 1)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!form.name || !form.bed) return
    startDischarge(form)
    setForm(emptyForm)
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600'

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{t('Discharge Workflow')}</h1>
          <p className="mt-1 text-slate-600">
            {t('The doctor marks the discharge, 5 departments clear in parallel, and every step is timed.')}
          </p>
        </div>
        {cases.length > 0 && can('admin') && (
          <button
            onClick={clearAll}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            {t('Reset all data')}
          </button>
        )}
      </div>

      {can('start') ? (
        <form onSubmit={submit} className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">{t('New discharge (doctor)')}</h2>
            <button type="button" onClick={fillDemo} className="text-sm font-semibold text-teal-700 hover:underline">
              {t('Fill demo patient')}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input name="name" value={form.name} onChange={onChange} placeholder={t('Patient name')} className={inputClass} />
            <input name="age" value={form.age} onChange={onChange} placeholder={t('Age')} className={inputClass} />
            <input name="bed" value={form.bed} onChange={onChange} placeholder={t('Bed no. (B-12)')} className={inputClass} />
            <input name="ward" value={form.ward} onChange={onChange} placeholder={t('Ward')} className={inputClass} />
            <input name="diagnosis" value={form.diagnosis} onChange={onChange} placeholder={t('Diagnosis')} className={inputClass} />
          </div>
          <button
            type="submit"
            className="mt-4 rounded-lg bg-teal-700 px-5 py-2.5 font-semibold text-white hover:bg-teal-800"
          >
            {t('Mark fit for discharge')}
          </button>
        </form>
      ) : (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600">
          {t('Only a doctor or admin can start a new discharge. Clear the task of your department below.')}
        </div>
      )}

      <h2 className="mb-3 mt-10 text-xl font-bold text-slate-900">
        {t('Active discharges ({{n}})', { n: active.length })}
      </h2>
      {active.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">
          {t('No discharge is pending right now.')}
        </div>
      )}

      <div className="space-y-6">
        {active.map((c) => {
          const doneCount = c.tasks.filter((x) => x.status === 'done').length
          const allDone = doneCount === c.tasks.length
          return (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-100/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold text-slate-900">{c.patient.name}</div>
                  <div className="text-sm text-slate-600">
                    {t('Bed {{bed}}', { bed: c.patient.bed })} · {t(c.patient.ward || 'Ward')} ·{' '}
                    {t(c.patient.diagnosis || 'No diagnosis')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">{t('Time since decision')}</div>
                  <div className="text-2xl font-extrabold text-teal-700">{fmt(simMs(c.decisionAt, now))}</div>
                </div>
              </div>

              <div className="mt-2 text-sm text-slate-600">
                {t('{{a}}/{{b}} departments cleared', { a: doneCount, b: DEPARTMENTS.length })}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {c.tasks.map((task) => (
                  <TaskCard key={task.key} caseId={c.id} decisionAt={c.decisionAt} task={task} now={now} />
                ))}
              </div>

              <button
                disabled={!allDone || !(can('nursing') || can('admin'))}
                onClick={() => logDeparture(c.id)}
                className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('Log patient departure')}
              </button>
            </div>
          )
        })}
      </div>

      {completed.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-xl font-bold text-slate-900">
            {t('Completed ({{n}})', { n: completed.length })}
          </h2>
          <div className="space-y-3">
            {completed.slice(0, 10).map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3"
              >
                <div>
                  <span className="font-bold text-slate-900">{c.patient.name}</span>
                  <span className="ml-2 text-sm text-slate-600">{t('Bed {{bed}}', { bed: c.patient.bed })}</span>
                </div>
                <div className="text-sm text-slate-700">
                  {t('Decision to departure:')}{' '}
                  <span className="font-extrabold text-emerald-700">{fmt(simMs(c.decisionAt, c.departedAt))}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}