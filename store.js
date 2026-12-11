const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'briefs.json');

function ensureStore() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify([], null, 2));
  }
}

function readAll() {
  ensureStore();
  const briefs = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  if (briefs.length === 0) {
    const now = '2026-12-10T09:00:00.000Z';
    const sample = normalize({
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
    });
    sample.id = 'sample-northstar';
    writeAll([sample]);
    return [sample];
  }
  return briefs;
}

function writeAll(items) {
  ensureStore();
  fs.writeFileSync(dataFile, JSON.stringify(items, null, 2));
}

function toArray(value) {
  if (Array.isArray(value)) return value.map(item => String(item).trim()).filter(Boolean);
  if (typeof value === 'string') {
    return value.split('\n').map(item => item.trim()).filter(Boolean);
  }
  return [];
}

function normalize(brief, existing = {}) {
  const now = new Date().toISOString();
  return {
    id: existing.id || brief.id || crypto.randomUUID(),
    title: brief.title ?? existing.title ?? 'Untitled project',
    client: brief.client ?? existing.client ?? '',
    summary: brief.summary ?? existing.summary ?? '',
    objectives: toArray(brief.objectives ?? existing.objectives),
    deliverables: toArray(brief.deliverables ?? existing.deliverables),
    timeline: brief.timeline ?? existing.timeline ?? '',
    budget: brief.budget ?? existing.budget ?? '',
    constraints: brief.constraints ?? existing.constraints ?? '',
    status: brief.status ?? existing.status ?? 'Draft',
    createdAt: existing.createdAt || brief.createdAt || now,
    updatedAt: now
  };
}

ensureStore();

module.exports = { readAll, writeAll, normalize, toArray };
