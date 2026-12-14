const ROLE_LABELS = {
  admin: 'Administrateur',
  receptionist: 'Réceptionniste',
  housekeeping: 'Gouvernante',
};

const NAV_LINKS = [
  { href: '/dashboard.html', label: 'Tableau de bord', roles: ['admin', 'receptionist', 'housekeeping'] },
  { href: '/rooms.html', label: 'Chambres', roles: ['admin', 'receptionist', 'housekeeping'] },
  { href: '/clients.html', label: 'Clients', roles: ['admin', 'receptionist'] },
  { href: '/reservations.html', label: 'Réservations', roles: ['admin', 'receptionist'] },
  { href: '/users.html', label: 'Personnel', roles: ['admin'] },
  { href: '/audit.html', label: 'Journal', roles: ['admin'] },
];

function el(tag, text = '', className = '') {
  const element = document.createElement(tag);
  if (text !== '') {
    element.textContent = text;
  }
  if (className) {
    element.className = className;
  }
  return element;
}

function showMessage(text, isError = true) {
  const box = document.getElementById('message');
  box.textContent = text;
  box.className = isError ? 'message' : 'message ok';
}

async function initPage(allowedRoles) {
  let me;
  try {
    me = await api('/me');
  } catch (err) {
    window.location.href = '/';
    return null;
  }

  const user = me.user;
  if (!allowedRoles.includes(user.role)) {
    window.location.href = '/dashboard.html';
    return null;
  }

  document.getElementById('user-info').textContent =
    `${user.fullName} (${ROLE_LABELS[user.role]})`;

  const nav = document.getElementById('nav');
  for (const link of NAV_LINKS) {
    if (!link.roles.includes(user.role)) {
      continue;
    }
    const anchor = el('a', link.label);
    anchor.href = link.href;
    if (window.location.pathname === link.href) {
      anchor.className = 'active';
    }
    nav.append(anchor);
  }

  document.getElementById('logout-button').addEventListener('click', async () => {
    await api('/logout', 'POST');
    window.location.href = '/';
  });

  return user;
}