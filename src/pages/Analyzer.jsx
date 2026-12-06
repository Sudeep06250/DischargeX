import { useTranslation } from 'react-i18next'
import { useDischarge } from '../context/DischargeContext'
import { analyze, DAYS, SHIFTS } from '../utils/stats'
import { fmt } from '../utils/time'
import TrendChart from '../components/TrendChart'

const m = (min) => fmt(min * 60000)

export default function Analyzer() {
  const { t } = useTranslation()
  const { cases, loadDemo } = useDischarge()
  const s = analyze(cases)

  const header = (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">{t('Bottleneck Analyzer')}</h1>
        <p className="mt-1 text-slate-600">{t('Which stage, which day and which shift causes the most delay.')}</p>
      </div>
      <button onClick={loadDemo} className="rounded-lg bg-teal-700 px-4 py-2.5 font-semibold text-white hover:bg-teal-800">
        {t('Generate 100 fake discharges')}
      </button>
    </div>
  )

  if (!s) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        {header}
        <div className="mt-8 rounded-xl border-2 border-dashed border-slate-300 p-10 text-center text-slate-500">
          {t('No completed discharge yet. Generate demo data with the button above, or complete a discharge in Workflow.')}
        </div>
      </div>
    )
  }

  const maxStage = Math.max(...s.stages.map((x) => x.avg))
  const worst = s.stages.find((x) => x.avg === maxStage)
  const ranked = [...s.stages].sort((a, b) => b.avg - a.avg)
  const flat = s.heat.flat().filter((v) => v !== null)
  const lo = Math.min(...flat)
  const hi = Math.max(...flat)
  const maxReason = s.reasons.length ? s.reasons[0][1] : 1

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {header}

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold text-slate-500">{t('Avg decision to departure')}</div>
          <div className="mt-1 text-3xl font-extrabold text-teal-700">{m(s.avgTotal)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold text-slate-500">{t('Discharges analysed')}</div>
          <div className="mt-1 text-3xl font-extrabold text-slate-900">{s.count}</div>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <div className="text-xs font-semibold text-red-700">{t('Biggest bottleneck')}</div>
          <div className="mt-1 text-2xl font-extrabold text-red-700">{t(worst.name)}</div>
          <div className="text-sm text-red-700">{t('avg {{t}}', { t: m(worst.avg) })}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-semibold text-slate-500">{t('Total bed-hours blocked')}</div>
          <div className="mt-1 text-3xl font-extrabold text-slate-900">
            {t('{{n}} hrs', { n: s.totalHours.toFixed(0) })}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <TrendChart cases={cases} />
          <h2 className="font-bold text-slate-900">{t('Stage-wise delay (avg)')}</h2>
          <div className="mt-4 space-y-3">
            {s.stages.map((x) => (
              <div key={x.key}>
                <div className="flex justify-between text-sm">
                  <span>
                    {x.icon} {t(x.name)}
                  </span>
                  <span className="font-bold">{m(x.avg)}</span>
                </div>
                <div className="mt-1 h-3 rounded-full bg-slate-100">
                  <div
                    className={`h-3 rounded-full ${x.avg === maxStage ? 'bg-red-500' : 'bg-teal-600'}`}
                    style={{ width: `${(x.avg / maxStage) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">{t('Department leaderboard')}</h2>
          <p className="text-xs text-slate-500">{t('For data, not for blame. Slowest first.')}</p>
          <div className="mt-3 divide-y divide-slate-100">
            {ranked.map((x, i) => (
              <div key={x.key} className="flex items-center justify-between py-2.5">
                <span className="font-semibold text-slate-800">
                  {i + 1}. {x.icon} {t(x.name)}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-bold ${
                    i === 0 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {m(x.avg)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">{t('Heatmap: day x shift')}</h2>
          <p className="text-xs text-slate-500">{t('Avg decision to departure. Darker red means more delay.')}</p>
          <table className="mt-3 w-full border-separate border-spacing-1 text-center text-xs">
            <thead>
              <tr>
                <th></th>
                {SHIFTS.map((sh) => (
                  <th key={sh} className="font-semibold text-slate-600">
                    {t(sh)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((d, i) => (
                <tr key={d}>
                  <td className="pr-1 text-left font-semibold text-slate-600">{t(d)}</td>
                  {s.heat[i].map((v, j) => {
                    const r = v === null ? 0 : (v - lo) / (hi - lo || 1)
                    return (
                      <td
                        key={j}
                        className="rounded py-2 font-semibold"
                        style={{
                          background: v === null ? '#f1f5f9' : `rgba(220,38,38,${0.1 + r * 0.8})`,
                          color: r > 0.55 ? '#fff' : '#334155',
                        }}
                      >
                        {v === null ? '-' : Math.round(v)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">{t('Numbers are in minutes.')}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">{t('Root-cause tags')}</h2>
          <p className="text-xs text-slate-500">{t('Delay reasons marked by departments.')}</p>
          <div className="mt-4 space-y-3">
            {s.reasons.length === 0 && <p className="text-sm text-slate-500">{t('No reason tags yet.')}</p>}
            {s.reasons.map(([r, n]) => (
              <div key={r}>
                <div className="flex justify-between text-sm">
                  <span>{t(r)}</span>
                  <span className="font-bold">{n}</span>
                </div>
                <div className="mt-1 h-2.5 rounded-full bg-slate-100">
                  <div className="h-2.5 rounded-full bg-amber-500" style={{ width: `${(n / maxReason) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}