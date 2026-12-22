const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { askModel } = require('./ai');
const { getBriefingFacts, buildBriefingPrompt } = require('./briefing');

const router = express.Router();

router.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    message: { error: 'Trop de demandes IA, patientez une minute' },
  })
);

const ERRORS = {
  AI_DISABLED: [503, 'L\'assistant IA est désactivé'],
  AI_NOT_CONFIGURED: [503, 'L\'assistant IA n\'est pas configuré (clé ou modèle manquant)'],
  AI_RATE_LIMIT: [429, 'Quota IA atteint, réessayez dans une minute'],
  AI_UNAVAILABLE: [502, 'Assistant IA indisponible pour le moment'],
};

router.post('/briefing', async (req, res) => {
  try {
    const facts = getBriefingFacts();
    const briefing = await askModel(buildBriefingPrompt(facts));
    res.json({ briefing });
  } catch (err) {
    if (!ERRORS[err.code]) {
      console.error(err);
    }
    const [status, message] = ERRORS[err.code] ?? [500, 'Erreur serveur'];
    res.status(status).json({ error: message });
  }
});

module.exports = router;