import test from 'node:test';
import assert from 'node:assert/strict';
import sortieren from '../app/js/spiele/sortieren.js';
import { SORTIER_THEMEN } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

test('Anzahl je Stufe, beide Körbe besetzt, alles aus dem Thema', () => {
  fuerAlle(sortieren, (a, stufe) => {
    const thema = SORTIER_THEMEN[a.thema];
    assert.ok(thema);
    assert.deepEqual(a.koerbe, thema.koerbe);
    assert.equal(a.ansage, thema.ansage);
    assert.equal(a.dinge.length, [4, 5, 6, 7, 8][stufe - 1]);
    assert.ok(a.dinge.some(d => d.korb === 0) && a.dinge.some(d => d.korb === 1));
    assert.equal(new Set(a.dinge.map(d => d.emoji)).size, a.dinge.length);
    for (const d of a.dinge) assert.ok(thema.dinge[d.korb].includes(d.emoji), d.emoji);
  });
});

test('alle vier Themen kommen vor', () => {
  const themen = new Set();
  fuerAlle(sortieren, (a) => themen.add(a.thema));
  assert.equal(themen.size, 4);
});

test('die Dinge liegen nicht nach Körben geordnet', () => {
  let gemischt = 0, alle = 0;
  fuerAlle(sortieren, (a) => {
    alle++;
    const folge = a.dinge.map(d => d.korb).join('');
    if (!/^0+1+$|^1+0+$/.test(folge)) gemischt++;
  });
  assert.ok(gemischt / alle > 0.5, `${gemischt}/${alle}`);
});
