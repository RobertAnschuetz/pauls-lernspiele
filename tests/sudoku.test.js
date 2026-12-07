import test from 'node:test';
import assert from 'node:assert/strict';
import sudoku, { zaehleLoesungen, einheiten } from '../app/js/spiele/sudoku.js';
import { fuerAlle } from './hilfe.js';

const LUECKEN = [4, 6, 8, 10, 14, 16, 18, 20, 22, 24];

test('die Lösung hat in jeder Zeile, Spalte und jedem Block jedes Bild genau einmal', () => {
  fuerAlle(sudoku, (a, stufe) => {
    const n = a.groesse;
    assert.equal(n, stufe >= 5 ? 6 : 4);
    assert.equal(a.symbole.length, n);
    assert.equal(new Set(a.symbole).size, n);
    assert.equal(a.loesung.length, n * n);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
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

test('ab Stufe 6: 6×6 mit mehr Lücken als auf Stufe 5, und in jede Lücke passt nur ein Bild', () => {
  fuerAlle(sudoku, (a, stufe) => {
    if (stufe < 6) return;
    assert.equal(a.groesse, 6);
    const luecken = a.vorgabe.filter(v => v === null).length;
    assert.ok(luecken > 14 && luecken <= 24);
    // Füllt man die Lücken mit der Lösung, ist das Feld ein gültiges Sudoku ohne Doppelte.
    const voll = a.vorgabe.map((v, i) => v ?? a.loesung[i]);
    assert.equal(zaehleLoesungen(voll, 6), 1);
    // Jede Lücke hat genau ein Bild, das hineingehört: Ein anderes Bild macht das Rätsel unlösbar.
    const erste = a.vorgabe.indexOf(null);
    for (let wert = 0; wert < 6; wert++) {
      const probe = [...a.vorgabe];
      probe[erste] = wert;
      assert.equal(zaehleLoesungen(probe, 6), wert === a.loesung[erste] ? 1 : 0);
    }
    // Höchstens ein Bild fehlt ganz, sonst wären zwei Bilder vertauschbar.
    assert.ok(new Set(a.vorgabe.filter(v => v !== null)).size >= 5);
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
