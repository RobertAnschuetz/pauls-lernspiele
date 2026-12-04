import test from 'node:test';
import assert from 'node:assert/strict';
import reihenfolge from '../app/js/spiele/reihenfolge.js';
import { ABLAEUFE } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const ANZAHL = [3, 4, 5, 6, 7];
const ERLAUBT = [['ablauf', 'groesse'], ['ablauf', 'groesse', 'zahlen'], ['groesse', 'zahlen'], ['groesse', 'zahlen'], ['groesse', 'zahlen']];
const geordnet = (a) => [...a.karten].sort((x, y) => x.rang - y.rang);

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

test('groesse: gleiches Bild, verschiedene Größen, Rang folgt der Größe', () => {
  fuerAlle(reihenfolge, (a) => {
    if (a.art !== 'groesse') return;
    assert.equal(new Set(a.karten.map(k => k.bild)).size, 1);
    const g = geordnet(a).map(k => k.groesse);
    for (let i = 1; i < g.length; i++) assert.ok(g[i] > g[i - 1] + 0.05, 'Größen müssen unterscheidbar sein');
    assert.ok(g.length <= 5, 'höchstens fünf Größen');
    assert.ok(g[0] >= 0.3 && g.at(-1) <= 1);
  });
});

test('zahlen: aufsteigend; bis Stufe 4 lückenlos, auf Stufe 5 mit Sprüngen', () => {
  fuerAlle(reihenfolge, (a, stufe) => {
    if (a.art !== 'zahlen') return;
    const z = geordnet(a).map(k => Number(k.bild));
    assert.ok(z.every(Number.isInteger));
    for (let i = 1; i < z.length; i++) assert.ok(z[i] > z[i - 1]);
    assert.ok(z[0] >= 1 && z.at(-1) <= (stufe <= 3 ? 10 : 20));
    const lueckenlos = z.every((n, i) => i === 0 || n === z[i - 1] + 1);
    assert.equal(lueckenlos, stufe < 5);
  });
});

test('ablauf: die Bilder sind ein zusammenhängendes Stück einer Geschichte', () => {
  fuerAlle(reihenfolge, (a) => {
    if (a.art !== 'ablauf') return;
    const folge = geordnet(a).map(k => k.bild).join('|');
    assert.ok(ABLAEUFE.some(g => g.join('|').includes(folge)), folge);
  });
});
