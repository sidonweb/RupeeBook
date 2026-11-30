import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import config from '../config.js';

if (config.databasePath !== ':memory:') {
  fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
}

const db = new Database(config.databasePath);

db.pragma('journal_mode = WAL');
// SQLite ships with foreign keys off, per connection.
db.pragma('foreign_keys = ON');

export default db;
