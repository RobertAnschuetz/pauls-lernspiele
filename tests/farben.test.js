import test from 'node:test';
import assert from 'node:assert/strict';
import farben, { MISCHUNGEN, MISCHUNGEN_SCHWER, mische } from '../app/js/spiele/farben.js';
import { FARBEN } from '../app/js/kern/formen.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const GRUND = ['orange', 'gruen', 'lila'];
const ALLE_MISCHUNGEN = [...MISCHUNGEN, ...MISCHUNGEN_SCHWER];
const paar = (p) => [p[0], p[1]].sort().join('+');
const inTabelle = (tabelle, a, b) => tabelle.some(m => paar(m) === paar([a, b]));
// Abstand zweier Farben nach ihren Farbwerten, und alle Töne außer Weiß und Schwarz.
const werte = (farbe) => [1, 3, 5].map(i => parseInt(FARBEN[farbe].slice(i, i + 2), 16));
const abstand = (a, b) => Math.hypot(...werte(a).map((w, i) => w - werte(b)[i]));
const TOENE = Object.keys(FARBEN).filter(f => f !== 'weiss' && f !== 'schwarz');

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

test('die schweren Mischungen: hell, dunkel und Braun, jede Zielfarbe und jedes Farbpaar nur einmal', () => {
  assert.equal(mische('rot', 'schwarz'), 'dunkelrot');
  assert.equal(mische('schwarz', 'blau'), 'dunkelblau');
  assert.equal(mische('gruen', 'schwarz'), 'dunkelgruen');
  assert.equal(mische('gruen', 'weiss'), 'hellgruen');
  assert.equal(mische('gruen', 'rot'), 'braun');
  assert.equal(MISCHUNGEN_SCHWER.length, 5);
  for (const m of MISCHUNGEN_SCHWER) for (const name of m) assert.ok(FARBEN[name], name);
  // Sonst wäre „Welche zwei Farben ergeben …?" mehrdeutig.
  assert.equal(new Set(ALLE_MISCHUNGEN.map(m => m[2])).size, ALLE_MISCHUNGEN.length);
  assert.equal(new Set(ALLE_MISCHUNGEN.map(paar)).size, ALLE_MISCHUNGEN.length);
  // Keine zwei Farben sehen genau gleich aus.
  assert.equal(new Set(Object.values(FARBEN)).size, Object.keys(FARBEN).length);
});

test('je Stufe kommen die vorgesehenen Arten vor', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(farben, (a, stufe) => {
    arten[stufe - 1].add(a.art);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
  });
  assert.deepEqual(arten.map(m => [...m].sort().join('+')),
    ['gleich', 'mischen', 'mischen', 'mischen+rueckwaerts', 'rueckwaerts',
      'rueckwaerts', 'rueckwaerts', 'gleich', 'mischen', 'rueckwaerts']);
});

test('gleich: vier verschiedene Farben (Stufe 8: sechs), die gesuchte ist dabei', () => {
  fuerAlle(farben, (a, stufe) => {
    if (a.art !== 'gleich') return;
    const anzahl = stufe === 1 ? 4 : 6;
    assert.equal(a.auswahl.length, anzahl);
    assert.equal(new Set(a.auswahl).size, anzahl);
    assert.equal(a.auswahl[a.richtig], a.farbe);
    for (const f of a.auswahl) assert.ok(FARBEN[f], f);
  });
});

test('Stufe 8: die falschen Töpfe haben die Töne, die der gesuchten Farbe am ähnlichsten sehen', () => {
  const gesucht = new Set();
  fuerAlle(farben, (a, stufe) => {
    if (stufe !== 8) return;
    gesucht.add(a.farbe);
    assert.ok(TOENE.includes(a.farbe));
    const falsche = a.auswahl.filter(f => f !== a.farbe);
    assert.equal(falsche.length, 5);
    for (const f of falsche) assert.ok(TOENE.includes(f), f);
    // Kein Ton, der nicht zur Wahl steht, ist der gesuchten Farbe näher als einer der gezeigten.
    const weitester = Math.max(...falsche.map(f => abstand(f, a.farbe)));
    for (const f of TOENE) {
      if (f !== a.farbe && !falsche.includes(f)) assert.ok(abstand(f, a.farbe) >= weitester, f);
    }
  });
  assert.equal(gesucht.size, TOENE.length);
});

test('mischen: die richtige Antwort ist das Ergebnis aus der Tabelle', () => {
  fuerAlle(farben, (a, stufe) => {
    if (a.art !== 'mischen') return;
    assert.equal(a.auswahl.length, stufe === 2 ? 3 : stufe === 9 ? 5 : 4);
    assert.equal(new Set(a.auswahl).size, a.auswahl.length);
    assert.ok(mische(a.a, a.b));
    assert.equal(a.auswahl[a.richtig], mische(a.a, a.b));
    for (const f of a.auswahl) assert.ok(FARBEN[f], f);
    if (stufe === 2) assert.ok(GRUND.includes(a.auswahl[a.richtig]));
    // Bis Stufe 4 kommen nur die einfachen Mischungen vor.
    if (stufe < 9) assert.ok(inTabelle(MISCHUNGEN, a.a, a.b), `${a.a}+${a.b}`);
  });
});

test('Stufe 9: auch schwere Mischungen, die Zutaten stehen nicht zur Wahl, die Fallen sind ähnliche Töne', () => {
  let schwere = 0, einfache = 0;
  fuerAlle(farben, (a, stufe) => {
    if (stufe !== 9) return;
    if (inTabelle(MISCHUNGEN_SCHWER, a.a, a.b)) schwere++; else einfache++;
    assert.ok(!a.auswahl.includes(a.a) && !a.auswahl.includes(a.b));
    const ergebnis = mische(a.a, a.b);
    const falsche = a.auswahl.filter(f => f !== ergebnis);
    for (const f of falsche) assert.ok(TOENE.includes(f), f);
    // Die Fallen gehören zu den sechs Tönen, die dem Ergebnis am ähnlichsten sehen.
    const naechste = TOENE.filter(f => f !== ergebnis).sort((x, y) => abstand(x, ergebnis) - abstand(y, ergebnis)).slice(0, 6);
    for (const f of falsche) assert.ok(naechste.includes(f), `${f} ist ${ergebnis} nicht ähnlich`);
  });
  assert.ok(schwere > 50 && einfache > 50, `${schwere} schwere, ${einfache} einfache`);
});

test('rueckwaerts: genau ein Farbpaar ergibt die Zielfarbe', () => {
  fuerAlle(farben, (a, stufe) => {
    if (a.art !== 'rueckwaerts') return;
    assert.equal(a.auswahl.length, [0, 0, 0, 3, 4, 5, 6, 0, 0, 6][stufe - 1]);
    const ergebnisse = a.auswahl.map(([x, y]) => mische(x, y));
    assert.equal(ergebnisse[a.richtig], a.ziel);
    assert.equal(ergebnisse.filter(e => e === a.ziel).length, 1);
    assert.equal(new Set(a.auswahl.map(p => [...p].sort().join('+'))).size, a.auswahl.length);
    // Jedes Paar zur Wahl ist eine echte Mischung; bis Stufe 7 nur aus der einfachen Tabelle.
    for (const [x, y] of a.auswahl) {
      assert.ok(FARBEN[x] && FARBEN[y]);
      assert.ok(inTabelle(stufe < 10 ? MISCHUNGEN : ALLE_MISCHUNGEN, x, y), `${x}+${y}`);
    }
  });
});

test('Stufe 10: auch die schweren Mischungen sind gesucht und liegen als Falle dabei', () => {
  const ziele = new Set();
  let mitSchwererFalle = 0;
  fuerAlle(farben, (a, stufe) => {
    if (stufe !== 10) return;
    ziele.add(a.ziel);
    if (a.auswahl.some(([x, y], i) => i !== a.richtig && inTabelle(MISCHUNGEN_SCHWER, x, y))) mitSchwererFalle++;
  });
  assert.equal(ziele.size, ALLE_MISCHUNGEN.length);
  assert.ok(mitSchwererFalle > 150, `nur ${mitSchwererFalle}`);
});

test('die Ansage nennt beim Mischen beide Farben beim Namen', () => {
  const a = farben.neueAufgabe(2, { zahl: () => 0, ganz: (min) => min, wahl: (l) => l[0], mische: (l) => [...l], stichprobe: (l, n) => l.slice(0, n) });
  assert.match(a.ansage, /Rot|Blau|Gelb/);
});
