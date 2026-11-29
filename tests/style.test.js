import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'style.css'), 'utf8');
// Alle Angaben "eigenschaft: wert" in der Reihenfolge der Datei.
const angaben = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([a-z-]+)\s*:\s*([^;{}]+);/g)].map(m => ({ name: m[1], wert: m[2].trim() }));

test('jede Höhe in dvh hat davor einen Ersatz in vh (iPadOS vor 15.4)', () => {
  angaben.forEach((a, i) => {
    if (a.name !== 'height' || !/^\d+dvh$/.test(a.wert)) return;
    const davor = angaben[i - 1];
    assert.ok(davor && davor.name === 'height' && /vh$/.test(davor.wert) && !/dvh$/.test(davor.wert), `height: ${a.wert} ohne Ersatz`);
  });
});

test('jede Angabe mit color-mix hat davor einen Ersatz ohne (iPadOS vor 16.2)', () => {
  let gezaehlt = 0;
  angaben.forEach((a, i) => {
    if (!a.wert.includes('color-mix(')) return;
    gezaehlt++;
    const davor = angaben[i - 1];
    assert.ok(davor && davor.name === a.name && !davor.wert.includes('color-mix('), `${a.name}: ${a.wert} ohne Ersatz`);
  });
  assert.ok(gezaehlt >= 5);
});

test('dvh steht nie in einer Rechnung ohne Ersatz', () => {
  angaben.forEach((a, i) => {
    if (!/calc\([^;]*dvh/.test(a.wert)) return;
    const davor = angaben[i - 1];
    assert.ok(davor && davor.name === a.name && !davor.wert.includes('dvh'), `${a.name}: ${a.wert} ohne Ersatz`);
  });
});
