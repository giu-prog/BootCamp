const STATUS_LABELS = {
  confirmed: 'Confirmée',
  checked_in: 'Arrivé',
  checked_out: 'Parti',
  cancelled: 'Annulée',
};

function formatDate(isoDate) {
  return isoDate.split('-').reverse().join('/');
}

function todayText() {
  return new Date().toLocaleDateString('sv-SE');
}

function tomorrowText() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString('sv-SE');
}

async function runAction(path, body, successText) {
  try {
    await api(path, 'PATCH', body);
    showMessage(successText, false);
  } catch (err) {
    showMessage(err.message);
  }
  await loadReservations();
}

function buildActions(reservation) {
  const cell = el('td');

  if (reservation.status === 'confirmed') {
    const checkInButton = el('button', 'Check-in');
    checkInButton.addEventListener('click', () =>
      runAction(`/reservations/${reservation.id}/check-in`, null, 'Check-in effectué')
    );

    const cancelButton = el('button', 'Annuler', 'danger');
    cancelButton.addEventListener('click', () => {
      const reason = window.prompt('Motif de l\'annulation :');
      if (reason === null) {
        return;
      }
      if (!reason.trim()) {
        showMessage('Le motif d\'annulation est obligatoire');
        return;
      }
      runAction(
        `/reservations/${reservation.id}/cancel`,
        { reason: reason.trim() },
        'Réservation annulée'
      );
    });

    cell.append(checkInButton, cancelButton);
  } else if (reservation.status === 'checked_in') {
    const checkOutButton = el('button', 'Check-out');
    checkOutButton.addEventListener('click', () =>
      runAction(`/reservations/${reservation.id}/check-out`, null, 'Check-out effectué')
    );
    cell.append(checkOutButton);
  } else {
    cell.textContent = '—';
  }

  return cell;
}

function renderReservations(reservations) {
  const body = document.getElementById('reservations-body');
  body.textContent = '';

  if (reservations.length === 0) {
    const row = el('tr');
    const cell = el('td', 'Aucune réservation.');
    cell.colSpan = 7;
    row.append(cell);
    body.append(row);
    return;
  }

  for (const reservation of reservations) {
    const row = el('tr');

    const statusCell = el('td');
    statusCell.append(
      el('span', STATUS_LABELS[reservation.status], `badge ${reservation.status}`)
    );

    row.append(
      el('td', reservation.client_name),
      el('td', reservation.room_number),
      el('td', formatDate(reservation.check_in_date)),
      el('td', formatDate(reservation.check_out_date)),
      el('td', reservation.guests),
      statusCell,
      buildActions(reservation)
    );
    body.append(row);
  }
}

async function loadReservations() {
  try {
    const data = await api('/reservations');
    renderReservations(data.reservations);
  } catch (err) {
    showMessage(err.message);
  }
}

function fillSelect(selectId, items, getLabel) {
  const select = document.getElementById(selectId);
  select.textContent = '';

  for (const item of items) {
    const option = el('option', getLabel(item));
    option.value = item.id;
    select.append(option);
  }
}

async function loadFormChoices() {
  try {
    const [clientsData, roomsData] = await Promise.all([api('/clients'), api('/rooms')]);
    fillSelect('client-select', clientsData.clients, (client) => client.full_name);
    fillSelect(
      'room-select',
      roomsData.rooms,
      (room) => `Chambre ${room.number} (${room.capacity} pers.)`
    );
  } catch (err) {
    showMessage(err.message);
  }
}

document.getElementById('reservation-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const fields = event.target.elements;

  if (!fields.client.value || !fields.room.value) {
    showMessage('Choisissez un client et une chambre (créez d\'abord le client si besoin)');
    return;
  }

  try {
    await api('/reservations', 'POST', {
      clientId: Number(fields.client.value),
      roomId: Number(fields.room.value),
      checkIn: fields.checkIn.value,
      checkOut: fields.checkOut.value,
      guests: Number(fields.guests.value),
    });
    showMessage('Réservation créée', false);
    await loadReservations();
  } catch (err) {
    showMessage(err.message);
  }
});

async function start() {
  const user = await initPage(['admin', 'receptionist']);
  if (!user) {
    return;
  }

  document.getElementById('checkIn').value = todayText();
  document.getElementById('checkOut').value = tomorrowText();

  await Promise.all([loadFormChoices(), loadReservations()]);
}

start();