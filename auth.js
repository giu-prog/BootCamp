const argon2 = require('argon2');
const { db } = require('./db');

async function createUser(email, fullName, plainPassword, role) {
  const passwordHash = await argon2.hash(plainPassword);

  const result = db
    .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(email.trim(), fullName.trim(), passwordHash, role);

  return { id: result.lastInsertRowid, email: email.trim(), fullName: fullName.trim(), role };
}

async function verifyCredentials(email, plainPassword) {
  const user = db
    .prepare('SELECT id, email, full_name, password_hash, role, is_active FROM users WHERE email = ?')
    .get(email.trim());

  if (!user || user.is_active !== 1) {
    return null;
  }

  const isValid = await argon2.verify(user.password_hash, plainPassword);
  if (!isValid) {
    return null;
  }

  return { id: user.id, email: user.email, fullName: user.full_name, role: user.role };
}

function listUsers() {
  return db
    .prepare('SELECT id, email, full_name, role, is_active, created_at FROM users ORDER BY id')
    .all();
}

function getUserById(id) {
  return db
    .prepare('SELECT id, email, full_name, role, is_active FROM users WHERE id = ?')
    .get(id);
}

function setUserActive(id, isActive) {
  const result = db
    .prepare('UPDATE users SET is_active = ? WHERE id = ?')
    .run(isActive ? 1 : 0, id);
  return result.changes === 1;
}

module.exports = { createUser, verifyCredentials, listUsers, getUserById, setUserActive };