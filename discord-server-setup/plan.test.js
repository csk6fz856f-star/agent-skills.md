import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPlan, toOverwriteSpec, normalizeName } from './plan.js';

test('Standard-Konfiguration ist gültig', () => {
  const plan = buildPlan(JSON.parse(readFileSync(new URL('./server-config.json', import.meta.url))));
  assert.ok(plan.categories.length > 0);
});

test('private Kategorie versteckt Kanal vor @everyone', () => {
  const spec = toOverwriteSpec({ roles: ['Dev'] });
  assert.deepEqual(spec, [
    { target: '@everyone', allow: [], deny: ['ViewChannel'] },
    { target: 'Dev', allow: ['ViewChannel'], deny: [] },
  ]);
});

test('Kanal-Einstellungen überschreiben Kategorie-Einstellungen', () => {
  const plan = buildPlan({
    roles: [{ name: 'Lead' }],
    categories: [{ name: 'Info', readOnly: true, writers: ['Lead'], channels: [{ name: 'Chat Raum', readOnly: false }] }],
  });
  const ch = plan.categories[0].channels[0];
  assert.equal(ch.name, 'chat-raum');
  assert.deepEqual(ch.overwrites, []);
});

test('unbekannte Rollen und Rechte werden gemeldet', () => {
  assert.throws(
    () => buildPlan({ roles: [{ name: 'A', permissions: ['Fliegen'] }], categories: [{ name: 'X', roles: ['B'], channels: [] }] }),
    /Fliegen[\s\S]*"B"/,
  );
});

test('Sprachkanalnamen behalten Großschreibung', () => {
  assert.equal(normalizeName('Fokus Arbeit', 'voice'), 'Fokus Arbeit');
});
