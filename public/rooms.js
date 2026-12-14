const TYPE_LABELS = { single: 'Simple', double: 'Double', suite: 'Suite' };

const STATUS_LABELS = {
  available: 'Disponible',
  occupied: 'Occupée',
  to_clean: 'À nettoyer',
  maintenance: 'En maintenance',
};

const MANUAL_STATUSES = ['available', 'to_clean', 'maintenance'];

function formatPrice(cents) {
  return (cents / 100).toLocaleString('fr-BE', { style: 'currency', currency: 'EUR' });
}

function buildStatusSelect(room) {
  const select = el('select');

  for (const status of MANUAL_STATUSES) {
    const option = el('option', STATUS_LABELS[status]);
    option.value = status;
    option.selected = status === room.status;
    select.append(option);
  }

  select.addEventListener('change', async () => {
    try {
      await api(`/rooms/${room.id}/status`, 'PATCH', { status: select.value });
      showMessage(`Chambre ${room.number} mise à jour`, false);
    } catch (err) {
      showMessage(err.message);
    }
    await loadRooms();
  });

  return select;
}

function renderRooms(rooms) {
  const body = document.getElementById('rooms-body');
  body.textContent = '';

  for (const room of rooms) {
    const row = el('tr');
    row.append(
      el('td', room.number),
      el('td', TYPE_LABELS[room.type]),
      el('td', room.capacity),
      el('td', formatPrice(room.price_cents))
    );

    const statusCell = el('td');
    if (room.status === 'occupied') {
      statusCell.append(el('span', STATUS_LABELS.occupied, 'badge'));
    } else {
      statusCell.append(buildStatusSelect(room));
    }
    row.append(statusCell);

    body.append(row);
  }
}

async function loadRooms() {
  try {
    const data = await api('/rooms');
    renderRooms(data.rooms);
  } catch (err) {
    showMessage(err.message);
  }
}

async function loadCleaningList() {
  const list = document.getElementById('clean-list');

  try {
    const data = await api('/housekeeping/rooms');
    list.textContent = '';

    if (data.rooms.length === 0) {
      list.append(el('p', 'Aucune chambre à nettoyer pour le moment.'));
      return;
    }

    for (const room of data.rooms) {
      const item = el('div', '', 'clean-item');
      const button = el('button', 'Marquer propre');

      button.addEventListener('click', async () => {
        try {
          await api(`/rooms/${room.id}/status`, 'PATCH', { status: 'available' });
          showMessage(`Chambre ${room.number} marquée propre`, false);
        } catch (err) {
          showMessage(err.message);
        }
        await loadCleaningList();
      });

      item.append(el('strong', `Chambre ${room.number}`), button);
      list.append(item);
    }
  } catch (err) {
    showMessage(err.message);
  }
}

document.getElementById('room-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const fields = form.elements;

  try {
    await api('/rooms', 'POST', {
      number: fields.number.value,
      type: fields.type.value,
      capacity: Number(fields.capacity.value),
      priceCents: Math.round(Number(fields.price.value) * 100),
    });
    form.reset();
    showMessage('Chambre créée', false);
    await loadRooms();
  } catch (err) {
    showMessage(err.message);
  }
});

async function start() {
  const user = await initPage(['admin', 'receptionist', 'housekeeping']);
  if (!user) {
    return;
  }

  if (user.role === 'housekeeping') {
    document.getElementById('cleaning-section').hidden = false;
    await loadCleaningList();
  } else {
    document.getElementById('rooms-section').hidden = false;
    if (user.role === 'admin') {
      document.getElementById('room-form-section').hidden = false;
    }
    await loadRooms();
  }
}

start();