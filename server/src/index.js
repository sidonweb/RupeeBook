import config from './config.js';
import db from './database/connection.js';
import { initializeDatabase } from './database/initialize.js';
import { createApp } from './app.js';

const { applied, seeded } = initializeDatabase({ seedOnEmpty: config.seedOnEmpty });
if (applied.length > 0) console.log(`Applied migrations: ${applied.join(', ')}`);
if (seeded) console.log('Empty database: loaded the sample kirana store data');

const server = createApp().listen(config.port, () => {
  console.log(`RupeeBook API listening on http://localhost:${config.port} (${config.env})`);
  console.log(`Database: ${config.databasePath}`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
