const { db } = require('./db');

function getStats() {
  const totalRooms = db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n;

  const occupiedRooms = db
    .prepare("SELECT COUNT(*) AS n FROM rooms WHERE status = 'occupied'")
    .get().n;

  const roomsByStatus = db
    .prepare('SELECT status, COUNT(*) AS n FROM rooms GROUP BY status')
    .all();

  const arrivalsToday = db
    .prepare(
      `SELECT COUNT(*) AS n FROM reservations
       WHERE check_in_date = date('now', 'localtime') AND status = 'confirmed'`
    )
    .get().n;

  const departuresToday = db
    .prepare(
      `SELECT COUNT(*) AS n FROM reservations
       WHERE check_out_date = date('now', 'localtime') AND status = 'checked_in'`
    )
    .get().n;

  const upcomingReservations = db
    .prepare(
      `SELECT COUNT(*) AS n FROM reservations
       WHERE status = 'confirmed' AND check_in_date >= date('now', 'localtime')`
    )
    .get().n;

  const totalClients = db.prepare('SELECT COUNT(*) AS n FROM clients').get().n;

  const occupancyRate = totalRooms === 0 ? 0 : Math.round((occupiedRooms / totalRooms) * 100);

  return {
    totalRooms,
    occupiedRooms,
    occupancyRate,
    roomsByStatus,
    arrivalsToday,
    departuresToday,
    upcomingReservations,
    totalClients,
  };
}

module.exports = { getStats };