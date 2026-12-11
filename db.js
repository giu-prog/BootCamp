const Database = require('better-sqlite3');     
const path = require('path');

const db = new Database(path.join(__dirname, 'hotel.sqlite'));
db.pragma('foreign_keys = ON');            //active la vérification des clés étrangères pour garantir l'intégrité référentielle dans la base de données

db.exec(`       
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'receptionist', 'housekeeping')),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

module.exports = { db };