// 1 real second = TIME_SCALE simulated seconds.
// Demo: 60 (1 sec = 1 min). Real hospital use: 1.
export const TIME_SCALE = 60

export const WARN_MIN = 20
export const ESCALATE_MIN = 40

export const DEPARTMENTS = [
  { key: 'billing', name: 'Billing clearance', owner: 'Billing desk', icon: '💳' },
  { key: 'pharmacy', name: 'Pharmacy', owner: 'Pharmacy', icon: '💊' },
  { key: 'summary', name: 'Discharge summary', owner: 'Doctor', icon: '📝' },
  { key: 'nursing', name: 'Nursing checks', owner: 'Nurse', icon: '🩺' },
  { key: 'transport', name: 'Transport', owner: 'Transport desk', icon: '🚑' },
]

export const REASONS = [
  'Patient payment pending',
  'Insurance approval pending',
  'Doctor unavailable',
  'Medicine stock issue',
  'Attendant or vehicle not available',
  'Other',
]

export const DEMO_PATIENTS = [
  { name: 'Ramesh Das', age: 34, bed: 'B-12', ward: 'General Ward', diagnosis: 'Dengue' },
  { name: 'Sita Devi', age: 58, bed: 'B-07', ward: 'Medicine Ward', diagnosis: 'Typhoid' },
  { name: 'Anil Behera', age: 41, bed: 'O-03', ward: 'Ortho Ward', diagnosis: 'Leg fracture' },
]