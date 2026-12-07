import test from 'node:test';
import assert from 'node:assert/strict';
import schatten from '../app/js/spiele/schatten.js';
import { gruppeVon } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const VIERTEL = [0, 90, 180, 270], ACHTEL = [0, 45, 90, 135, 180, 225, 270, 315];

test('Anzahl je Stufe, alle verschieden, die Lösung ist der Schatten des Bildes', () => {
  fuerAlle(schatten, (a, stufe) => {
    assert.equal(a.schatten.length, [3, 4, 5, 6, 6, 7, 8, 8, 8, 8][stufe - 1]);
    assert.equal(new Set(a.schatten).size, a.schatten.length);
    assert.ok(a.richtig >= 0 && a.richtig < a.schatten.length);
    assert.equal(a.schatten[a.richtig], a.bild);
    // Genau eine Karte zeigt das gesuchte Bild.
    assert.equal(a.schatten.filter(s => s === a.bild).length, 1);
    assert.equal(a.gedreht.length, a.schatten.length);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
  });
});

test('Stufe 1: Schatten aus verschiedenen Gruppen; ab Stufe 3: alle aus der Gruppe des Bildes', () => {
  fuerAlle(schatten, (a, stufe) => {
    const gruppen = a.schatten.map(gruppeVon);
    for (const g of gruppen) assert.ok(g);
    if (stufe === 1) assert.equal(new Set(gruppen).size, a.schatten.length);
    if (stufe >= 3) assert.equal(new Set(gruppen).size, 1);
  });
});

test('bis Stufe 4 steht alles gerade, ab Stufe 5 sind die Schatten gedreht, auf Stufe 8 auch schräg', () => {
  const gedrehte = Array(10).fill(0), schraege = Array(10).fill(0);
  fuerAlle(schatten, (a, stufe) => {
    if (stufe < 5 || stufe === 9) assert.ok(a.gedreht.every(g => g === 0));
    else for (const g of a.gedreht) assert.ok((stufe === 8 ? ACHTEL : VIERTEL).includes(g), `Drehung ${g}`);
    if (a.gedreht.some(g => g !== 0)) gedrehte[stufe - 1]++;
    if (a.gedreht.some(g => g % 90 !== 0)) schraege[stufe - 1]++;
  });
  for (const stufe of [5, 6, 7, 8, 10]) assert.ok(gedrehte[stufe - 1] > 150, `Stufe ${stufe}: ${gedrehte[stufe - 1]}`);
  assert.ok(schraege[7] > 150, `Stufe 8: nur ${schraege[7]} mit schrägen Schatten`);
});

test('nur auf Stufe 8 sind manche Schatten gespiegelt', () => {
  let gemischt = 0;
  fuerAlle(schatten, (a, stufe) => {
    if (stufe !== 8) { assert.equal(a.gespiegelt, undefined); return; }
    assert.equal(a.gespiegelt.length, a.schatten.length);
    for (const g of a.gespiegelt) assert.equal(typeof g, 'boolean');
    if (a.gespiegelt.includes(true) && a.gespiegelt.includes(false)) gemischt++;
  });
  assert.ok(gemischt > 150, `nur ${gemischt}`);
});

test('ab Stufe 9 umgekehrt: ein verdrehter Schatten, gesucht ist das Bild', () => {
  const drehungen = new Set(), spiegel = new Set();
  let verdrehteBilder = 0;
  fuerAlle(schatten, (a, stufe) => {
    if (stufe < 9) {
      assert.equal(a.umgekehrt, undefined);
      assert.equal(a.vorbild, undefined);
      assert.match(a.ansage, /Welcher Schatten/);
      return;
    }
    assert.equal(a.umgekehrt, true);
    assert.match(a.ansage, /Welches Bild/);
    assert.ok(ACHTEL.includes(a.vorbild.gedreht));
    assert.equal(typeof a.vorbild.gespiegelt, 'boolean');
    drehungen.add(a.vorbild.gedreht);
    spiegel.add(a.vorbild.gespiegelt);
    // Die Bilder zur Auswahl stehen auf Stufe 9 gerade, auf Stufe 10 sind auch sie verdreht.
    if (stufe === 10 && a.gedreht.some(g => g !== 0)) verdrehteBilder++;
  });
  assert.equal(drehungen.size, 8);
  assert.equal(spiegel.size, 2);
  assert.ok(verdrehteBilder > 150);
});
