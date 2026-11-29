import test from 'node:test';
import assert from 'node:assert/strict';
import paare from '../app/js/spiele/paare.js';
import { PAAR_THEMEN } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const ANZAHL = [3, 4, 5, 6, 6];
const allePaare = Object.values(PAAR_THEMEN).flatMap(t => t.paare);
const istPaar = (liste, l, r) => liste.some(p => p[0] === l && p[1] === r);

test('über alle Themen ist jedes Bild nur einmal vergeben', () => {
  assert.equal(new Set(allePaare.map(p => p[0])).size, allePaare.length);
  assert.equal(new Set(allePaare.map(p => p[1])).size, allePaare.length);
});

test('Anzahl je Stufe, partner ist eine Vertauschung, jedes Paar stimmt', () => {
  fuerAlle(paare, (a, stufe) => {
    const n = ANZAHL[stufe - 1];
    assert.equal(a.links.length, n);
    assert.equal(a.rechts.length, n);
    assert.equal(new Set(a.links).size, n);
    assert.equal(new Set(a.rechts).size, n);
    assert.deepEqual([...a.partner].sort((x, y) => x - y), [...Array(n).keys()]);
    const erlaubt = a.thema === 'gemischt' ? allePaare : PAAR_THEMEN[a.thema].paare;
    a.links.forEach((l, i) => assert.ok(istPaar(erlaubt, l, a.rechts[a.partner[i]]), `${l} – ${a.rechts[a.partner[i]]}`));
  });
});

test('rechts liegt nicht in derselben Reihenfolge wie links', () => {
  fuerAlle(paare, (a) => assert.ok(a.partner.some((p, i) => p !== i)));
});

test('nur Stufe 5 mischt die Themen', () => {
  fuerAlle(paare, (a, stufe) => assert.equal(a.thema === 'gemischt', stufe === 5));
});
