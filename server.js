const express = require('express');
require('./db');
const app = express();
const PORT = 3000;

app.get('/', (req, res) => {
  res.send('Bonjour, le serveur de l\'hôtel fonctionne !');
});

app.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});