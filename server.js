const express = require('express');
const session = require('express-session');
require('./db');
const { verifyCredentials } = require('./auth');

const app = express();
const PORT = 3000;

app.use(express.json());

app.use(
  session({
    name: 'sid',
    secret: 'change-moi-plus-tard',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Non connecté' });
  }
  next();
}

app.get('/', (req, res) => {
  res.send('Bonjour, le serveur de l\'hôtel fonctionne !');
});

app.post('/login', async (req, res) => {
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

app.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});