// Kaun si page kis role ko dikhegi. Yahan se kabhi bhi badal sakte ho.
export const ACCESS = {
  '/': ['Admin', 'Doctor', 'Nurse', 'Billing', 'Pharmacy', 'Transport'],
  '/workflow': ['Admin', 'Doctor', 'Nurse', 'Billing', 'Pharmacy', 'Transport'],
  '/analyzer': ['Admin'],
  '/automation': ['Admin', 'Doctor'],
  '/beds': ['Admin', 'Nurse'],
  '/extras': ['Admin'],
}

export const canAccess = (role, path) => !!role && (ACCESS[path] || []).includes(role)

// Login ke baad ya galat page pe jaane par yahan bheja jayega
export const homeFor = (user) =>
  !user ? '/login' : user.role === 'Patient' ? `/status/${user.caseId}` : '/'