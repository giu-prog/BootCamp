const searchInput = document.getElementById('search');

function renderClients(clients) {
  const body = document.getElementById('clients-body');
  body.textContent = '';

  if (clients.length === 0) {
    const row = el('tr');
    const cell = el('td', 'Aucun client trouvé.');
    cell.colSpan = 4;
    row.append(cell);
    body.append(row);
    return;
  }

  for (const client of clients) {
    const row = el('tr');
    row.append(
      el('td', client.full_name),
      el('td', client.email || '—'),
      el('td', client.phone || '—'),
      el('td', client.created_at.slice(0, 10))
    );
    body.append(row);
  }
}

async function loadClients() {
  const search = searchInput.value.trim();
  try {
    const data = await api(`/clients?search=${encodeURIComponent(search)}`);
    renderClients(data.clients);
  } catch (err) {
    showMessage(err.message);
  }
}

searchInput.addEventListener('input', loadClients);

document.getElementById('client-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const fields = form.elements;

  try {
    await api('/clients', 'POST', {
      fullName: fields.fullName.value,
      email: fields.email.value,
      phone: fields.phone.value,
    });
    form.reset();
    showMessage('Client créé', false);
    await loadClients();
  } catch (err) {
    showMessage(err.message);
  }
});

async function start() {
  const user = await initPage(['admin', 'receptionist']);
  if (!user) {
    return;
  }
  await loadClients();
}

start();