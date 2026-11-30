import db from './connection.js';
import { runMigrations } from './migrate.js';
import { seedSampleData } from './seed.js';

export function initializeDatabase({ seedOnEmpty }) {
  const applied = runMigrations(db);

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get();
  const seeded = seedOnEmpty && count === 0;
  if (seeded) seedSampleData(db);

  return { applied, seeded };
}
