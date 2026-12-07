import test from 'node:test';
import assert from 'node:assert/strict';
import paare from '../app/js/spiele/paare.js';
import { PAAR_THEMEN } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const ANZAHL = [3, 4, 5, 6, 6, 7, 8, 6, 6, 7];
const OHNE_PARTNER = [0, 0, 0, 0, 0, 0, 0, 1, 2, 2]; // so viele Bilder rechts gehören zu niemandem
const allePaare = Object.values(PAAR_THEMEN).flatMap(t => t.paare);
const istPaar = (liste, l, r) => liste.some(p => p[0] === l && p[1] === r);

test('über alle Themen ist jedes Bild nur einmal vergeben', () => {
  assert.equal(new Set(allePaare.map(p => p[0])).size, allePaare.length);
  assert.equal(new Set(allePaare.map(p => p[1])).size, allePaare.length);
});

test('Anzahl je Stufe, partner ist eine Vertauschung, jedes Paar stimmt', () => {
  fuerAlle(paare, (a, stufe) => {
    const n = ANZAHL[stufe - 1], m = n + OHNE_PARTNER[stufe - 1];
    assert.equal(a.links.length, n);
    assert.equal(a.rechts.length, m);
    assert.equal(new Set(a.links).size, n);
    assert.equal(new Set(a.rechts).size, m);
    assert.equal(a.partner.length, n);
    assert.equal(new Set(a.partner).size, n);
    for (const p of a.partner) assert.ok(Number.isInteger(p) && p >= 0 && p < m);
    // Ohne überzählige Bilder ist partner eine Vertauschung aller Plätze rechts.
    if (m === n) assert.deepEqual([...a.partner].sort((x, y) => x - y), [...Array(n).keys()]);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
    const erlaubt = a.thema === 'gemischt' ? allePaare : PAAR_THEMEN[a.thema].paare;
    a.links.forEach((l, i) => assert.ok(istPaar(erlaubt, l, a.rechts[a.partner[i]]), `${l} – ${a.rechts[a.partner[i]]}`));
  });
});

test('rechts liegt nicht in derselben Reihenfolge wie links', () => {
  fuerAlle(paare, (a) => assert.ok(a.partner.some((p, i) => p !== i)));
});

test('ab Stufe 5 sind die Themen gemischt, davor nicht', () => {
  fuerAlle(paare, (a, stufe) => assert.equal(a.thema === 'gemischt', stufe >= 5));
});

test('ab Stufe 8 liegen rechts Bilder ohne Partner, und zu jedem Bild links passt genau eines rechts', () => {
  fuerAlle(paare, (a, stufe) => {
    assert.equal(a.rechts.length > a.links.length, stufe >= 8);
    // Jedes Bild links hat rechts genau einen Partner, und partner zeigt auf ihn.
    a.links.forEach((l, i) => {
      const passende = a.rechts.map((r, k) => (istPaar(allePaare, l, r) ? k : -1)).filter(k => k !== -1);
      assert.deepEqual(passende, [a.partner[i]], l);
    });
    // Die überzähligen Bilder sind echte Bilder aus den Themen, passen aber zu keinem Bild links.
    a.rechts.forEach((r, k) => {
      if (a.partner.includes(k)) return;
      assert.ok(allePaare.some(p => p[1] === r), r);
      assert.ok(!a.links.some(l => istPaar(allePaare, l, r)), r);
    });
  });
});

test('ab Stufe 8 stehen die Bilder ohne Partner nicht immer am Ende', () => {
  let mittendrin = 0, alle = 0;
  fuerAlle(paare, (a, stufe) => {
    if (stufe < 8) return;
    alle++;
    if (Math.max(...a.partner) > a.links.length - 1) mittendrin++;
  });
  assert.ok(mittendrin / alle > 0.5, `${mittendrin}/${alle}`);
});
