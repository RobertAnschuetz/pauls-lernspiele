import test from 'node:test';
import assert from 'node:assert/strict';
import labyrinth, { findeWeg, N, O, S, W } from '../app/js/spiele/labyrinth.js';
import { fuerAlle } from './hilfe.js';

const SEITE = [4, 5, 6, 7, 8], HINDERNISSE = [0, 0, 2, 3, 4];

test('Größe und Zahl der Hindernisse je Stufe', () => {
  fuerAlle(labyrinth, (a, stufe) => {
    assert.equal(a.breite, SEITE[stufe - 1]);
    assert.equal(a.hoehe, SEITE[stufe - 1]);
    assert.equal(a.waende.length, a.breite * a.hoehe);
    assert.equal(a.hindernisse.length, HINDERNISSE[stufe - 1]);
  }, 80);
});

test('Wände sind von beiden Seiten gleich und der Rand ist zu', () => {
  fuerAlle(labyrinth, (a) => {
    const w = (x, y) => a.waende[y * a.breite + x];
    for (let y = 0; y < a.hoehe; y++) for (let x = 0; x < a.breite; x++) {
      if (x + 1 < a.breite) assert.equal(Boolean(w(x, y) & O), Boolean(w(x + 1, y) & W));
      else assert.ok(w(x, y) & O);
      if (y + 1 < a.hoehe) assert.equal(Boolean(w(x, y) & S), Boolean(w(x, y + 1) & N));
      else assert.ok(w(x, y) & S);
      if (x === 0) assert.ok(w(x, y) & W);
      if (y === 0) assert.ok(w(x, y) & N);
    }
  }, 80);
});

test('es gibt einen Weg vom Start zum Ziel, ohne Hindernis', () => {
  fuerAlle(labyrinth, (a) => {
    const weg = findeWeg(a, a.start);
    assert.ok(weg.length >= a.breite + a.hoehe - 1, `Weg nur ${weg.length} lang`);
    assert.deepEqual(weg[0], a.start);
    assert.deepEqual(weg.at(-1), a.ziel);
    const schluessel = (p) => p.join(',');
    const gesperrt = new Set(a.hindernisse.map(schluessel));
    assert.equal(gesperrt.size, a.hindernisse.length);
    for (const p of weg) assert.ok(!gesperrt.has(schluessel(p)));
    // Jeder Schritt geht zu einem Nachbarfeld ohne Wand dazwischen.
    for (let i = 1; i < weg.length; i++) {
      const [x0, y0] = weg[i - 1], [x1, y1] = weg[i];
      assert.equal(Math.abs(x0 - x1) + Math.abs(y0 - y1), 1);
      const wand = x1 > x0 ? O : x1 < x0 ? W : y1 > y0 ? S : N;
      assert.ok(!(a.waende[y0 * a.breite + x0] & wand));
    }
  }, 80);
});

test('findeWeg findet auch von unterwegs zum Ziel und gibt am Ziel nur das Ziel zurück', () => {
  fuerAlle(labyrinth, (a) => {
    const weg = findeWeg(a, a.start);
    const mitte = weg[Math.floor(weg.length / 2)];
    assert.deepEqual(findeWeg(a, mitte).at(-1), a.ziel);
    assert.deepEqual(findeWeg(a, a.ziel), [a.ziel]);
  }, 30);
});
