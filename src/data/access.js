export const ACCESS = {
  '/': ['Admin', 'Doctor', 'Nurse', 'Billing', 'Pharmacy', 'Transport'],
  '/workflow': ['Admin', 'Doctor', 'Nurse', 'Billing', 'Pharmacy', 'Transport'],
  '/ambulance': ['Admin', 'Doctor', 'Nurse', 'Transport'],
  '/kanban': ['Admin', 'Doctor', 'Nurse'],
  '/analyzer': ['Admin'],
  '/impact': ['Admin'],
  '/automation': ['Admin', 'Doctor'],
  '/beds': ['Admin', 'Nurse'],
  '/extras': ['Admin'],
}

export const canAccess = (role, path) => !!role && (ACCESS[path] || []).includes(role)

export const homeFor = (user) =>
  !user ? '/login' : user.role === 'Patient' ? `/status/${user.caseId}` : '/'