import test from 'node:test';
import assert from 'node:assert/strict';
import sudoku, { zaehleLoesungen, einheiten } from '../app/js/spiele/sudoku.js';
import { fuerAlle } from './hilfe.js';

const LUECKEN = [4, 6, 8, 10, 14];

test('die Lösung hat in jeder Zeile, Spalte und jedem Block jedes Bild genau einmal', () => {
  fuerAlle(sudoku, (a, stufe) => {
    const n = a.groesse;
    assert.equal(n, stufe === 5 ? 6 : 4);
    assert.equal(a.symbole.length, n);
    assert.equal(new Set(a.symbole).size, n);
    assert.equal(a.loesung.length, n * n);
    const alle = einheiten(n);
    assert.equal(alle.length, 3 * n);
    for (const einheit of alle) {
      assert.deepEqual(einheit.map(i => a.loesung[i]).sort(), [...Array(n).keys()]);
    }
  }, 60);
});

test('die Vorgabe stimmt mit der Lösung überein und hat die Lücken der Stufe', () => {
  fuerAlle(sudoku, (a, stufe) => {
    assert.equal(a.vorgabe.length, a.loesung.length);
    a.vorgabe.forEach((v, i) => { if (v !== null) assert.equal(v, a.loesung[i]); });
    assert.equal(a.vorgabe.filter(v => v === null).length, LUECKEN[stufe - 1]);
  }, 60);
});

test('die Vorgabe hat genau eine Lösung', () => {
  fuerAlle(sudoku, (a) => {
    assert.equal(zaehleLoesungen(a.vorgabe, a.groesse), 1);
  }, 60);
});

test('zaehleLoesungen erkennt mehrdeutige und unlösbare Vorgaben', () => {
  assert.ok(zaehleLoesungen(Array(16).fill(null), 4) >= 2);
  assert.equal(zaehleLoesungen([0, 0, ...Array(14).fill(null)], 4), 0);
});

test('Blöcke: 2×2 im Vierer, 2 Zeilen × 3 Spalten im Sechser', () => {
  assert.ok(einheiten(4).some(e => e.join() === '0,1,4,5'));
  assert.ok(einheiten(6).some(e => e.join() === '0,1,2,6,7,8'));
});
