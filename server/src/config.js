import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readPort(value) {
  const port = Number(value ?? 4000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid PORT: ${value}`);
  }
  return port;
}

function resolveDatabasePath(value) {
  if (!value) return path.join(serverRoot, 'data', 'rupeebook.db');
  if (value === ':memory:') return value;
  return path.isAbsolute(value) ? value : path.resolve(serverRoot, value);
}

const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: readPort(process.env.PORT),
  databasePath: resolveDatabasePath(process.env.DATABASE_PATH),
  seedOnEmpty: (process.env.SEED_ON_EMPTY ?? 'true') === 'true',
};

export default config;
