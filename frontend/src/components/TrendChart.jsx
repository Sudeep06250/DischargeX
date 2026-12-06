import { useTranslation } from 'react-i18next'
import { simMs } from '../utils/time'

const TARGET = 90
const W = 600
const H = 220
const P = 34

export default function TrendChart({ cases }) {
  const { t } = useTranslation()

  const days = {}
  cases
    .filter((c) => c.departedAt)
    .forEach((c) => {
      const d = new Date(c.decisionAt)
      d.setHours(0, 0, 0, 0)
      const k = d.getTime()
      days[k] = days[k] || { sum: 0, n: 0 }
      days[k].sum += simMs(c.decisionAt, c.departedAt) / 60000
      days[k].n += 1
    })

  const pts = Object.entries(days)
    .sort((a, b) => a[0] - b[0])
    .slice(-14)
    .map(([k, v]) => ({ k: Number(k), v: v.sum / v.n }))

  if (pts.length < 2) return null

  const max = Math.max(TARGET, ...pts.map((p) => p.v)) * 1.1
  const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1)
  const y = (v) => H - P - (v / max) * (H - 2 * P)
  const line = pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')

  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="font-bold text-slate-900">{t('Daily trend')}</h2>
      <p className="text-xs text-slate-500">{t('Average decision to departure per day (last 14 days)')}</p>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full text-slate-500">
        <line x1={P} x2={W - P} y1={y(TARGET)} y2={y(TARGET)} stroke="#d98a14" strokeDasharray="5 4" />
        <text x={W - P} y={y(TARGET) - 5} textAnchor="end" fontSize="11" fill="#d98a14">
          {t('Target {{n}} min', { n: TARGET })}
        </text>
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="currentColor" opacity="0.3" />
        <polyline points={line} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={p.k}>
            <circle cx={x(i)} cy={y(p.v)} r="4" fill="#0f766e" />
            <text x={x(i)} y={H - P + 16} textAnchor="middle" fontSize="11" fill="currentColor">
              {new Date(p.k).getDate()}
            </text>
          </g>
        ))}
        <text x={x(pts.length - 1)} y={y(pts[pts.length - 1].v) - 10} textAnchor="end" fontSize="12" fontWeight="700" fill="currentColor">
          {Math.round(pts[pts.length - 1].v)}
        </text>
      </svg>
    </div>
  )
}