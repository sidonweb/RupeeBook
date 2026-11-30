import fs from 'node:fs';
import config from '../config.js';

if (config.databasePath === ':memory:') {
  console.log('In-memory database, nothing to reset.');
  process.exit(0);
}

for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(config.databasePath + suffix, { force: true });
}

// Imported after the files are gone, because opening the connection recreates the file.
const { initializeDatabase } = await import('./initialize.js');
initializeDatabase({ seedOnEmpty: true });
console.log(`Database reset with sample data at ${config.databasePath}`);
