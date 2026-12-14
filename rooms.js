const { db } = require('./db');

const ROOM_TYPES = ['single', 'double', 'suite'];
const ROOM_STATUSES = ['available', 'occupied', 'to_clean', 'maintenance'];

function createRoom(number, type, capacity, priceCents) {
  const result = db
    .prepare('INSERT INTO rooms (number, type, capacity, price_cents) VALUES (?, ?, ?, ?)')
    .run(number.trim(), type, capacity, priceCents);

  return { id: result.lastInsertRowid, number: number.trim(), type, capacity, priceCents, status: 'available' };
}

function listRooms() {
  return db
    .prepare('SELECT id, number, type, capacity, price_cents, status FROM rooms ORDER BY number')
    .all();
}

function listRoomsToClean() {
  return db
    .prepare("SELECT id, number FROM rooms WHERE status = 'to_clean' ORDER BY number")
    .all();
}

function getRoom(id) {
  return db.prepare('SELECT id, number, status FROM rooms WHERE id = ?').get(id);
}

function updateRoomStatus(id, status) {
  const result = db.prepare('UPDATE rooms SET status = ? WHERE id = ?').run(status, id);
  return result.changes === 1;
}

module.exports = {
  ROOM_TYPES,
  ROOM_STATUSES,
  createRoom,
  listRooms,
  listRoomsToClean,
  getRoom,
  updateRoomStatus,
};