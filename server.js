require('dotenv').config();

if (!process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET manquant : crée le fichier .env (voir étape 10).');
  process.exit(1);
}

const path = require('path');
const express = require('express');
const session = require('express-session');
const { rateLimit } = require('express-rate-limit');
require('./db');
const {
  createUser,
  verifyCredentials,
  listUsers,
  getUserById,
  setUserActive,
} = require('./auth');
const {
  ROOM_TYPES,
  ROOM_STATUSES,
  createRoom,
  listRooms,
  listRoomsToClean,
  getRoom,
  updateRoomStatus,
} = require('./rooms');
const { createClient, listClients } = require('./clients');
const reservationsRouter = require('./reservations-routes');
const aiRouter = require('./ai-routes');
const { auditMiddleware, listAuditLog } = require('./audit');
const { getStats } = require('./stats');

const app = express();
const PORT = 3000;
const ROLES = ['admin', 'receptionist', 'housekeeping'];

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    name: 'sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

app.use((req, res, next) => {
  const sessionUser = req.session.user;
  if (!sessionUser || ['/login', '/logout'].includes(req.path)) {
    return next();
  }

  const current = getUserById(sessionUser.id);
  if (!current || current.is_active !== 1) {
    return req.session.destroy(() => {
      res.clearCookie('sid');
      res.status(401).json({ error: 'Compte désactivé ou introuvable' });
    });
  }

  req.session.user = {
    id: current.id,
    email: current.email,
    fullName: current.full_name,
    role: current.role,
  };
  next();
});

app.use(auditMiddleware);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Trop de tentatives échouées, réessayez dans 15 minutes' },
});

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Non connecté' });
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Non connecté' });
    }
    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).json({ error: 'Accès refusé pour votre rôle' });
    }
    next();
  };
}

function optionalText(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

app.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  try {
    const user = await verifyCredentials(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({ error: 'Erreur de session' });
      }
      req.session.user = user;
      res.json({ message: 'Connexion réussie', user });
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('sid');
    res.json({ message: 'Déconnecté' });
  });
});

app.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.session.user });
});

app.get('/reception', requireRole('admin', 'receptionist'), (req, res) => {
  res.json({ message: 'Espace réception', user: req.session.user });
});

app.get('/admin/users', requireRole('admin'), (req, res) => {
  res.json({ users: listUsers() });
});

app.post('/admin/users', requireRole('admin'), async (req, res) => {
  const { email, fullName, password, role } = req.body ?? {};

  if (
    typeof email !== 'string' || typeof fullName !== 'string' ||
    typeof password !== 'string' || typeof role !== 'string' ||
    !email.trim() || !fullName.trim()
  ) {
    return res.status(400).json({ error: 'Email, nom, mot de passe et rôle requis' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Mot de passe trop court (8 caractères minimum)' });
  }
  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: 'Rôle invalide' });
  }

  try {
    const user = await createUser(email, fullName, password, role);
    res.status(201).json({ message: 'Compte créé', user });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.patch('/admin/users/:id/active', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const { isActive } = req.body ?? {};

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Identifiant invalide' });
  }
  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive doit être true ou false' });
  }
  if (id === req.session.user.id) {
    return res.status(400).json({ error: 'Vous ne pouvez pas modifier votre propre compte' });
  }
  if (!setUserActive(id, isActive)) {
    return res.status(404).json({ error: 'Utilisateur introuvable' });
  }

  res.json({ message: isActive ? 'Compte réactivé' : 'Compte désactivé' });
});

app.get('/admin/audit', requireRole('admin'), (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  res.json({ log: listAuditLog(limit) });
});

app.get('/admin/stats', requireRole('admin'), (req, res) => {
  res.json({ stats: getStats() });
});

app.get('/rooms', requireRole('admin', 'receptionist'), (req, res) => {
  res.json({ rooms: listRooms() });
});

app.post('/rooms', requireRole('admin'), (req, res) => {
  const { number, type, capacity, priceCents } = req.body ?? {};

  if (typeof number !== 'string' || !number.trim()) {
    return res.status(400).json({ error: 'Numéro de chambre requis' });
  }
  if (!ROOM_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Type invalide (single, double ou suite)' });
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    return res.status(400).json({ error: 'Capacité invalide (entier, 1 minimum)' });
  }
  if (!Number.isInteger(priceCents) || priceCents < 0) {
    return res.status(400).json({ error: 'Prix invalide (entier en centimes)' });
  }

  try {
    const room = createRoom(number, type, capacity, priceCents);
    res.status(201).json({ message: 'Chambre créée', room });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Ce numéro de chambre existe déjà' });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.get('/housekeeping/rooms', requireRole('admin', 'housekeeping'), (req, res) => {
  res.json({ rooms: listRoomsToClean() });
});

app.patch(
  '/rooms/:id/status',
  requireRole('admin', 'receptionist', 'housekeeping'),
  (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body ?? {};

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Identifiant invalide' });
    }
    if (!ROOM_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const room = getRoom(id);
    if (!room) {
      return res.status(404).json({ error: 'Chambre introuvable' });
    }

    if (req.session.user.role === 'housekeeping') {
      if (room.status !== 'to_clean' || status !== 'available') {
        return res.status(403).json({
          error: 'Vous pouvez seulement marquer une chambre à nettoyer comme propre',
        });
      }
    }

    updateRoomStatus(id, status);
    res.json({ message: 'Statut mis à jour', room: { id, number: room.number, status } });
  }
);

app.get('/clients', requireRole('admin', 'receptionist'), (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  res.json({ clients: listClients(search) });
});

app.post('/clients', requireRole('admin', 'receptionist'), (req, res) => {
  const { fullName, email, phone } = req.body ?? {};

  if (typeof fullName !== 'string' || !fullName.trim()) {
    return res.status(400).json({ error: 'Nom du client requis' });
  }

  const cleanEmail = optionalText(email);
  const cleanPhone = optionalText(phone);

  if (cleanEmail && !cleanEmail.includes('@')) {
    return res.status(400).json({ error: 'Email invalide' });
  }

  try {
    const client = createClient(fullName, cleanEmail, cleanPhone, req.session.user.id);
    res.status(201).json({ message: 'Client créé', client });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.use('/reservations', requireRole('admin', 'receptionist'), reservationsRouter);
app.use('/ai', requireRole('admin', 'receptionist'), aiRouter);

app.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});