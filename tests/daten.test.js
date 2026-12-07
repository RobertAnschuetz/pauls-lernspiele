import test from 'node:test';
import assert from 'node:assert/strict';
import { GRUPPEN, SORTIER_THEMEN, SORTIER_THEMEN_DREI, PAAR_THEMEN, ABLAEUFE, STICKER } from '../app/js/kern/daten.js';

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

test('Sortierthemen mit drei Körben: vier Themen, je Korb mindestens sechs Dinge, keines in zwei Körben', () => {
  assert.equal(Object.keys(SORTIER_THEMEN_DREI).length, 4);
  for (const name of Object.keys(SORTIER_THEMEN_DREI)) assert.ok(!SORTIER_THEMEN[name], name);
  for (const [name, t] of Object.entries(SORTIER_THEMEN_DREI)) {
    assert.equal(t.koerbe.length, 3, name);
    assert.equal(t.dinge.length, 3, name);
    assert.ok(t.ansage.length > 0);
    for (const k of t.koerbe) assert.ok(k.symbol && k.wort && k.satz && k.hier, name);
    assert.equal(new Set(t.koerbe.map(k => k.symbol)).size, 3, name);
    for (const liste of t.dinge) assert.ok(liste.length >= 6, name);
    const alle = t.dinge.flat();
    assert.equal(new Set(alle).size, alle.length, name);
    // Auf Stufe 10 liegen zehn Dinge auf dem Tisch.
    assert.ok(alle.length >= 10, name);
    // Das Zeichen eines Korbs liegt nicht selbst als Ding auf dem Tisch.
    for (const k of t.koerbe) assert.ok(!alle.includes(k.symbol), `${name}: ${k.symbol}`);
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
