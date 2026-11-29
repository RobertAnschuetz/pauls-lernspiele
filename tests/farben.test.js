import test from 'node:test';
import assert from 'node:assert/strict';
import farben, { MISCHUNGEN, mische } from '../app/js/spiele/farben.js';
import { FARBEN } from '../app/js/kern/formen.js';
import { fuerAlle } from './hilfe.js';

const GRUND = ['orange', 'gruen', 'lila'];

test('die Mischtabelle stimmt und kennt nur bekannte Farben', () => {
  assert.equal(mische('rot', 'gelb'), 'orange');
  assert.equal(mische('gelb', 'rot'), 'orange');
  assert.equal(mische('blau', 'gelb'), 'gruen');
  assert.equal(mische('rot', 'blau'), 'lila');
  assert.equal(mische('rot', 'weiss'), 'rosa');
  assert.equal(mische('blau', 'weiss'), 'hellblau');
  assert.equal(mische('schwarz', 'weiss'), 'grau');
  assert.equal(mische('rot', 'rot'), null);
  assert.equal(MISCHUNGEN.length, 6);
  for (const m of MISCHUNGEN) for (const name of m) assert.ok(FARBEN[name], name);
});

test('je Stufe kommen die vorgesehenen Arten vor', () => {
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(farben, (a, stufe) => arten[stufe - 1].add(a.art));
  assert.deepEqual(arten.map(m => [...m].sort().join('+')),
    ['gleich', 'mischen', 'mischen', 'mischen+rueckwaerts', 'rueckwaerts']);
});

test('gleich: vier verschiedene Farben, die gesuchte ist dabei', () => {
  fuerAlle(farben, (a) => {
    if (a.art !== 'gleich') return;
    assert.equal(a.auswahl.length, 4);
    assert.equal(new Set(a.auswahl).size, 4);
    assert.equal(a.auswahl[a.richtig], a.farbe);
    for (const f of a.auswahl) assert.ok(FARBEN[f], f);
  });
});

test('mischen: die richtige Antwort ist das Ergebnis aus der Tabelle', () => {
  fuerAlle(farben, (a, stufe) => {
    if (a.art !== 'mischen') return;
    assert.equal(a.auswahl.length, stufe === 2 ? 3 : 4);
    assert.equal(new Set(a.auswahl).size, a.auswahl.length);
    assert.equal(a.auswahl[a.richtig], mische(a.a, a.b));
    for (const f of a.auswahl) assert.ok(FARBEN[f], f);
    if (stufe === 2) assert.ok(GRUND.includes(a.auswahl[a.richtig]));
  });
});

test('rueckwaerts: genau ein Farbpaar ergibt die Zielfarbe', () => {
  fuerAlle(farben, (a, stufe) => {
    if (a.art !== 'rueckwaerts') return;
    assert.equal(a.auswahl.length, stufe === 4 ? 3 : 4);
    const ergebnisse = a.auswahl.map(([x, y]) => mische(x, y));
    assert.equal(ergebnisse[a.richtig], a.ziel);
    assert.equal(ergebnisse.filter(e => e === a.ziel).length, 1);
    assert.equal(new Set(a.auswahl.map(p => [...p].sort().join('+'))).size, a.auswahl.length);
  });
});

test('die Ansage nennt beim Mischen beide Farben beim Namen', () => {
  const a = farben.neueAufgabe(2, { zahl: () => 0, ganz: (min) => min, wahl: (l) => l[0], mische: (l) => [...l], stichprobe: (l, n) => l.slice(0, n) });
  assert.match(a.ansage, /Rot|Blau|Gelb/);
});
