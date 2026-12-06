require('dotenv').config()

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET missing or too short. Add a long random value to backend/.env')
  process.exit(1)
}

const express = require('express')
const http = require('http')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const db = require('./db')
const { initRealtime } = require('./services/realtime')

const PORT = process.env.PORT || 4000
const origin = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')

const app = express()
app.use(helmet())
app.use(cors({ origin }))
app.use(express.json({ limit: '1mb' }))
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 600, standardHeaders: true, legacyHeaders: false }))

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', require('./routes/auth'))
app.use('/api/cases', require('./routes/cases'))
app.use('/api/beds', require('./routes/beds'))
app.use('/api/feedback', require('./routes/feedback'))

app.use((_req, res) => res.status(404).json({ error: 'Not found' }))
app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Server error' })
})

const server = http.createServer(app)
initRealtime(server, origin)
server.listen(PORT, () => console.log(`DischargeX API running on http://localhost:${PORT}`))

// Band karte waqt database safely close ho
function shutdown() {
  server.close(() => {
    db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 3000)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)