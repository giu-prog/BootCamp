const { db } = require('./db');

const insertLog = db.prepare(
  'INSERT INTO audit_log (user_id, method, path, status_code) VALUES (?, ?, ?, ?)'
);

function auditMiddleware(req, res, next) {
  const userBefore = req.session?.user?.id ?? null;

  res.on('finish', () => {
    if (req.method === 'GET' || res.statusCode >= 400) {
      return;
    }
    try {
      const userId = req.session?.user?.id ?? userBefore;
      insertLog.run(userId, req.method, req.originalUrl, res.statusCode);
    } catch (err) {
      console.error('Erreur journal d\'activité :', err.message);
    }
  });

  next();
}

function listAuditLog(limit) {
  return db
    .prepare(
      `SELECT a.id, a.created_at, a.method, a.path, a.status_code, u.full_name AS user_name
       FROM audit_log a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.id DESC
       LIMIT ?`
    )
    .all(limit);
}

module.exports = { auditMiddleware, listAuditLog };