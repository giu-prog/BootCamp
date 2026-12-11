const argon2 = require('argon2');
const { db } = require('./db');

async function createUser(email, fullName, plainPassword, role) {
  const passwordHash = await argon2.hash(plainPassword);

  const result = db
    .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(email.trim(), fullName.trim(), passwordHash, role);

  return { id: result.lastInsertRowid, email: email.trim(), fullName: fullName.trim(), role };
}

module.exports = { createUser };