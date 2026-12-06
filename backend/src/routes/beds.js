const router = require('express').Router()
const db = require('../db')
const { auth, requireRole } = require('../auth')
const { emitBeds } = require('../services/realtime')

const STATUSES = ['occupied', 'cleaning', 'available']
const clean = (v, max = 60) => String(v ?? '').trim().slice(0, max)

const state = () => ({
  beds: db.prepare('SELECT id, status FROM beds ORDER BY id').all(),
  queue: db.prepare('SELECT id, name, source AS "from" FROM queue ORDER BY id').all(),
})

router.use(auth, requireRole('Admin', 'Nurse'))

router.get('/', (_req, res) => res.json(state()))

// Bed ka status badlo (discharge-pending UI khud cases se nikalta hai)
router.patch('/:id', (req, res) => {
  const status = req.body?.status
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' })
  const r = db.prepare('UPDATE beds SET status = ? WHERE id = ?').run(status, req.params.id)
  if (!r.changes) return res.status(404).json({ error: 'Bed not found' })
  emitBeds()
  res.json(state())
})

// Waiting queue mein naya patient
router.post('/queue', (req, res) => {
  const name = clean(req.body?.name)
  const source = clean(req.body?.from, 40)
  if (!name) return res.status(400).json({ error: 'Name is required' })
  if (db.prepare('SELECT COUNT(*) AS n FROM queue').get().n >= 50) {
    return res.status(400).json({ error: 'Queue is full' })
  }
  db.prepare('INSERT INTO queue (name, source, created_at) VALUES (?, ?, ?)').run(name, source || '-', Date.now())
  emitBeds()
  res.status(201).json(state())
})

router.delete('/queue/:id', (req, res) => {
  db.prepare('DELETE FROM queue WHERE id = ?').run(Number(req.params.id))
  emitBeds()
  res.json(state())
})

// Queue ke pehle patient ko is khali bed par assign karo
router.post('/assign', (req, res) => {
  const bedId = clean(req.body?.bedId, 10)
  const bed = db.prepare('SELECT * FROM beds WHERE id = ?').get(bedId)
  if (!bed) return res.status(404).json({ error: 'Bed not found' })
  if (bed.status !== 'available') return res.status(400).json({ error: 'Bed is not available' })

  const first = db.prepare('SELECT id FROM queue ORDER BY id LIMIT 1').get()
  if (!first) return res.status(400).json({ error: 'Queue is empty' })

  db.transaction(() => {
    db.prepare('UPDATE beds SET status = ? WHERE id = ?').run('occupied', bedId)
    db.prepare('DELETE FROM queue WHERE id = ?').run(first.id)
  })()
  emitBeds()
  res.json(state())
})

module.exports = router