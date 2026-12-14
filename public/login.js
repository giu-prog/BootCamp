const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const message = document.getElementById('message');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';

  try {
    await api('/login', 'POST', {
      email: emailInput.value,
      password: passwordInput.value,
    });
    window.location.href = '/dashboard.html';
  } catch (err) {
    message.textContent = err.message;
  }
});

api('/me')
  .then(() => {
    window.location.href = '/dashboard.html';
  })
  .catch(() => {});