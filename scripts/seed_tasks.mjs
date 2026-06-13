// Seed the Stratos nested task list into Neon.
// Usage:
//   DATABASE_URL="postgres://..." npm run seed
//   (or put DATABASE_URL in weather_tracker/.env.local)
//
// Creates table `weather_tracker_tasks` if needed, then inserts the
// Phase -> sections -> steps tree. Idempotent: skips if the root exists.

import { getClient } from '../lib/db.mjs';

const TREE = {
  title: 'Stratos App Integration',
  description: 'Weather-tracker companion app — integration & live telemetry (from docs/prd.txt).',
  children: [
    {
      title: 'A. Data Architecture & Telemetry Pipeline',
      description: 'PRD §1 — foundation; everything depends on it.',
      children: [
        'Define telemetry data model + schema version',
        'Implement BLE transport (pairing, GATT, 5-sensor stream)',
        'Add Wi-Fi fallback transport (same payload contract)',
        'Dual refresh modes (5s high-frequency / 10min low-power)',
        'Device-side ring buffer spec + app-side store',
        'Offline backfill/sync with de-dupe by timestamp',
        'Gate A: <200ms BLE render + zero-drop offline backfill',
      ],
    },
    {
      title: 'B. Live Metrics & Dashboard',
      description: 'PRD §2 — primary UI, consumes Phase A.',
      children: [
        'Dashboard shell — 5 core metric cards',
        'Wire cards to live store with interpolation',
        'Microclimate Delta (regional API vs Stratos-local)',
        'AI 12-hour forecast trend line + readout',
        'Interactive history (time-range scrub)',
        'Gate B: smooth at 5s; delta + forecast render',
      ],
    },
    {
      title: 'C. Hardware Usage & Device Health',
      description: 'PRD §3 — device transparency.',
      children: [
        'Battery analytics (%, est. days left, cycle health)',
        'Storage monitor (flash log usage + clear/export)',
        'Sensor calibration matrix + recalibration flow',
        'Gate C: health values reflect real device state',
      ],
    },
    {
      title: 'D. Technical Specifications Reference',
      description: 'PRD §4 — info architecture / troubleshooting.',
      children: [
        'Hardware ledger (models, tolerances, operating ranges)',
        'Firmware versioning + OTA update check',
        'Gate D: spec sheet reachable; OTA returns status',
      ],
    },
    {
      title: 'E. Cost, Billing & API Accounting',
      description: 'PRD §5 — commercial layer (ships if model needs it).',
      children: [
        'API credit consumption metering (off-grid cloud pulls)',
        'Premium tiers / subscription management',
        'Data-export compute accounting',
        'Gate E: meters increment; paid action gated',
      ],
    },
  ],
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS weather_tracker_tasks (
  id          SERIAL PRIMARY KEY,
  parent_id   INTEGER REFERENCES weather_tracker_tasks(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  status      TEXT NOT NULL DEFAULT 'pending',
  position    INTEGER NOT NULL DEFAULT 0,
  level       INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`;

async function insertNode(client, node, parentId, level, position) {
  const title = typeof node === 'string' ? node : node.title;
  const description = typeof node === 'string' ? null : node.description ?? null;
  const { rows } = await client.query(
    `INSERT INTO weather_tracker_tasks (parent_id, title, description, level, position)
     VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [parentId, title, description, level, position]
  );
  const id = rows[0].id;
  let count = 1;
  const children = typeof node === 'string' ? [] : node.children ?? [];
  let i = 1;
  for (const child of children) {
    count += await insertNode(client, child, id, level + 1, i++);
  }
  return count;
}

(async () => {
  const client = getClient();
  await client.connect();
  try {
    await client.query(SCHEMA);

    const existing = await client.query(
      `SELECT id FROM weather_tracker_tasks WHERE level=0 AND title=$1`,
      [TREE.title]
    );
    if (existing.rows[0]) {
      console.log(`Already seeded (root id=${existing.rows[0].id}). Nothing to do.`);
      return;
    }

    await client.query('BEGIN');
    const inserted = await insertNode(client, TREE, null, 0, 1);
    await client.query('COMMIT');
    console.log(`Seeded ${inserted} rows into weather_tracker_tasks.`);

    const { rows } = await client.query(
      `SELECT id, parent_id, level, position, title FROM weather_tracker_tasks ORDER BY level, position, id`
    );
    console.log('\nNested task list:');
    for (const r of rows) console.log(`${'  '.repeat(r.level)}- [${r.id}] ${r.title}`);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    await client.end().catch(() => {});
  }
})().catch((e) => {
  console.error('Seed failed:', e.message);
  process.exit(1);
});
