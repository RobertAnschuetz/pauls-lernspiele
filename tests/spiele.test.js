import test from 'node:test';
import assert from 'node:assert/strict';
import { SPIELE } from '../app/js/spiele/index.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';
import { EINSTELLUNGEN } from './hilfe.js';

test('es gibt Spiele', () => {
  assert.ok(SPIELE.length >= 1);
});

test('jedes Spiel: id eindeutig, symbol und farbe gesetzt, Funktionen vorhanden', () => {
  assert.equal(new Set(SPIELE.map(s => s.id)).size, SPIELE.length);
  for (const s of SPIELE) {
    assert.match(s.id, /^[a-z]+$/);
    assert.ok(s.symbol, s.id);
    assert.ok(s.farbe, s.id);
    assert.equal(typeof s.neueAufgabe, 'function', s.id);
    assert.equal(typeof s.zeige, 'function', s.id);
  }
});

test('jedes Spiel: Aufgabe ist JSON-fest und hat eine Ansage', () => {
  for (const s of SPIELE) for (const stufe of [1, 2, 3]) for (let start = 1; start <= 50; start++) {
    const a = s.neueAufgabe(stufe, erzeugeZufall(start), EINSTELLUNGEN);
    assert.deepEqual(JSON.parse(JSON.stringify(a)), a, s.id);
    assert.equal(typeof a.ansage, 'string', s.id);
    assert.ok(a.ansage.length > 5, s.id);
  }
});

test('jedes Spiel: gleicher Startwert ergibt dieselbe Aufgabe', () => {
  for (const s of SPIELE) for (const stufe of [1, 2, 3]) {
    assert.deepEqual(
      s.neueAufgabe(stufe, erzeugeZufall(42), EINSTELLUNGEN),
      s.neueAufgabe(stufe, erzeugeZufall(42), EINSTELLUNGEN), s.id);
  }
});

test('jedes Spiel: verschiedene Startwerte ergeben verschiedene Aufgaben', () => {
  for (const s of SPIELE) for (const stufe of [1, 2, 3]) {
    const menge = new Set();
    for (let start = 1; start <= 30; start++) menge.add(JSON.stringify(s.neueAufgabe(stufe, erzeugeZufall(start), EINSTELLUNGEN)));
    assert.ok(menge.size >= 5, `${s.id} Stufe ${stufe}: nur ${menge.size} verschiedene`);
  }
});
