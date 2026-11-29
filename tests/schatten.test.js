import test from 'node:test';
import assert from 'node:assert/strict';
import schatten from '../app/js/spiele/schatten.js';
import { gruppeVon } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

test('Anzahl je Stufe, alle verschieden, die Lösung ist der Schatten des Bildes', () => {
  fuerAlle(schatten, (a, stufe) => {
    assert.equal(a.schatten.length, [3, 4, 5, 6, 6][stufe - 1]);
    assert.equal(new Set(a.schatten).size, a.schatten.length);
    assert.equal(a.schatten[a.richtig], a.bild);
    assert.equal(a.gedreht.length, a.schatten.length);
  });
});

test('Stufe 1: Schatten aus verschiedenen Gruppen; ab Stufe 3: alle aus der Gruppe des Bildes', () => {
  fuerAlle(schatten, (a, stufe) => {
    const gruppen = a.schatten.map(gruppeVon);
    if (stufe === 1) assert.equal(new Set(gruppen).size, a.schatten.length);
    if (stufe >= 3) assert.equal(new Set(gruppen).size, 1);
  });
});

test('nur auf Stufe 5 sind die Schatten gedreht', () => {
  let gedrehte = 0;
  fuerAlle(schatten, (a, stufe) => {
    for (const g of a.gedreht) assert.ok([0, 90, 180, 270].includes(g));
    if (stufe < 5) assert.ok(a.gedreht.every(g => g === 0));
    else if (a.gedreht.some(g => g !== 0)) gedrehte++;
  });
  assert.ok(gedrehte > 150);
});
