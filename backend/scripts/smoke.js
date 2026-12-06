require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') })

const BASE = `http://localhost:${process.env.PORT || 4000}/api`
let pass = 0
let fail = 0

const check = (name, ok, extra = '') => {
  ok ? pass++ : fail++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '   -> ' + extra}`)
}

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, data: await res.json().catch(() => ({})) }
}

const login = (role, id, password) => call('/auth/login', { method: 'POST', body: { role, login: id, password } })

async function main() {
  const h = await call('/health')
  check('server health', h.data.ok === true)

  const bad = await login('Admin', 'admin@dischargex.com', 'wrong-password')
  check('wrong password is rejected', bad.status === 401, bad.status)

  const admin = await login('Admin', 'admin@dischargex.com', process.env.ADMIN_PASSWORD || 'Admin@123')
  check('admin login', admin.status === 200 && !!admin.data.token, admin.status)

  const T = {}
  const staff = [
    ['Doctor', 'DR001', 'doctor123'],
    ['Nurse', 'NS001', 'nurse123'],
    ['Billing', 'BL001', 'billing123'],
    ['Pharmacy', 'PH001', 'pharmacy123'],
    ['Transport', 'TR001', 'transport123'],
  ]
  for (const [role, id, pw] of staff) {
    const r = await login(role, id, pw)
    T[role] = r.data.token
    check(`${role} login`, !!r.data.token, r.status)
  }

  const noAuth = await call('/cases')
  check('cases need login', noAuth.status === 401, noAuth.status)

  const created = await call('/cases', {
    method: 'POST',
    token: T.Doctor,
    body: { patient: { name: 'Smoke Test', age: '30', bed: 'T-99', ward: 'General Ward', diagnosis: 'Dengue' } },
  })
  check('doctor starts a discharge', created.status === 201, created.status)
  const id = created.data.id

  const bc = await call('/cases', { method: 'POST', token: T.Billing, body: { patient: { name: 'X', bed: 'Y' } } })
  check('billing cannot start a discharge', bc.status === 403, bc.status)

  const wrong = await call(`/cases/${id}/tasks/pharmacy`, { method: 'PATCH', token: T.Billing, body: { action: 'finish' } })
  check('billing cannot clear the pharmacy task', wrong.status === 403, wrong.status)

  const early = await call(`/cases/${id}/departure`, { method: 'POST', token: T.Nurse })
  check('departure blocked until all clear', early.status === 400, early.status)

  const owners = { billing: 'Billing', pharmacy: 'Pharmacy', summary: 'Doctor', nursing: 'Nurse', transport: 'Transport' }
  let allOk = true
  for (const [key, role] of Object.entries(owners)) {
    const s = await call(`/cases/${id}/tasks/${key}`, { method: 'PATCH', token: T[role], body: { action: 'start' } })
    const f = await call(`/cases/${id}/tasks/${key}`, { method: 'PATCH', token: T[role], body: { action: 'finish' } })
    if (s.status !== 200 || f.status !== 200) allOk = false
  }
  check('each department clears its own task', allOk)

  const pat = await call('/auth/patient', { method: 'POST', body: { name: 'smoke test', bed: 't-99' } })
  check('patient login (name + bed)', !!pat.data.token, pat.status)

  const mine = await call('/cases', { token: pat.data.token })
  check('patient sees only their own case', Array.isArray(mine.data) && mine.data.length === 1 && mine.data[0].id === id)

  const pc = await call('/cases', { method: 'POST', token: pat.data.token, body: { patient: { name: 'X', bed: 'Y' } } })
  check('patient cannot start a discharge', pc.status === 403, pc.status)

  const dep = await call(`/cases/${id}/departure`, { method: 'POST', token: T.Nurse })
  check('nurse logs departure', dep.status === 200 && !!dep.data.departedAt, dep.status)

  const rate = await call('/feedback', { method: 'POST', token: pat.data.token, body: { rating: 5 } })
  check('patient rates the stay', rate.status === 200, rate.status)

  const badRate = await call('/feedback', { method: 'POST', token: pat.data.token, body: { rating: 9 } })
  check('invalid rating is rejected', badRate.status === 400, badRate.status)

  const sum = await call('/feedback/summary', { token: admin.data.token })
  check('admin sees the rating summary', sum.status === 200 && sum.data.count >= 1, sum.status)

  const bn = await call('/beds', { token: T.Nurse })
  check('nurse sees the bed board', bn.status === 200 && bn.data.beds?.length > 0, bn.status)

  const bb = await call('/beds', { token: T.Billing })
  check('billing cannot see the bed board', bb.status === 403, bb.status)

  const del = await call(`/cases/${id}`, { method: 'DELETE', token: admin.data.token })
  check('cleanup: test case deleted', del.status === 200, del.status)

  console.log(`\n${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}

main().catch((e) => {
  console.error('Could not reach the server. Is it running?', e.message)
  process.exit(1)
})