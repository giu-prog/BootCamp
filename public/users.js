let currentUser = null;

function buildAction(user) {
  const cell = el('td');

  if (user.id === currentUser.id) {
    cell.textContent = '(vous)';
    return cell;
  }

  const isActive = user.is_active === 1;
  const button = el('button', isActive ? 'Désactiver' : 'Réactiver', isActive ? 'danger' : '');

  button.addEventListener('click', async () => {
    if (isActive && !window.confirm(`Désactiver le compte de ${user.full_name} ?`)) {
      return;
    }
    try {
      const data = await api(`/admin/users/${user.id}/active`, 'PATCH', { isActive: !isActive });
      showMessage(data.message, false);
    } catch (err) {
      showMessage(err.message);
    }
    await loadUsers();
  });

  cell.append(button);
  return cell;
}

function renderUsers(users) {
  const body = document.getElementById('users-body');
  body.textContent = '';

  for (const user of users) {
    const isActive = user.is_active === 1;

    const statusCell = el('td');
    statusCell.append(
      el('span', isActive ? 'Actif' : 'Désactivé', isActive ? 'badge active' : 'badge inactive')
    );

    const row = el('tr');
    row.append(
      el('td', user.full_name),
      el('td', user.email),
      el('td', ROLE_LABELS[user.role]),
      statusCell,
      el('td', user.created_at.slice(0, 10)),
      buildAction(user)
    );
    body.append(row);
  }
}

async function loadUsers() {
  try {
    const data = await api('/admin/users');
    renderUsers(data.users);
  } catch (err) {
    showMessage(err.message);
  }
}

document.getElementById('user-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const fields = form.elements;

  try {
    await api('/admin/users', 'POST', {
      fullName: fields.fullName.value,
      email: fields.email.value,
      password: fields.password.value,
      role: fields.role.value,
    });
    form.reset();
    showMessage('Compte créé', false);
    await loadUsers();
  } catch (err) {
    showMessage(err.message);
  }
});

async function start() {
  currentUser = await initPage(['admin']);
  if (!currentUser) {
    return;
  }
  await loadUsers();
}

start();