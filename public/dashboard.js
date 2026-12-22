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

function setupBriefing() {
  const button = document.getElementById('briefing-button');
  const result = document.getElementById('briefing-result');

  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Génération en cours...';
    result.textContent = '';
    showMessage('');

    try {
      const data = await api('/ai/briefing', 'POST');
      result.textContent = data.briefing;
    } catch (err) {
      showMessage(err.message);
    } finally {
      button.disabled = false;
      button.textContent = 'Générer le briefing';
    }
  });

  document.getElementById('briefing-section').hidden = false;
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

  if (user.role === 'admin' || user.role === 'receptionist') {
    setupBriefing();
  }
}

start();