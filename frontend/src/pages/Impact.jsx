import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import { analyze } from '../utils/stats'

const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600'

function avgRating() {
  try {
    const all = Object.values(JSON.parse(localStorage.getItem('dischargex-feedback')) || {})
    return all.length ? { avg: all.reduce((a, b) => a + b, 0) / all.length, n: all.length } : null
  } catch {
    return null
  }
}

export default function Impact() {
  const { t } = useTranslation()
  const { cases } = useDischarge()
  const s = analyze(cases)

  const [v, setV] = useState({
    current: s ? Math.round(s.avgTotal) : 240,
    target: 90,
    perDay: 30,
    stay: 3,
    revenue: 15000,
  })
  const set = (k) => (e) => setV({ ...v, [k]: Number(e.target.value) })

  const savedMin = Math.max(0, v.current - v.target)
  const bedHours = (v.perDay * savedMin * 30) / 60
  const extra = v.stay > 0 ? bedHours / (v.stay * 24) : 0
  const money = extra * v.revenue
  const rating = avgRating()

  const kpis = [
    { label: t('Minutes saved per discharge'), value: Math.round(savedMin) },
    { label: t('Bed-hours saved per month'), value: Math.round(bedHours).toLocaleString('en-IN') },
    { label: t('Extra admissions per month'), value: extra.toFixed(1) },
    { label: t('Extra revenue per month'), value: `Rs ${Math.round(money).toLocaleString('en-IN')}` },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{t('Impact Calculator')}</h1>
      <p className="mt-1 text-slate-600">{t('Estimate the bed-hours, admissions and revenue saved.')}</p>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <label className="col-span-2">
              {t('Current avg decision to departure (min)')}
              <div className="flex gap-2">
                <input type="number" min="0" value={v.current} onChange={set('current')} className={input} />
                {s && (
                  <button
                    onClick={() => setV({ ...v, current: Math.round(s.avgTotal) })}
                    className="whitespace-nowrap rounded-lg border border-teal-700 px-3 text-xs font-semibold text-teal-800"
                  >
                    {t('Use my data')}
                  </button>
                )}
              </div>
            </label>
            <label>
              {t('Target (min)')}
              <input type="number" min="0" value={v.target} onChange={set('target')} className={input} />
            </label>
            <label>
              {t('Discharges per day')}
              <input type="number" min="0" value={v.perDay} onChange={set('perDay')} className={input} />
            </label>
            <label>
              {t('Avg stay of a new patient (days)')}
              <input type="number" min="1" value={v.stay} onChange={set('stay')} className={input} />
            </label>
            <label>
              {t('Revenue per admission (Rs)')}
              <input type="number" min="0" value={v.revenue} onChange={set('revenue')} className={input} />
            </label>
          </div>
          <p className="mt-4 text-xs text-slate-500">{t('Assumptions are editable. Numbers are estimates.')}</p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs font-semibold text-slate-500">{k.label}</div>
                <div className="mt-1 text-2xl font-extrabold text-teal-700">{k.value}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-slate-500">{t('Average patient rating')}</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              {rating ? `${rating.avg.toFixed(1)} / 5 (${rating.n})` : t('No ratings yet.')}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}