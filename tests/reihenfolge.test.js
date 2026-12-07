import test from 'node:test';
import assert from 'node:assert/strict';
import reihenfolge from '../app/js/spiele/reihenfolge.js';
import { ABLAEUFE } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const ANZAHL = [3, 4, 5, 6, 7, 8, 6, 7, 8, 8];
const ERLAUBT = [['ablauf', 'groesse'], ['ablauf', 'groesse', 'zahlen'], ['groesse', 'zahlen'], ['groesse', 'zahlen'], ['groesse', 'zahlen'],
  ['zahlen'], ['groesse', 'zahlen'], ['zahlen'], ['zahlen'], ['zahlen']];
const GROESSTE_ZAHL = [10, 10, 10, 20, 20, 20, 20, 50, 100, 100];
const ABSTEIGEND = [7, 10]; // hier wird andersherum geordnet: das Größte zuerst
const geordnet = (a) => [...a.karten].sort((x, y) => x.rang - y.rang);
// Von klein nach groß, gleich in welche Richtung die Aufgabe ordnen lässt.
const aufsteigend = (a) => (a.absteigend ? geordnet(a).reverse() : geordnet(a));

test('Anzahl je Stufe, Ränge 0 bis n−1 je einmal, nicht schon sortiert', () => {
  fuerAlle(reihenfolge, (a, stufe) => {
    const n = a.art === 'groesse' ? Math.min(ANZAHL[stufe - 1], 5) : ANZAHL[stufe - 1];
    assert.equal(a.karten.length, n);
    assert.deepEqual(a.karten.map(k => k.rang).sort((x, y) => x - y), [...Array(n).keys()]);
    assert.ok(a.karten.some((k, i) => k.rang !== i));
  });
});

test('je Stufe kommen genau die vorgesehenen Arten vor', () => {
  const arten = ANZAHL.map(() => new Set());
  fuerAlle(reihenfolge, (a, stufe) => arten[stufe - 1].add(a.art));
  arten.forEach((m, i) => assert.deepEqual([...m].sort(), ERLAUBT[i], `Stufe ${i + 1}`));
});

test('absteigend nur auf Stufe 7 und 10, Ansage und Merksatz passen zur Richtung', () => {
  fuerAlle(reihenfolge, (a, stufe) => {
    assert.equal(a.absteigend, ABSTEIGEND.includes(stufe));
    assert.equal(a.warum.length, 1);
    for (const text of [a.ansage, a.warum[0]]) {
      assert.equal(typeof text, 'string');
      assert.ok(text.length >= 10, text);
      assert.doesNotMatch(text, /undefined|NaN|null/);
    }
    if (a.art === 'ablauf') return;
    assert.equal(a.ansage.includes('andersherum'), a.absteigend, a.ansage);
    // Der Merksatz sagt, was nach vorn kommt: beim Absteigen das Größte.
    const vorn = a.warum[0].slice(0, a.warum[0].indexOf('nach vorn'));
    assert.ok(vorn.length > 0, a.warum[0]);
    assert.ok(/[Gg]rößte/.test(vorn) === a.absteigend && /[Kk]leinste/.test(vorn) === !a.absteigend, a.warum[0]);
  });
});

test('groesse: gleiches Bild, verschiedene Größen, Rang folgt der Größe', () => {
  fuerAlle(reihenfolge, (a) => {
    if (a.art !== 'groesse') return;
    assert.equal(new Set(a.karten.map(k => k.bild)).size, 1);
    const g = aufsteigend(a).map(k => k.groesse);
    for (let i = 1; i < g.length; i++) assert.ok(g[i] > g[i - 1] + 0.05, 'Größen müssen unterscheidbar sein');
    assert.ok(g.length <= 5, 'höchstens fünf Größen');
    assert.ok(g[0] >= 0.3 && g.at(-1) <= 1);
  });
});

test('groesse absteigend (Stufe 7): das Größte bekommt Rang 0, das Kleinste den letzten', () => {
  let gesehen = 0;
  fuerAlle(reihenfolge, (a, stufe) => {
    if (a.art !== 'groesse' || stufe !== 7) return;
    gesehen++;
    const g = geordnet(a).map(k => k.groesse);
    assert.equal(g.length, 5);
    for (let i = 1; i < g.length; i++) assert.ok(g[i] < g[i - 1] - 0.05, `Größen ${g}`);
  });
  assert.ok(gesehen > 50);
});

test('zahlen: aufsteigend; bis Stufe 4 lückenlos, ab Stufe 5 mit Sprüngen', () => {
  fuerAlle(reihenfolge, (a, stufe) => {
    if (a.art !== 'zahlen') return;
    const z = aufsteigend(a).map(k => Number(k.bild));
    assert.ok(z.every(Number.isInteger));
    for (let i = 1; i < z.length; i++) assert.ok(z[i] > z[i - 1]);
    assert.equal(new Set(z).size, z.length, 'keine Zahl doppelt');
    assert.ok(z[0] >= 1 && z.at(-1) <= GROESSTE_ZAHL[stufe - 1], `Zahlen ${z}`);
    const lueckenlos = z.every((n, i) => i === 0 || n === z[i - 1] + 1);
    assert.equal(lueckenlos, stufe < 5);
    for (const k of a.karten) assert.equal(k.bild, String(Number(k.bild)), 'Zahl ohne führende Null oder Leerzeichen');
  });
});

test('zahlen absteigend (Stufe 7 und 10): die größte Zahl bekommt Rang 0, dann wird es immer kleiner', () => {
  let gesehen = 0;
  fuerAlle(reihenfolge, (a, stufe) => {
    if (a.art !== 'zahlen' || !ABSTEIGEND.includes(stufe)) return;
    gesehen++;
    const z = geordnet(a).map(k => Number(k.bild));
    assert.equal(z.length, ANZAHL[stufe - 1]);
    for (let i = 1; i < z.length; i++) assert.ok(z[i] < z[i - 1], `Zahlen ${z}`);
    assert.equal(z[0], Math.max(...a.karten.map(k => Number(k.bild))));
  });
  assert.ok(gesehen > 250);
});

test('zahlen: der Zahlenraum der höheren Stufen wird auch ausgenutzt', () => {
  const groesste = ANZAHL.map(() => 0);
  fuerAlle(reihenfolge, (a, stufe) => {
    if (a.art === 'zahlen') groesste[stufe - 1] = Math.max(groesste[stufe - 1], ...a.karten.map(k => Number(k.bild)));
  });
  assert.deepEqual(groesste.slice(1), GROESSTE_ZAHL.slice(1));
});

test('ablauf: die Bilder sind ein zusammenhängendes Stück einer Geschichte', () => {
  fuerAlle(reihenfolge, (a) => {
    if (a.art !== 'ablauf') return;
    const folge = geordnet(a).map(k => k.bild).join('|');
    assert.ok(ABLAEUFE.some(g => g.join('|').includes(folge)), folge);
  });
});
