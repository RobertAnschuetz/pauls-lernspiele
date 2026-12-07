import test from 'node:test';
import assert from 'node:assert/strict';
import labyrinth, { findeWeg, schwierigkeit, N, O, S, W } from '../app/js/spiele/labyrinth.js';
import { fuerAlle, EINSTELLUNGEN } from './hilfe.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';

// [lange Seite, kurze Seite]: bis Stufe 5 quadratisch, ab Stufe 6 ein Rechteck. Ohne Fenster liegt die lange Seite quer.
const SEITEN = [[6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [12, 10], [13, 10], [14, 10], [15, 11], [16, 11]];
const HINDERNISSE = [0, 2, 3, 4, 5, 6, 7, 7, 8, 9];
const VERSETZT_AB = 8; // ab hier liegen Start und Ziel nicht mehr genau in den Ecken

test('Größe und Zahl der Hindernisse je Stufe', () => {
  fuerAlle(labyrinth, (a, stufe) => {
    assert.equal(a.breite, SEITEN[stufe - 1][0]);
    assert.equal(a.hoehe, SEITEN[stufe - 1][1]);
    assert.equal(a.breite === a.hoehe, stufe <= 5);
    assert.equal(a.waende.length, a.breite * a.hoehe);
    assert.equal(a.hindernisse.length, HINDERNISSE[stufe - 1]);
    assert.equal(/Steine/.test(a.ansage), a.hindernisse.length > 0);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
    assert.ok(a.figur && a.zielBild);
  }, 80);
});

test('hochkant gehalten liegt die lange Seite senkrecht', () => {
  const vorher = [globalThis.innerWidth, globalThis.innerHeight];
  globalThis.innerWidth = 600; globalThis.innerHeight = 900;
  try {
    for (const stufe of [5, 6, 10]) {
      const a = labyrinth.neueAufgabe(stufe, erzeugeZufall(stufe), EINSTELLUNGEN);
      assert.equal(a.breite, SEITEN[stufe - 1][1]);
      assert.equal(a.hoehe, SEITEN[stufe - 1][0]);
      assert.equal(a.waende.length, a.breite * a.hoehe);
      const weg = findeWeg(a, a.start);
      assert.deepEqual(weg[0], a.start);
      assert.deepEqual(weg.at(-1), a.ziel);
    }
  } finally {
    [globalThis.innerWidth, globalThis.innerHeight] = vorher;
    if (vorher[0] === undefined) { delete globalThis.innerWidth; delete globalThis.innerHeight; }
  }
});

test('bis Stufe 7 liegen Start und Ziel in den Ecken, ab Stufe 8 versetzt in deren Nähe', () => {
  let alle = 0, startVersetzt = 0, zielVersetzt = 0;
  const starts = new Set(), ziele = new Set();
  fuerAlle(labyrinth, (a, stufe) => {
    const b = a.breite, h = a.hoehe;
    if (stufe < VERSETZT_AB) {
      assert.deepEqual(a.start, [0, 0]);
      assert.deepEqual(a.ziel, [b - 1, h - 1]);
      return;
    }
    // Start höchstens zwei Felder von der linken oberen Ecke, Ziel höchstens zwei von der rechten unteren.
    assert.ok(a.start[0] >= 0 && a.start[0] <= 2 && a.start[1] >= 0 && a.start[1] <= 2, `Start ${a.start}`);
    assert.ok(a.ziel[0] >= b - 3 && a.ziel[0] < b && a.ziel[1] >= h - 3 && a.ziel[1] < h, `Ziel ${a.ziel}`);
    alle++;
    if (a.start[0] !== 0 || a.start[1] !== 0) startVersetzt++;
    if (a.ziel[0] !== b - 1 || a.ziel[1] !== h - 1) zielVersetzt++;
    starts.add(a.start.join(','));
    ziele.add([b - 1 - a.ziel[0], h - 1 - a.ziel[1]].join(','));
  }, 80);
  assert.ok(startVersetzt / alle > 0.75, `Start nur ${startVersetzt}/${alle} versetzt`);
  assert.ok(zielVersetzt / alle > 0.75, `Ziel nur ${zielVersetzt}/${alle} versetzt`);
  assert.equal(starts.size, 9);
  assert.equal(ziele.size, 9);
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
  fuerAlle(labyrinth, (a, stufe) => {
    const weg = findeWeg(a, a.start);
    // Kürzer als der gerade Weg geht es nie. Bis Stufe 7 (Ecke zu Ecke) sind das breite + hoehe − 1 Felder.
    const gerade = Math.abs(a.ziel[0] - a.start[0]) + Math.abs(a.ziel[1] - a.start[1]) + 1;
    if (stufe < VERSETZT_AB) assert.equal(gerade, a.breite + a.hoehe - 1);
    assert.ok(weg.length >= gerade, `Weg nur ${weg.length} lang`);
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

test('die Steine liegen auf dem Feld, nicht auf Start oder Ziel und nicht auf dem Lösungsweg', () => {
  fuerAlle(labyrinth, (a) => {
    // Der Weg, den es ohne Steine gäbe: Kein Stein darf ihn versperren.
    const ohneSteine = new Set(findeWeg({ ...a, hindernisse: [] }, a.start).map(p => p.join(',')));
    assert.ok(ohneSteine.size > 0);
    for (const [x, y] of a.hindernisse) {
      assert.ok(Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < a.breite && y < a.hoehe);
      assert.notDeepEqual([x, y], a.start);
      assert.notDeepEqual([x, y], a.ziel);
      assert.ok(!ohneSteine.has(`${x},${y}`), `Stein ${x},${y} liegt auf dem Weg`);
    }
  }, 80);
});

test('jedes Feld ist erreichbar und es gibt keine Rundwege', () => {
  fuerAlle(labyrinth, (a) => {
    // Ein Labyrinth ohne Rundwege hat genau (Felder − 1) offene Durchgänge.
    let durchgaenge = 0;
    for (let y = 0; y < a.hoehe; y++) for (let x = 0; x < a.breite; x++) {
      const w = a.waende[y * a.breite + x];
      if (x + 1 < a.breite && !(w & O)) durchgaenge++;
      if (y + 1 < a.hoehe && !(w & S)) durchgaenge++;
    }
    assert.equal(durchgaenge, a.breite * a.hoehe - 1);
    const ohne = { ...a, hindernisse: [] };
    for (const ecke of [[0, 0], [a.breite - 1, 0], [0, a.hoehe - 1], [a.breite - 1, a.hoehe - 1]]) {
      assert.deepEqual(findeWeg(ohne, ecke).at(-1), a.ziel);
    }
  }, 30);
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
