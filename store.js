const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'scopeflow.sqlite'));
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS briefs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    client TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    objectives TEXT NOT NULL DEFAULT '[]',
    deliverables TEXT NOT NULL DEFAULT '[]',
    timeline TEXT NOT NULL DEFAULT '',
    budget TEXT NOT NULL DEFAULT '',
    constraints TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Draft',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

function toArray(value) {
  if (Array.isArray(value)) return value.map(item => String(item).trim()).filter(Boolean);
  if (typeof value === 'string') {
    return value.split('\n').map(item => item.trim()).filter(Boolean);
  }
  return [];
}

function rowToBrief(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    client: row.client,
    summary: row.summary,
    objectives: JSON.parse(row.objectives),
    deliverables: JSON.parse(row.deliverables),
    timeline: row.timeline,
    budget: row.budget,
    constraints: row.constraints,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function normalize(brief, existing = {}) {
  const now = new Date().toISOString();
  return {
    id: existing.id || crypto.randomUUID(),
    title: brief.title ?? existing.title ?? 'Untitled project',
    client: brief.client ?? existing.client ?? '',
    summary: brief.summary ?? existing.summary ?? '',
    objectives: toArray(brief.objectives ?? existing.objectives),
    deliverables: toArray(brief.deliverables ?? existing.deliverables),
    timeline: brief.timeline ?? existing.timeline ?? '',
    budget: brief.budget ?? existing.budget ?? '',
    constraints: brief.constraints ?? existing.constraints ?? '',
    status: brief.status ?? existing.status ?? 'Draft',
    createdAt: existing.createdAt || now,
    updatedAt: now
  };
}

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS count FROM briefs').get().count;
  if (count !== 0) return;
  const now = '2026-12-10T09:00:00.000Z';
  writeOne(normalize({
    id: 'sample-northstar',
    title: 'Northstar Mobile App',
    client: 'Northstar Labs',
    summary: 'Design and build a customer-facing mobile app for tracking home energy use.',
    objectives: ['Help households understand daily energy use', 'Reduce monthly energy spend', 'Launch an intuitive iOS MVP'],
    deliverables: ['UX flows and clickable prototype', 'iOS implementation', 'Analytics dashboard', 'App Store handoff'],
    timeline: '12 weeks',
    budget: '$18,000',
    constraints: 'Must work with existing utility API and launch in Q3.',
    status: 'Draft',
    createdAt: now,
    updatedAt: now
  }));
  db.prepare("UPDATE briefs SET id = 'sample-northstar', created_at = ?, updated_at = ? WHERE title = 'Northstar Mobile App'")
    .run(now, now);
}

function writeOne(brief) {
  db.prepare(`
    INSERT INTO briefs (
      id, title, client, summary, objectives, deliverables, timeline,
      budget, constraints, status, created_at, updated_at
    ) VALUES (
      @id, @title, @client, @summary, @objectives, @deliverables, @timeline,
      @budget, @constraints, @status, @createdAt, @updatedAt
    )
  `).run({
    ...brief,
    objectives: JSON.stringify(brief.objectives),
    deliverables: JSON.stringify(brief.deliverables)
  });
}

function readAll() {
  seedIfEmpty();
  return db.prepare('SELECT * FROM briefs ORDER BY created_at DESC')
    .all()
    .map(rowToBrief);
}

function readOne(id) {
  seedIfEmpty();
  return rowToBrief(db.prepare('SELECT * FROM briefs WHERE id = ?').get(id));
}

function writeAll(items) {
  const transaction = db.transaction(rows => {
    db.prepare('DELETE FROM briefs').run();
    rows.forEach(writeOne);
  });
  transaction(items);
}

seedIfEmpty();

module.exports = { readAll, readOne, writeAll, normalize, toArray };
