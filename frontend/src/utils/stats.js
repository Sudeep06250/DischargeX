import { DEPARTMENTS } from '../data/config'
import { simMs } from './time'

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const SHIFTS = ['Morning', 'Evening', 'Night']

export const shiftOf = (ts) => {
  const h = new Date(ts).getHours()
  return h >= 6 && h < 14 ? 0 : h >= 14 && h < 22 ? 1 : 2
}

const mins = (a, b) => simMs(a, b) / 60000

export function analyze(cases) {
  const done = cases.filter((c) => c.departedAt)
  if (!done.length) return null

  const stageSum = {}
  DEPARTMENTS.forEach((d) => (stageSum[d.key] = 0))
  const heat = DAYS.map(() => SHIFTS.map(() => ({ sum: 0, n: 0 })))
  const reasons = {}
  let total = 0

  done.forEach((c) => {
    const t = mins(c.decisionAt, c.departedAt)
    total += t
    const cell = heat[new Date(c.decisionAt).getDay()][shiftOf(c.decisionAt)]
    cell.sum += t
    cell.n += 1
    c.tasks.forEach((k) => {
      stageSum[k.key] += mins(c.decisionAt, k.doneAt ?? c.departedAt)
      if (k.reason) reasons[k.reason] = (reasons[k.reason] || 0) + 1
    })
  })

  return {
    count: done.length,
    avgTotal: total / done.length,
    totalHours: total / 60,
    stages: DEPARTMENTS.map((d) => ({ ...d, avg: stageSum[d.key] / done.length })),
    heat: heat.map((row) => row.map((c) => (c.n ? c.sum / c.n : null))),
    reasons: Object.entries(reasons).sort((a, b) => b[1] - a[1]),
  }
}