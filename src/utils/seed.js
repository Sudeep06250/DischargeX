import { DEPARTMENTS, REASONS, TIME_SCALE } from '../data/config'

const NAMES = ['Ramesh Das', 'Sita Devi', 'Anil Behera', 'Kavita Nayak', 'Mohan Sahoo', 'Suman Panda', 'Priya Mishra', 'Rakesh Jena', 'Lipika Rout', 'Bikash Patra', 'Gita Swain', 'Sanjay Mohanty', 'Puja Sahu', 'Dilip Nanda', 'Rina Das', 'Manas Biswal']
const WARDS = ['General Ward', 'Medicine Ward', 'Ortho Ward', 'Surgery Ward']
const DX = ['Dengue', 'Typhoid', 'Leg fracture', 'Pneumonia', 'Appendicitis', 'Malaria']
const BASE = { billing: 75, pharmacy: 40, summary: 60, nursing: 20, transport: 35 }
const DAY_MULT = [0.9, 1.3, 1.1, 1.0, 1.1, 1.2, 0.9] // Sun..Sat
const SHIFT_MULT = [1, 1.2, 1.5] // morning, evening, night

const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const PER_MIN = 60000 / TIME_SCALE // real ms per simulated minute

export function makeDemoCases(n = 100) {
  const now = Date.now()
  const out = []
  for (let i = 0; i < n; i++) {
    const d = new Date(now - Math.floor(rnd(1, 15)) * 86400000)
    d.setHours(Math.floor(rnd(0, 24)), Math.floor(rnd(0, 60)), 0, 0)
    const decisionAt = d.getTime()
    const h = d.getHours()
    const shift = h >= 6 && h < 14 ? 0 : h >= 14 && h < 22 ? 1 : 2
    const mult = DAY_MULT[d.getDay()] * SHIFT_MULT[shift]
    let last = 0
    const tasks = DEPARTMENTS.map((dep) => {
      const m = BASE[dep.key] * mult * rnd(0.5, 1.5)
      last = Math.max(last, m)
      return {
        key: dep.key,
        status: 'done',
        startedAt: decisionAt + m * 0.3 * PER_MIN,
        doneAt: decisionAt + m * PER_MIN,
        reason: m > BASE[dep.key] * 1.6 ? pick(REASONS) : '',
      }
    })
    out.push({
      id: decisionAt + i,
      patient: {
        name: pick(NAMES),
        age: String(Math.floor(rnd(18, 80))),
        bed: 'B-' + String(Math.floor(rnd(1, 17))).padStart(2, '0'),
        ward: pick(WARDS),
        diagnosis: pick(DX),
      },
      decisionAt,
      departedAt: decisionAt + (last + rnd(5, 15)) * PER_MIN,
      tasks,
    })
  }
  return out
}