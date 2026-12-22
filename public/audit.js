const ACTION_RULES = [
  { method: 'POST', pattern: /^\/login$/, text: 'Connexion' },
  { method: 'POST', pattern: /^\/logout$/, text: 'Déconnexion' },
  { method: 'POST', pattern: /^\/clients$/, text: 'Création d\'un client' },
  { method: 'POST', pattern: /^\/rooms$/, text: 'Création d\'une chambre' },
  { method: 'PATCH', pattern: /^\/rooms\/\d+\/status$/, text: 'Changement de statut d\'une chambre' },
  { method: 'POST', pattern: /^\/reservations$/, text: 'Création d\'une réservation' },
  { method: 'PATCH', pattern: /^\/reservations\/\d+\/check-in$/, text: 'Check-in' },
  { method: 'PATCH', pattern: /^\/reservations\/\d+\/check-out$/, text: 'Check-out' },
  { method: 'PATCH', pattern: /^\/reservations\/\d+\/cancel$/, text: 'Annulation d\'une réservation' },
  { method: 'POST', pattern: /^\/admin\/users$/, text: 'Création d\'un compte' },
  { method: 'PATCH', pattern: /^\/admin\/users\/\d+\/active$/, text: 'Activation ou désactivation d\'un compte' },
  { method: 'POST', pattern: /^\/ai\/briefing$/, text: 'Briefing IA généré' },
];

function describeAction(method, path) {
  for (const rule of ACTION_RULES) {
    if (rule.method === method && rule.pattern.test(path)) {
      return rule.text;
    }
  }
  return `${method} ${path}`;
}

function formatDateTime(utcText) {
  const date = new Date(utcText.replace(' ', 'T') + 'Z');
  return date.toLocaleString('fr-BE');
}

function renderLog(entries) {
  const body = document.getElementById('audit-body');
  body.textContent = '';

  if (entries.length === 0) {
    const row = el('tr');
    const cell = el('td', 'Aucune activité enregistrée.');
    cell.colSpan = 4;
    row.append(cell);
    body.append(row);
    return;
  }

  for (const entry of entries) {
    const row = el('tr');
    row.append(
      el('td', formatDateTime(entry.created_at)),
      el('td', entry.user_name || '—'),
      el('td', describeAction(entry.method, entry.path)),
      el('td', `${entry.method} ${entry.path}`)
    );
    body.append(row);
  }
}

async function loadLog() {
  const limit = document.getElementById('limit').value;
  try {
    const data = await api(`/admin/audit?limit=${limit}`);
    renderLog(data.log);
  } catch (err) {
    showMessage(err.message);
  }
}

document.getElementById('limit').addEventListener('change', loadLog);

async function start() {
  const user = await initPage(['admin']);
  if (!user) {
    return;
  }
  await loadLog();
}

start();