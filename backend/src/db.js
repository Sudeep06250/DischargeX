const Database = require('better-sqlite3')
const bcrypt = require('bcryptjs')
const path = require('path')
const fs = require('fs')

// OneDrive ke andar .db lock ho sakta hai. Dikkat aaye to .env mein DB_PATH=C:\dischargex-data\dischargex.db do
const file = process.env.DB_PATH || path.join(__dirname, '..', 'dischargex.db')
fs.mkdirSync(path.dirname(file), { recursive: true })

const db = new Database(file)
db.pragma('journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    login TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cases (
    id INTEGER PRIMARY KEY,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS beds (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    source TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS feedback (
    case_id INTEGER PRIMARY KEY,
    rating INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
`)

// Demo users (pehli baar). Admin ka password .env ke ADMIN_PASSWORD se bhi set ho sakta hai.
const SEED = [
  { role: 'Admin', login: 'admin@dischargex.com', password: process.env.ADMIN_PASSWORD || 'Admin@123', name: 'Admin' },
  { role: 'Doctor', login: 'DR001', password: 'doctor123', name: 'Dr. Mishra' },
  { role: 'Nurse', login: 'NS001', password: 'nurse123', name: 'Nurse Priya' },
  { role: 'Billing', login: 'BL001', password: 'billing123', name: 'Billing Desk' },
  { role: 'Pharmacy', login: 'PH001', password: 'pharmacy123', name: 'Pharmacy Desk' },
  { role: 'Transport', login: 'TR001', password: 'transport123', name: 'Transport Desk' },
]

if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
  const ins = db.prepare('INSERT INTO users (role, login, password_hash, name) VALUES (?, ?, ?, ?)')
  SEED.forEach((u) => ins.run(u.role, u.login.toLowerCase(), bcrypt.hashSync(u.password, 10), u.name))
  console.log('Demo users created')
}

// 16 beds aur 2 waiting patients (pehli baar)
if (db.prepare('SELECT COUNT(*) AS n FROM beds').get().n === 0) {
  db.transaction(() => {
    const bed = db.prepare('INSERT INTO beds (id, status) VALUES (?, ?)')
    for (let i = 0; i < 16; i++) {
      const id = `B-${String(i + 1).padStart(2, '0')}`
      bed.run(id, i === 3 ? 'cleaning' : i === 9 || i === 14 ? 'available' : 'occupied')
    }
    const q = db.prepare('INSERT INTO queue (name, source, created_at) VALUES (?, ?, ?)')
    q.run('Kavita Nayak', 'Emergency', Date.now())
    q.run('Mohan Sahoo', 'OPD admit', Date.now())
  })()
  console.log('Beds and queue created')
}

module.exports = db