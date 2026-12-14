const { db } = require('./db');

function createClient(fullName, email, phone, createdBy) {
  const result = db
    .prepare('INSERT INTO clients (full_name, email, phone, created_by) VALUES (?, ?, ?, ?)')
    .run(fullName.trim(), email, phone, createdBy);

  return { id: result.lastInsertRowid, fullName: fullName.trim(), email, phone };
}

function listClients(search) {
  const pattern = `%${search}%`;

  return db
    .prepare(
      `SELECT id, full_name, email, phone, created_at
       FROM clients
       WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ?
       ORDER BY full_name`
    )
    .all(pattern, pattern, pattern);
}

module.exports = { createClient, listClients };