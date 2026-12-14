const ROLE_LABELS = {
  admin: 'Administrateur',
  receptionist: 'Réceptionniste',
  housekeeping: 'Gouvernante',
};

const STAT_CARDS = [
  { key: 'occupancyRate', label: 'Taux d\'occupation', suffix: ' %' },
  { key: 'occupiedRooms', label: 'Chambres occupées' },
  { key: 'totalRooms', label: 'Chambres au total' },
  { key: 'arrivalsToday', label: 'Arrivées attendues aujourd\'hui' },
  { key: 'departuresToday', label: 'Départs attendus aujourd\'hui' },
  { key: 'upcomingReservations', label: 'Réservations à venir' },
  { key: 'totalClients', label: 'Clients enregistrés' },
];

function showStats(stats) {
  const container = document.getElementById('stats');
  container.textContent = '';

  for (const card of STAT_CARDS) {
    const box = document.createElement('div');
    box.className = 'stat';

    const value = document.createElement('div');
    value.className = 'stat-value';
    value.textContent = stats[card.key] + (card.suffix || '');

    const label = document.createElement('div');
    label.className = 'stat-label';
    label.textContent = card.label;

    box.append(value, label);
    container.append(box);
  }
}

async function init() {
  let me;
  try {
    me = await api('/me');
  } catch (err) {
    window.location.href = '/';
    return;
  }

  const user = me.user;
  document.getElementById('user-info').textContent =
    `${user.fullName} (${ROLE_LABELS[user.role]})`;
  document.getElementById('welcome').textContent = `Bonjour ${user.fullName}`;

  if (user.role === 'admin') {
    try {
      const data = await api('/admin/stats');
      showStats(data.stats);
      document.getElementById('stats-section').hidden = false;
    } catch (err) {
      document.getElementById('error').textContent = err.message;
    }
  } else {
    document.getElementById('other-section').hidden = false;
  }
}

document.getElementById('logout-button').addEventListener('click', async () => {
  await api('/logout', 'POST');
  window.location.href = '/';
});

init();