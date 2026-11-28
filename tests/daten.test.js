import test from 'node:test';
import assert from 'node:assert/strict';
import { GRUPPEN, SORTIER_THEMEN, PAAR_THEMEN, ABLAEUFE, STICKER } from '../app/js/kern/daten.js';

test('mindestens zehn Gruppen mit je sechs Emoji', () => {
  const namen = Object.keys(GRUPPEN);
  assert.ok(namen.length >= 10);
  for (const n of namen) assert.ok(GRUPPEN[n].emoji.length >= 6, n);
});

test('kein Emoji steht in zwei Gruppen oder doppelt in einer', () => {
  const gesehen = new Map();
  for (const [name, g] of Object.entries(GRUPPEN)) {
    for (const e of g.emoji) {
      assert.ok(!gesehen.has(e), `${e} in ${name} und ${gesehen.get(e)}`);
      gesehen.set(e, name);
    }
  }
});

test('nah verweist auf vorhandene, andere Gruppen', () => {
  for (const [name, g] of Object.entries(GRUPPEN)) {
    assert.ok(g.nah.length >= 1, name);
    for (const n of g.nah) { assert.ok(GRUPPEN[n], `${name} → ${n}`); assert.notEqual(n, name); }
  }
});

test('Sortierthemen: vier Themen, je Korb acht Dinge, keines in beiden', () => {
  assert.deepEqual(Object.keys(SORTIER_THEMEN).sort(), ['lautleise', 'schwimmtsinkt', 'suesssalzig', 'warmkalt']);
  for (const [name, t] of Object.entries(SORTIER_THEMEN)) {
    assert.equal(t.koerbe.length, 2);
    assert.ok(t.ansage.length > 0);
    for (const k of t.koerbe) assert.ok(k.symbol && k.wort, name);
    const [a, b] = t.dinge;
    assert.ok(a.length >= 8 && b.length >= 8, name);
    assert.equal(new Set([...a, ...b]).size, a.length + b.length, name);
  }
});

test('Paarthemen: je sechs Paare, Seiten eindeutig', () => {
  assert.ok(Object.keys(PAAR_THEMEN).length >= 3);
  for (const [name, t] of Object.entries(PAAR_THEMEN)) {
    assert.ok(t.paare.length >= 6, name);
    assert.ok(t.ansage.length > 0);
    assert.equal(new Set(t.paare.map(p => p[0])).size, t.paare.length, name);
    assert.equal(new Set(t.paare.map(p => p[1])).size, t.paare.length, name);
  }
});

test('Abläufe: mindestens sechs, je drei bis fünf verschiedene Bilder', () => {
  assert.ok(ABLAEUFE.length >= 6);
  for (const a of ABLAEUFE) {
    assert.ok(a.length >= 3 && a.length <= 5);
    assert.equal(new Set(a).size, a.length);
  }
});

test('genau 60 verschiedene Sticker', () => {
  assert.equal(STICKER.length, 60);
  assert.equal(new Set(STICKER).size, 60);
});
