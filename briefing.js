const { db } = require('./db');

function roomNumbers(sql) {
  return db.prepare(sql).all().map((row) => row.number);
}

function getBriefingFacts() {
  const arrivalsToday = roomNumbers(`
    SELECT rm.number FROM reservations r
    JOIN rooms rm ON rm.id = r.room_id
    WHERE r.check_in_date = date('now', 'localtime') AND r.status = 'confirmed'
    ORDER BY rm.number
  `);

  const departuresToday = roomNumbers(`
    SELECT rm.number FROM reservations r
    JOIN rooms rm ON rm.id = r.room_id
    WHERE r.check_out_date = date('now', 'localtime') AND r.status = 'checked_in'
    ORDER BY rm.number
  `);

  const roomsToClean = roomNumbers(
    "SELECT number FROM rooms WHERE status = 'to_clean' ORDER BY number"
  );
  const roomsInMaintenance = roomNumbers(
    "SELECT number FROM rooms WHERE status = 'maintenance' ORDER BY number"
  );

  const totalRooms = db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n;
  const occupiedRooms = db
    .prepare("SELECT COUNT(*) AS n FROM rooms WHERE status = 'occupied'")
    .get().n;
  const arrivalsTomorrow = db
    .prepare(
      `SELECT COUNT(*) AS n FROM reservations
       WHERE check_in_date = date('now', 'localtime', '+1 day') AND status = 'confirmed'`
    )
    .get().n;

  return {
    date: new Date().toLocaleDateString('fr-BE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    totalRooms,
    occupiedRooms,
    occupancyRatePercent: totalRooms === 0 ? 0 : Math.round((occupiedRooms / totalRooms) * 100),
    arrivalsStillExpectedToday: { count: arrivalsToday.length, rooms: arrivalsToday },
    departuresStillExpectedToday: { count: departuresToday.length, rooms: departuresToday },
    roomsToClean,
    roomsInMaintenance,
    arrivalsTomorrow,
  };
}

function buildBriefingPrompt(facts) {
  return `Tu es l'assistant d'un petit hôtel. Rédige, en français, le briefing du jour pour l'équipe à partir des faits ci-dessous.

Règles :
- 120 mots maximum, ton clair et professionnel.
- Texte brut uniquement : pas de markdown, pas d'astérisques, pas de dièses. Pour les listes, utilise des lignes qui commencent par "- ".
- Utilise uniquement ces faits. N'invente rien (aucun nom, aucun chiffre absent des faits).
- Si une rubrique est vide, dis-le en quelques mots.

Faits (JSON) :
${JSON.stringify(facts, null, 2)}`;
}

module.exports = { getBriefingFacts, buildBriefingPrompt };