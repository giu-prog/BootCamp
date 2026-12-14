const { db } = require('./db');

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function createReservation(clientId, roomId, checkIn, checkOut, guests, createdBy) {
  const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(clientId);
  if (!client) {
    return { error: 'CLIENT_NOT_FOUND' };
  }

  const room = db.prepare('SELECT id, capacity FROM rooms WHERE id = ?').get(roomId);
  if (!room) {
    return { error: 'ROOM_NOT_FOUND' };
  }
  if (guests > room.capacity) {
    return { error: 'OVER_CAPACITY' };
  }

  const conflict = db
    .prepare(
      `SELECT id FROM reservations
       WHERE room_id = ?
         AND status IN ('confirmed', 'checked_in')
         AND check_in_date < ?
         AND check_out_date > ?
       LIMIT 1`
    )
    .get(roomId, checkOut, checkIn);
  if (conflict) {
    return { error: 'ROOM_TAKEN' };
  }

  const result = db
    .prepare(
      `INSERT INTO reservations (client_id, room_id, check_in_date, check_out_date, guests, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(clientId, roomId, checkIn, checkOut, guests, createdBy);

  return {
    reservation: {
      id: result.lastInsertRowid,
      clientId,
      roomId,
      checkIn,
      checkOut,
      guests,
      status: 'confirmed',
    },
  };
}

function listReservations() {
  return db
    .prepare(
      `SELECT r.id, r.check_in_date, r.check_out_date, r.guests, r.status,
              c.full_name AS client_name, rm.number AS room_number
       FROM reservations r
       JOIN clients c ON c.id = r.client_id
       JOIN rooms rm ON rm.id = r.room_id
       ORDER BY r.check_in_date`
    )
    .all();
}

function cancelReservation(id, reason) {
  const result = db
    .prepare(
      `UPDATE reservations SET status = 'cancelled', cancel_reason = ?
       WHERE id = ? AND status = 'confirmed'`
    )
    .run(reason, id);
  return result.changes === 1;
}

function todayLocal() {
  return new Date().toLocaleDateString('sv-SE');
}

const checkInReservation = db.transaction((id) => {
  const reservation = db
    .prepare('SELECT id, room_id, check_in_date, check_out_date, status FROM reservations WHERE id = ?')
    .get(id);
  if (!reservation) {
    return { error: 'RESERVATION_NOT_FOUND' };
  }
  if (reservation.status !== 'confirmed') {
    return { error: 'BAD_STATUS' };
  }

  const today = todayLocal();
  if (today < reservation.check_in_date) {
    return { error: 'TOO_EARLY' };
  }
  if (today >= reservation.check_out_date) {
    return { error: 'STAY_OVER' };
  }

  const room = db.prepare('SELECT status FROM rooms WHERE id = ?').get(reservation.room_id);
  if (room.status !== 'available') {
    return { error: 'ROOM_NOT_READY' };
  }

  db.prepare("UPDATE reservations SET status = 'checked_in' WHERE id = ?").run(id);
  db.prepare("UPDATE rooms SET status = 'occupied' WHERE id = ?").run(reservation.room_id);
  return { ok: true };
});

const checkOutReservation = db.transaction((id) => {
  const reservation = db
    .prepare('SELECT id, room_id, status FROM reservations WHERE id = ?')
    .get(id);
  if (!reservation) {
    return { error: 'RESERVATION_NOT_FOUND' };
  }
  if (reservation.status !== 'checked_in') {
    return { error: 'BAD_STATUS' };
  }

  db.prepare("UPDATE reservations SET status = 'checked_out' WHERE id = ?").run(id);
  db.prepare("UPDATE rooms SET status = 'to_clean' WHERE id = ?").run(reservation.room_id);
  return { ok: true };
});
module.exports = {
  isValidDate,
  createReservation,
  listReservations,
  cancelReservation,
  checkInReservation,
  checkOutReservation,
};