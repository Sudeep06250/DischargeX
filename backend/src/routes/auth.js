const router = require('express').Router()
const bcrypt = require('bcryptjs')
const rateLimit = require('express-rate-limit')
const db = require('../db')
const { sign } = require('../auth')

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again later.' },
})

router.post('/login', limiter, (req, res) => {
  const { role, login, password } = req.body || {}
  if ([role, login, password].some((v) => typeof v !== 'string')) {
    return res.status(400).json({ error: 'Missing fields' })
  }
  const u = db.prepare('SELECT * FROM users WHERE role = ? AND login = ?').get(role, login.trim().toLowerCase())
  if (!u || !bcrypt.compareSync(password, u.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' })
  }
  res.json({ token: sign({ id: u.id, role: u.role, name: u.name }), user: { role: u.role, name: u.name } })
})

router.post('/patient', limiter, (req, res) => {
  const { name, bed } = req.body || {}
  if (typeof name !== 'string' || typeof bed !== 'string') return res.status(400).json({ error: 'Missing fields' })

  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
  const match = db
    .prepare('SELECT data FROM cases')
    .all()
    .map((r) => JSON.parse(r.data))
    .filter((c) => same(c.patient.name, name) && same(c.patient.bed, bed))
    .sort((a, b) => b.decisionAt - a.decisionAt)[0]

  if (!match) return res.status(404).json({ error: 'No discharge found' })

  res.json({
    token: sign({ role: 'Patient', name: match.patient.name, caseId: match.id }),
    user: { role: 'Patient', name: match.patient.name, caseId: match.id },
  })
})

module.exports = router