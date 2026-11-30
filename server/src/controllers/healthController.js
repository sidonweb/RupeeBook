import db from '../database/connection.js';

export function checkHealth(req, res) {
  db.prepare('SELECT 1').get();
  res.json({ data: { status: 'ok', database: 'ok', time: new Date().toISOString() } });
}
