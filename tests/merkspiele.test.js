import test from 'node:test';
import assert from 'node:assert/strict';
import memory, { istMerkfehler } from '../app/js/spiele/memory.js';
import nachtippen from '../app/js/spiele/nachtippen.js';
import { STICKER, GRUPPEN, gruppeVon } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

test('memory: Paare je Stufe, jedes Bild genau zweimal', () => {
  fuerAlle(memory, (a, stufe) => {
    const paare = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10][stufe - 1];
    assert.equal(a.karten.length, paare * 2);
    const zahl = new Map();
    for (const k of a.karten) zahl.set(k, (zahl.get(k) ?? 0) + 1);
    assert.equal(zahl.size, paare);
    for (const n of zahl.values()) assert.equal(n, 2);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
  });
});

test('memory: bis Stufe 9 Sticker, auf Stufe 10 ähnliche Bilder aus zwei verwandten Gruppen', () => {
  let zweiGruppen = 0;
  fuerAlle(memory, (a, stufe) => {
    if (stufe < 10) { for (const k of a.karten) assert.ok(STICKER.includes(k), k); return; }
    const gruppen = [...new Set(a.karten.map(gruppeVon))];
    assert.ok(!gruppen.includes(null));
    // Zehn Paare passen nicht in eine Gruppe (acht Bilder), also sind es genau zwei, und die sind verwandt.
    assert.equal(gruppen.length, 2);
    const [g, h] = gruppen;
    assert.ok(GRUPPEN[g].nah.includes(h) || GRUPPEN[h].nah.includes(g), `${g} und ${h}`);
    zweiGruppen++;
  });
  assert.equal(zweiGruppen, 200);
});

test('memory: die Karten liegen gemischt', () => {
  let nebeneinander = 0, alle = 0;
  fuerAlle(memory, (a) => {
    alle++;
    if (a.karten.every((k, i) => i % 2 === 1 || k === a.karten[i + 1])) nebeneinander++;
  });
  assert.ok(nebeneinander / alle < 0.2);
});

test('istMerkfehler: nur wenn der Partner der ersten Karte schon einmal zu sehen war', () => {
  const karten = ['🐶', '🐱', '🐶', '🐱'];
  assert.equal(istMerkfehler(karten, new Set(), 0, 1), false, 'nichts gesehen: nur Pech');
  assert.equal(istMerkfehler(karten, new Set([2]), 0, 1), true, 'Partner von Karte 0 lag schon offen');
  assert.equal(istMerkfehler(karten, new Set([3]), 0, 1), false, 'gesehen wurde nur der Partner der zweiten');
  assert.equal(istMerkfehler(karten, new Set([2]), 0, 2), false, 'ein Treffer ist nie ein Fehler');
});

test('nachtippen: Länge und Felder je Stufe, alle Schritte liegen auf dem Feld', () => {
  fuerAlle(nachtippen, (a, stufe) => {
    assert.equal(a.folge.length, [2, 3, 4, 5, 6, 6, 7, 7, 8, 9][stufe - 1]);
    assert.equal(a.felder, [4, 4, 6, 6, 9, 9, 9, 9, 9, 9][stufe - 1]);
    for (const f of a.folge) assert.ok(Number.isInteger(f) && f >= 0 && f < a.felder);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
  });
});

test('nachtippen: auf den Stufen 6, 8 und 10 leuchten die Tiere schneller, sonst nie', () => {
  fuerAlle(nachtippen, (a, stufe) => assert.equal(a.schnell, [6, 8, 10].includes(stufe)));
});

test('nachtippen: nie zweimal dasselbe Feld hintereinander', () => {
  fuerAlle(nachtippen, (a) => {
    for (let i = 1; i < a.folge.length; i++) assert.notEqual(a.folge[i], a.folge[i - 1]);
  });
});
