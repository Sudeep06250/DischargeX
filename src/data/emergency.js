// Demo roster. Baad mein isse DischargeContext ya backend se jod sakte ho.
export const CASE_TYPES = {
  Trauma: { dept: 'Trauma', ot: 'General' },
  Cardiac: { dept: 'Cardiology', ot: 'Cardiac' },
  Stroke: { dept: 'Neurology', ot: 'Neuro' },
  Burns: { dept: 'Burns', ot: 'General' },
  Child: { dept: 'Paediatrics', ot: 'General' },
}

export const SEVERITY = {
  Stable: { doctors: 1, nurses: 1, ot: false, anaesthetist: false },
  Serious: { doctors: 1, nurses: 2, ot: true, anaesthetist: false },
  Critical: { doctors: 2, nurses: 3, ot: true, anaesthetist: true },
}

export const DOCTORS = [
  { name: 'Dr. Mishra', dept: 'Trauma', free: true },
  { name: 'Dr. Rao', dept: 'Trauma', free: false, note: 'in surgery, free in 20 min' },
  { name: 'Dr. Sen', dept: 'Cardiology', free: true },
  { name: 'Dr. Patel', dept: 'Cardiology', free: true },
  { name: 'Dr. Das', dept: 'Neurology', free: true },
  { name: 'Dr. Khan', dept: 'Neurology', free: false, note: 'in OPD' },
  { name: 'Dr. Nair', dept: 'Burns', free: true },
  { name: 'Dr. Iyer', dept: 'Paediatrics', free: true },
  { name: 'Dr. Behera', dept: 'Anaesthesia', free: true },
]

export const NURSES = [
  { name: 'Nurse Priya', ward: 'ER', free: true },
  { name: 'Nurse Anita', ward: 'ER', free: true },
  { name: 'Nurse Meena', ward: 'ER', free: false, note: 'with patient' },
  { name: 'Nurse Sita', ward: 'ICU', free: true },
  { name: 'Nurse Rekha', ward: 'ICU', free: false, note: 'with patient' },
  { name: 'Nurse Lata', ward: 'Ward B', free: true },
  { name: 'Nurse Puja', ward: 'Ward A', free: false, note: 'on break' },
  { name: 'Nurse Gita', ward: 'OT', free: true },
]

export const OTS = [
  { name: 'OT-1', type: 'General', free: true },
  { name: 'OT-2', type: 'Cardiac', free: true },
  { name: 'OT-3', type: 'Neuro', free: false, note: 'in use, 25 min' },
  { name: 'OT-4', type: 'General', free: false, note: 'cleaning, 10 min' },
]

// ETA (minutes) par bed ki taiyari ke steps
export const BED_STEPS = [
  { at: 8, text: 'Bed cleaning started', tag: 'ETA 8 min' },
  { at: 5, text: 'Bed sanitised and ready', tag: 'ETA 5 min' },
  { at: 3, text: 'ER team and doctor on standby', tag: 'ETA 3 min' },
  { at: 0, text: 'Ambulance arrived', tag: 'at gate' },
]

// Ghayal vyakti ko dikhne wale steps
export const PUBLIC_STEPS = [
  { at: 99, text: 'Request received, ambulance assigned' },
  { at: 6, text: 'Keep the person still. Do not move the neck.' },
  { at: 3, text: 'Stay near the road and wave to the driver.' },
  { at: 0, text: 'The ambulance has reached you.' },
]

export function pickTeam(type, sev) {
  const t = CASE_TYPES[type]
  const n = SEVERITY[sev]

  let doctors = DOCTORS.filter((d) => d.free && d.dept === t.dept)
    .slice(0, n.doctors)
    .map((d) => ({ ...d, backup: false }))

  if (doctors.length < n.doctors) {
    const extra = DOCTORS.filter(
      (d) => d.free && d.dept !== t.dept && d.dept !== 'Anaesthesia' && !doctors.some((x) => x.name === d.name)
    )
      .slice(0, n.doctors - doctors.length)
      .map((d) => ({ ...d, backup: true }))
    doctors = [...doctors, ...extra]
  }

  const anaesthetist = n.anaesthetist ? DOCTORS.find((d) => d.free && d.dept === 'Anaesthesia') || null : null

  let nurses = NURSES.filter((x) => x.free && x.ward === 'ER').slice(0, n.nurses)
  if (nurses.length < n.nurses) {
    nurses = [
      ...nurses,
      ...NURSES.filter((x) => x.free && !nurses.includes(x)).slice(0, n.nurses - nurses.length),
    ]
  }

  let ot = null
  let otNote = ''
  if (n.ot) {
    ot = OTS.find((o) => o.free && o.type === t.ot) || null
    if (!ot) {
      ot = OTS.find((o) => o.free) || null
      if (ot) otNote = `${t.ot} OT is busy, so ${ot.name} is reserved instead.`
    }
  }

  return { doctors, anaesthetist, nurses, ot, otNote, need: n }
}