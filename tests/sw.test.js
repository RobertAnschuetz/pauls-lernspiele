import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
const text = readFileSync(path.join(app, 'sw.js'), 'utf8');
const liste = JSON.parse(text.match(/const DATEIEN = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));

function alleDateien(ordner, vor = '') {
  return readdirSync(path.join(ordner), { withFileTypes: true }).flatMap((e) =>
    (e.isDirectory() ? alleDateien(path.join(ordner, e.name), `${vor}${e.name}/`) : [`${vor}${e.name}`]));
}

test('der Zwischenspeicher hat einen Versionsnamen', () => {
  assert.match(text, /const VERSION = 'lernspiele-\d+';/);
});

test('jede Datei der App wird für den Offline-Betrieb vorgehalten', () => {
  const noetig = alleDateien(app).filter(d => d !== 'sw.js' && d !== 'icons/icon.svg' && !d.startsWith('audio/'));
  for (const d of noetig) assert.ok(liste.includes(d), `${d} fehlt in DATEIEN`);
  assert.ok(liste.includes('./'));
});

test('kein Eintrag verweist auf eine fehlende Datei', () => {
  for (const d of liste) if (d !== './') assert.ok(existsSync(path.join(app, d)), `${d} gibt es nicht`);
});

test('kein Eintrag beginnt mit einem Schrägstrich', () => {
  for (const d of liste) assert.ok(!d.startsWith('/'), d);
});
