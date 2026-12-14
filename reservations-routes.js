const express = require('express');
const {
  isValidDate,
  createReservation,
  listReservations,
  cancelReservation,
  checkInReservation,
  checkOutReservation,
} = require('./reservations');

const router = express.Router();

const ERRORS = {
  CLIENT_NOT_FOUND: [404, 'Client introuvable'],
  ROOM_NOT_FOUND: [404, 'Chambre introuvable'],
  OVER_CAPACITY: [400, 'Trop de personnes pour cette chambre'],
  ROOM_TAKEN: [409, 'Chambre déjà réservée sur ces dates'],
  RESERVATION_NOT_FOUND: [404, 'Réservation introuvable'],
  BAD_STATUS: [409, 'Le statut de la réservation ne permet pas cette action'],
  TOO_EARLY: [409, 'Trop tôt : la date d\'arrivée n\'est pas encore là'],
  STAY_OVER: [409, 'Le séjour est déjà terminé'],
  ROOM_NOT_READY: [409, 'La chambre n\'est pas disponible (occupée, à nettoyer ou en maintenance)'],
};

function sendError(res, code) {
  const [status, message] = ERRORS[code];
  return res.status(status).json({ error: message });
}

router.get('/', (req, res) => {
  res.json({ reservations: listReservations() });
});

router.post('/', (req, res) => {
  const { clientId, roomId, checkIn, checkOut, guests } = req.body ?? {};

  if (!Number.isInteger(clientId) || !Number.isInteger(roomId)) {
    return res.status(400).json({ error: 'clientId et roomId requis (nombres entiers)' });
  }
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) {
    return res.status(400).json({ error: 'Dates invalides (format AAAA-MM-JJ)' });
  }
  if (checkOut <= checkIn) {
    return res.status(400).json({ error: 'Le départ doit être après l\'arrivée' });
  }
  if (!Number.isInteger(guests) || guests < 1) {
    return res.status(400).json({ error: 'Nombre de personnes invalide' });
  }

  const result = createReservation(clientId, roomId, checkIn, checkOut, guests, req.session.user.id);

  if (result.error) {
    return sendError(res, result.error);
  }

  res.status(201).json({ message: 'Réservation créée', reservation: result.reservation });
});

router.patch('/:id/cancel', (req, res) => {
  const id = Number(req.params.id);
  const { reason } = req.body ?? {};

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Identifiant invalide' });
  }
  if (typeof reason !== 'string' || !reason.trim()) {
    return res.status(400).json({ error: 'Motif d\'annulation requis' });
  }

  if (!cancelReservation(id, reason.trim())) {
    return res.status(409).json({ error: 'Réservation introuvable ou déjà annulée/commencée' });
  }

  res.json({ message: 'Réservation annulée' });
});

router.patch('/:id/check-in', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Identifiant invalide' });
  }

  const result = checkInReservation(id);
  if (result.error) {
    return sendError(res, result.error);
  }

  res.json({ message: 'Check-in effectué' });
});

router.patch('/:id/check-out', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Identifiant invalide' });
  }

  const result = checkOutReservation(id);
  if (result.error) {
    return sendError(res, result.error);
  }

  res.json({ message: 'Check-out effectué' });
});

module.exports = router;