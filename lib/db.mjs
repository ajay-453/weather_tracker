import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

// Load DATABASE_URL from process.env, falling back to a local .env.local
// (gitignored). No dotenv dependency — tiny inline parser.
function loadEnv() {
  if (process.env.DATABASE_URL) return;
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const envPath = path.join(root, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/i);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

export function getClient() {
  loadEnv();
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not set. Put the Neon connection string in weather_tracker/.env.local ' +
      'or pass it inline: DATABASE_URL="postgres://..." npm run seed'
    );
  }
  return new Client({ connectionString, ssl: { rejectUnauthorized: false } });
}
