import test from 'node:test';
import assert from 'node:assert/strict';
import sortieren from '../app/js/spiele/sortieren.js';
import { SORTIER_THEMEN, SORTIER_THEMEN_DREI } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

test('Anzahl je Stufe, beide Körbe besetzt, alles aus dem Thema', () => {
  fuerAlle(sortieren, (a, stufe) => {
    // Bis Stufe 7 zwei Körbe, ab Stufe 8 drei.
    const thema = (stufe >= 8 ? SORTIER_THEMEN_DREI : SORTIER_THEMEN)[a.thema];
    assert.ok(thema, a.thema);
    assert.deepEqual(a.koerbe, thema.koerbe);
    assert.equal(a.koerbe.length, stufe >= 8 ? 3 : 2);
    assert.equal(a.ansage, thema.ansage);
    assert.equal(a.dinge.length, [4, 5, 6, 7, 8, 9, 10, 6, 8, 10][stufe - 1]);
    assert.ok(a.dinge.some(d => d.korb === 0) && a.dinge.some(d => d.korb === 1));
    // Jeder Korb ist besetzt, und kein Ding gehört in einen Korb, den es nicht gibt.
    a.koerbe.forEach((_, korb) => assert.ok(a.dinge.some(d => d.korb === korb), `Korb ${korb} bleibt leer`));
    for (const d of a.dinge) assert.ok(Number.isInteger(d.korb) && d.korb >= 0 && d.korb < a.koerbe.length);
    assert.equal(new Set(a.dinge.map(d => d.emoji)).size, a.dinge.length);
    for (const d of a.dinge) assert.ok(thema.dinge[d.korb].includes(d.emoji), d.emoji);
    // Jedes Ding passt in genau einen Korb.
    for (const d of a.dinge) assert.equal(thema.dinge.filter(liste => liste.includes(d.emoji)).length, 1, d.emoji);
  });
});

test('warum sagt zu jedem Ding den Satz seines Korbs', () => {
  fuerAlle(sortieren, (a) => {
    assert.equal(a.warum.length, a.dinge.length);
    a.dinge.forEach((d, i) => {
      assert.equal(a.warum[i], a.koerbe[d.korb].satz);
      assert.ok(typeof a.warum[i] === 'string' && a.warum[i].length > 0);
    });
    for (const k of a.koerbe) assert.ok(k.symbol && k.wort && k.satz && k.hier);
  });
});

test('alle vier Themen kommen vor, ab Stufe 8 die vier Themen mit drei Körben', () => {
  const zwei = new Set(), drei = new Set();
  fuerAlle(sortieren, (a, stufe) => (stufe >= 8 ? drei : zwei).add(a.thema));
  assert.deepEqual([...zwei].sort(), Object.keys(SORTIER_THEMEN).sort());
  assert.equal(zwei.size, 4);
  assert.deepEqual([...drei].sort(), Object.keys(SORTIER_THEMEN_DREI).sort());
  assert.equal(drei.size, 4);
});

test('die Dinge liegen nicht nach Körben geordnet', () => {
  let gemischt = 0, alle = 0;
  fuerAlle(sortieren, (a) => {
    alle++;
    // Geordnet hieße: erst alle Dinge des einen Korbs, dann alle des nächsten.
    const folge = a.dinge.map(d => d.korb).join('');
    if (!/^(\d)\1*((?!\1)\d)\2*((?!\1|\2)\d)?\3*$/.test(folge)) gemischt++;
  });
  assert.ok(gemischt / alle > 0.5, `${gemischt}/${alle}`);
});
