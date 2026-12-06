const router = require('express').Router()
const db = require('../db')
const { auth, requireRole } = require('../auth')

router.use(auth)

// Patient sirf apne case ki rating de sakta hai (caseId token se aata hai, body se nahi)
router.post('/', requireRole('Patient'), (req, res) => {
  const rating = Number(req.body?.rating)
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be 1 to 5' })
  }
  const row = db.prepare('SELECT data FROM cases WHERE id = ?').get(req.user.caseId)
  if (!row) return res.status(404).json({ error: 'Case not found' })

  const c = JSON.parse(row.data)
  if (!c.departedAt && !c.tasks.every((t) => t.status === 'done')) {
    return res.status(400).json({ error: 'You can rate after clearance is complete' })
  }

  db.prepare(
    `INSERT INTO feedback (case_id, rating, created_at) VALUES (?, ?, ?)
     ON CONFLICT(case_id) DO UPDATE SET rating = excluded.rating, created_at = excluded.created_at`
  ).run(req.user.caseId, rating, Date.now())
  res.json({ rating })
})

router.get('/mine', requireRole('Patient'), (req, res) => {
  const r = db.prepare('SELECT rating FROM feedback WHERE case_id = ?').get(req.user.caseId)
  res.json({ rating: r ? r.rating : 0 })
})

router.get('/summary', requireRole('Admin'), (_req, res) => {
  const r = db.prepare('SELECT AVG(rating) AS avg, COUNT(*) AS n FROM feedback').get()
  res.json({ avg: r.n ? r.avg : null, count: r.n })
})

module.exports = router