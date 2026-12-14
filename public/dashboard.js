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
    const box = el('div', '', 'stat');
    box.append(
      el('div', stats[card.key] + (card.suffix || ''), 'stat-value'),
      el('div', card.label, 'stat-label')
    );
    container.append(box);
  }
}

async function start() {
  const user = await initPage(['admin', 'receptionist', 'housekeeping']);
  if (!user) {
    return;
  }

  document.getElementById('welcome').textContent = `Bonjour ${user.fullName}`;

  if (user.role === 'admin') {
    try {
      const data = await api('/admin/stats');
      showStats(data.stats);
      document.getElementById('stats-section').hidden = false;
    } catch (err) {
      showMessage(err.message);
    }
  } else {
    document.getElementById('other-section').hidden = false;
  }
}

start();