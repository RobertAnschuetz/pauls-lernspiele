import test from 'node:test';
import assert from 'node:assert/strict';
import zaehlen from '../app/js/spiele/zaehlen.js';
import { fuerAlle } from './hilfe.js';

const HOECHSTENS = [5, 10, 12, 20, 20];
const ERLAUBT = [['zaehle'], ['zaehle', 'mehr'], ['zaehle', 'mehr'], ['zaehle', 'plus'], ['mehr', 'plus', 'minus']];

const pruefeAuswahl = (a, richtig, grenze) => {
  assert.equal(a.auswahl.length, 3);
  assert.equal(new Set(a.auswahl).size, 3);
  assert.ok(a.auswahl.includes(richtig));
  for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0 && n <= grenze, `Auswahl ${n}`);
  assert.deepEqual([...a.auswahl].sort((x, y) => x - y), a.auswahl, 'aufsteigend sortiert');
};

test('je Stufe kommen genau die vorgesehenen Aufgabenarten vor', () => {
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(zaehlen, (a, stufe) => arten[stufe - 1].add(a.art));
  arten.forEach((menge, i) => assert.deepEqual([...menge].sort(), [...ERLAUBT[i]].sort(), `Stufe ${i + 1}`));
});

test('zaehle: Anzahl im Bereich der Stufe, Auswahl enthält sie', () => {
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'zaehle') return;
    assert.ok(a.anzahl >= 1 && a.anzahl <= HOECHSTENS[stufe - 1]);
    if (stufe === 4) assert.ok(a.anzahl >= 8);
    pruefeAuswahl(a, a.anzahl, HOECHSTENS[stufe - 1]);
    assert.ok(!a.auswahl.includes(0));
  });
});

test('mehr: nie gleich viele, richtig zeigt auf die größere Seite', () => {
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'mehr') return;
    const { links, rechts } = a;
    assert.notEqual(links.anzahl, rechts.anzahl);
    assert.equal(a.richtig, links.anzahl > rechts.anzahl ? 'links' : 'rechts');
    for (const s of [links, rechts]) assert.ok(s.anzahl >= 1 && s.anzahl <= HOECHSTENS[stufe - 1]);
    const unterschied = Math.abs(links.anzahl - rechts.anzahl);
    if (stufe === 3) assert.ok(unterschied <= 2);
    if (stufe === 5) assert.equal(unterschied, 1);
  });
});

test('plus: Summe höchstens 10, Ergebnis stimmt', () => {
  fuerAlle(zaehlen, (a) => {
    if (a.art !== 'plus') return;
    assert.ok(a.a >= 1 && a.b >= 1);
    assert.equal(a.ergebnis, a.a + a.b);
    assert.ok(a.ergebnis <= 10);
    pruefeAuswahl(a, a.ergebnis, 12);
  });
});

test('minus: es bleibt nie weniger als nichts, Ergebnis stimmt', () => {
  fuerAlle(zaehlen, (a) => {
    if (a.art !== 'minus') return;
    assert.ok(a.a >= 2 && a.a <= 10 && a.b >= 1 && a.b <= a.a);
    assert.equal(a.ergebnis, a.a - a.b);
    pruefeAuswahl(a, a.ergebnis, 10);
  });
});
