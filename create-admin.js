const { createUser } = require('./auth');

async function main() {
  const [email, fullName, password] = process.argv.slice(2);

  if (!email || !fullName || !password) {
    console.log('Usage : node create-admin.js email "Nom Complet" motdepasse');
    return;
  }

  if (password.length < 8) {
    console.log('Mot de passe trop court (8 caractères minimum).');
    return;
  }

  try {
    const user = await createUser(email, fullName, password, 'admin');
    console.log('Admin créé :', user);
  } catch (err) {
    console.log('Erreur :', err.message);
  }
}

main();