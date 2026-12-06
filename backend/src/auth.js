const jwt = require('jsonwebtoken')

const SECRET = process.env.JWT_SECRET

const sign = (payload) => jwt.sign(payload, SECRET, { expiresIn: '8h' })
const verify = (token) => jwt.verify(token, SECRET)

function auth(req, res, next) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Login required' })
  try {
    req.user = verify(token)
    next()
  } catch {
    res.status(401).json({ error: 'Session expired' })
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed for your role' })

module.exports = { sign, verify, auth, requireRole }