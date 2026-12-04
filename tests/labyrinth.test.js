import test from 'node:test';
import assert from 'node:assert/strict';
import labyrinth, { findeWeg, schwierigkeit, N, O, S, W } from '../app/js/spiele/labyrinth.js';
import { fuerAlle } from './hilfe.js';

const SEITE = [6, 7, 8, 9, 10], HINDERNISSE = [0, 2, 3, 4, 5];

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

test('schon die erste Stufe verlangt Umwege und Entscheidungen', () => {
  let weg = 0, wert = 0, anzahl = 0;
  fuerAlle(labyrinth, (a, stufe) => {
    if (stufe !== 1) return;
    weg += findeWeg(a, a.start).length; wert += schwierigkeit(a); anzahl++;
  }, 80);
  // Der kürzeste denkbare Weg in einem 6×6-Feld hat 11 Felder.
  assert.ok(weg / anzahl >= 16, `mittlere Weglänge nur ${weg / anzahl}`);
  assert.ok((wert - weg) / anzahl / 3 >= 3, `im Mittel nur ${(wert - weg) / anzahl / 3} Abzweigungen`);
});

test('findeWeg findet auch von unterwegs zum Ziel und gibt am Ziel nur das Ziel zurück', () => {
  fuerAlle(labyrinth, (a) => {
    const weg = findeWeg(a, a.start);
    const mitte = weg[Math.floor(weg.length / 2)];
    assert.deepEqual(findeWeg(a, mitte).at(-1), a.ziel);
    assert.deepEqual(findeWeg(a, a.ziel), [a.ziel]);
  }, 30);
});

// Schlussprüfung: Im Hochformat ist das Bild nicht quadratisch auf dem Schirm, das Brett liegt mittig darin.
import { feldBei } from '../app/js/spiele/labyrinth.js';

test('feldBei: quadratisches Bild, Finger auf Feldmitte', () => {
  const r = { left: 100, top: 50, width: 416, height: 416 }; // 4 Felder à 100 + 2×8 Rand
  assert.deepEqual(feldBei(r, 4, 4, 100 + 8 + 50, 50 + 8 + 50), [0, 0]);
  assert.deepEqual(feldBei(r, 4, 4, 100 + 8 + 350, 50 + 8 + 250), [3, 2]);
});

test('feldBei: hohes Bild (Hochformat) – das Brett sitzt in der Mitte, nicht oben', () => {
  const r = { left: 0, top: 0, width: 416, height: 716 }; // 150 px Luft oben und unten
  assert.deepEqual(feldBei(r, 4, 4, 58, 150 + 58), [0, 0]);
  assert.deepEqual(feldBei(r, 4, 4, 58, 150 + 8 + 350), [0, 3]);
});

test('feldBei: breites Bild – das Brett sitzt waagerecht in der Mitte', () => {
  const r = { left: 0, top: 0, width: 816, height: 416 };
  assert.deepEqual(feldBei(r, 4, 4, 200 + 58, 58), [0, 0]);
});

test('feldBei: doppelt so groß gezeichnet', () => {
  const r = { left: 0, top: 0, width: 832, height: 832 };
  assert.deepEqual(feldBei(r, 4, 4, 2 * (8 + 250), 2 * (8 + 150)), [2, 1]);
});
