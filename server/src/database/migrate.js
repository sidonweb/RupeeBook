import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

// Files are named NNN_description.sql and applied in order. PRAGMA user_version
// records the last applied number. 001 uses IF NOT EXISTS because databases
// created before migrations existed already have those tables at version 0.
function loadMigrations() {
  return fs
    .readdirSync(migrationsDir)
    .filter((file) => /^\d{3}_.+\.sql$/.test(file))
    .sort()
    .map((file) => ({
      version: Number(file.slice(0, 3)),
      file,
      sql: fs.readFileSync(path.join(migrationsDir, file), 'utf8'),
    }));
}

export function runMigrations(db) {
  const currentVersion = db.pragma('user_version', { simple: true });
  const pending = loadMigrations().filter((m) => m.version > currentVersion);
  if (pending.length === 0) return [];

  // Table rebuilds need foreign keys off, and the pragma is ignored inside a transaction.
  db.pragma('foreign_keys = OFF');
  try {
    for (const migration of pending) {
      db.transaction(() => {
        db.exec(migration.sql);
        const violations = db.pragma('foreign_key_check');
        if (violations.length > 0) {
          throw new Error(`${migration.file} left ${violations.length} foreign key violation(s)`);
        }
        db.pragma(`user_version = ${migration.version}`);
      })();
    }
  } finally {
    db.pragma('foreign_keys = ON');
  }

  return pending.map((m) => m.file);
}
