const router = require('express').Router()
const db = require('../db')
const { auth, requireRole } = require('../auth')
const { emitChange } = require('../services/realtime')

const KEYS = ['billing', 'pharmacy', 'summary', 'nursing', 'transport']
const TASK_ROLE = { billing: 'Billing', pharmacy: 'Pharmacy', summary: 'Doctor', nursing: 'Nurse', transport: 'Transport' }
const canTask = (role, key) => role === 'Admin' || TASK_ROLE[key] === role

const parse = (row) => (row ? JSON.parse(row.data) : null)
const all = () => db.prepare('SELECT data FROM cases ORDER BY id DESC').all().map(parse)
const get = (id) => parse(db.prepare('SELECT data FROM cases WHERE id = ?').get(id))
const save = (c) => db.prepare('INSERT OR REPLACE INTO cases (id, data) VALUES (?, ?)').run(c.id, JSON.stringify(c))
const clean = (v, max = 60) => String(v ?? '').trim().slice(0, max)

function load(req, res) {
  const id = Number(req.params.id)
  const c = Number.isSafeInteger(id) ? get(id) : null
  if (!c) res.status(404).json({ error: 'Case not found' })
  return c
}

router.use(auth)

// Patient ko sirf apna case milta hai
router.get('/', (req, res) => {
  const list = all()
  res.json(req.user.role === 'Patient' ? list.filter((c) => c.id === req.user.caseId) : list)
})

// Naya discharge: sirf Doctor / Admin
router.post('/', requireRole('Admin', 'Doctor'), (req, res) => {
  const p = req.body?.patient || {}
  const patient = {
    name: clean(p.name),
    age: clean(p.age, 3),
    bed: clean(p.bed, 10),
    ward: clean(p.ward),
    diagnosis: clean(p.diagnosis),
  }
  if (!patient.name || !patient.bed) return res.status(400).json({ error: 'Name and bed are required' })

  const c = {
    id: Date.now(),
    patient,
    decisionAt: Date.now(),
    departedAt: null,
    tasks: KEYS.map((key) => ({ key, status: 'waiting', startedAt: null, doneAt: null, reason: '' })),
  }
  save(c)
  emitChange()
  res.status(201).json(c)
})

// Demo data (Admin only)
router.post('/bulk', requireRole('Admin'), (req, res) => {
  const list = Array.isArray(req.body?.cases) ? req.body.cases.slice(0, 500) : []
  const valid = list.filter((c) => Number.isSafeInteger(c?.id) && c?.patient?.name && Array.isArray(c?.tasks))
  const ins = db.prepare('INSERT OR REPLACE INTO cases (id, data) VALUES (?, ?)')
  db.transaction((rows) => rows.forEach((c) => ins.run(c.id, JSON.stringify(c))))(valid)
  emitChange()
  res.json({ added: valid.length })
})

router.delete('/', requireRole('Admin'), (_req, res) => {
  db.prepare('DELETE FROM cases').run()
  db.prepare('DELETE FROM feedback').run()
  emitChange()
  res.json({ ok: true })
})

router.delete('/:id', requireRole('Admin'), (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isSafeInteger(id)) return res.status(400).json({ error: 'Invalid id' })
  db.prepare('DELETE FROM cases WHERE id = ?').run(id)
  db.prepare('DELETE FROM feedback WHERE case_id = ?').run(id)
  emitChange()
  res.json({ ok: true })
})

// Task: start, finish ya reason
router.patch('/:id/tasks/:key', (req, res) => {
  const c = load(req, res)
  if (!c) return
  const t = c.tasks.find((x) => x.key === req.params.key)
  if (!t) return res.status(404).json({ error: 'Task not found' })
  if (c.departedAt) return res.status(400).json({ error: 'Discharge already completed' })

  const { action, reason } = req.body || {}
  if (action === 'reason') {
    if (req.user.role === 'Patient') return res.status(403).json({ error: 'Not allowed' })
    t.reason = clean(reason, 80)
  } else if (action === 'start' || action === 'finish') {
    if (!canTask(req.user.role, t.key)) {
      return res.status(403).json({ error: `Only ${TASK_ROLE[t.key]} can do this` })
    }
    if (action === 'start' && t.status === 'waiting') {
      t.status = 'inprogress'
      t.startedAt = Date.now()
    } else if (action === 'finish' && t.status !== 'done') {
      t.status = 'done'
      t.doneAt = Date.now()
      t.startedAt = t.startedAt || t.doneAt
    }
  } else {
    return res.status(400).json({ error: 'Invalid action' })
  }

  save(c)
  emitChange()
  res.json(c)
})

// Departure: sirf Nurse / Admin, aur sab departments clear hone ke baad
router.post('/:id/departure', requireRole('Admin', 'Nurse'), (req, res) => {
  const c = load(req, res)
  if (!c) return
  if (!c.tasks.every((t) => t.status === 'done')) {
    return res.status(400).json({ error: 'Clear all departments first' })
  }
  c.departedAt = Date.now()
  save(c)
  emitChange()
  res.json(c)
})

module.exports = router