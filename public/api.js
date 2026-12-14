async function api(path, method = 'GET', body = null) {
  const options = { method, headers: {} };

  if (body !== null) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(path, options);

  let data = {};
  try {
    data = await response.json();
  } catch (e) {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(data.error || 'Erreur inconnue');
    error.status = response.status;
    throw error;
  }

  return data;
}