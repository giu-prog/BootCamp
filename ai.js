function aiError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

async function askModel(prompt) {
  if (process.env.AI_ENABLED !== 'true') {
    throw aiError('AI_DISABLED');
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    throw aiError('AI_NOT_CONFIGURED');
  }

  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 },
        }),
        signal: AbortSignal.timeout(30000),
      }
    );
  } catch (err) {
    console.error('Gemini injoignable :', err.message);
    throw aiError('AI_UNAVAILABLE');
  }

  if (response.status === 429) {
    throw aiError('AI_RATE_LIMIT');
  }
  if (!response.ok) {
    const details = await response.text();
    console.error(`Gemini a répondu ${response.status} :`, details.slice(0, 300));
    throw aiError('AI_UNAVAILABLE');
  }

  const data = await response.json();
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((part) => part.text || '').join('').trim();

  if (!text) {
    console.error('Gemini : réponse vide');
    throw aiError('AI_UNAVAILABLE');
  }

  return text;
}

module.exports = { askModel };