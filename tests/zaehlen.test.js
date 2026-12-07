import test from 'node:test';
import assert from 'node:assert/strict';
import zaehlen from '../app/js/spiele/zaehlen.js';
import { fuerAlle, STUFEN } from './hilfe.js';

// Größte Menge beim Zählen und Vergleichen (nur dort, wo es diese Arten gibt).
const HOECHSTENS = [5, 10, 12, 20, 20, 20];
const ERLAUBT = [
  ['zaehle'], ['zaehle', 'mehr'], ['zaehle', 'mehr'], ['zaehle', 'plus'], ['mehr', 'plus', 'minus'],
  ['mehr', 'plus', 'minus'], ['plus', 'minus'], ['plus', 'minus'], ['plus', 'minus'], ['plus', 'minus'],
];
// Größtes Ergebnis beim Plusrechnen und größte Ausgangsmenge beim Minusrechnen je Stufe.
const PLUS_BIS = { 4: 10, 5: 10, 6: 12, 7: 15, 8: 20, 9: 18, 10: 18 };
const MINUS_BIS = { 5: 10, 6: 12, 7: 15, 8: 20, 9: 18, 10: 18 };
// Ab Stufe 8 liegen die Antworten dichter beieinander.
const weite = (stufe) => (stufe >= 8 ? 2 : 3);

const pruefeAuswahl = (a, richtig, grenze) => {
  assert.equal(a.auswahl.length, 3);
  assert.equal(new Set(a.auswahl).size, 3);
  assert.ok(a.auswahl.includes(richtig));
  assert.equal(a.auswahl.filter(n => n === richtig).length, 1, 'die richtige Antwort steht genau einmal da');
  for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0 && n <= grenze, `Auswahl ${n}`);
  assert.deepEqual([...a.auswahl].sort((x, y) => x - y), a.auswahl, 'aufsteigend sortiert');
};
const pruefeNaehe = (a, richtig, stufe) => {
  for (const n of a.auswahl) assert.ok(Math.abs(n - richtig) <= weite(stufe), `Auswahl ${n} liegt zu weit von ${richtig}`);
};

test('je Stufe kommen genau die vorgesehenen Aufgabenarten vor', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(zaehlen, (a, stufe) => arten[stufe - 1].add(a.art));
  arten.forEach((menge, i) => assert.deepEqual([...menge].sort(), [...ERLAUBT[i]].sort(), `Stufe ${i + 1}`));
});

test('Ansage und Erklärung sind vollständige Sätze ohne Platzhalter', () => {
  fuerAlle(zaehlen, (a) => {
    for (const text of [a.ansage, a.erklaerung]) {
      assert.equal(typeof text, 'string');
      assert.ok(text.length >= 6, text);
      assert.doesNotMatch(text, /undefined|NaN|null/);
    }
  });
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
    // Stufe 6: große Mengen (ab 12), die sich nur um eins unterscheiden.
    if (stufe === 6) {
      assert.equal(unterschied, 1);
      for (const s of [links, rechts]) assert.ok(s.anzahl >= 12, `Menge ${s.anzahl}`);
    }
    assert.notEqual(links.emoji, rechts.emoji);
  });
});

test('plus: Summe im Zahlenraum der Stufe, Ergebnis stimmt', () => {
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'plus') return;
    const teile = a.c === undefined ? [a.a, a.b] : [a.a, a.b, a.c];
    for (const n of teile) assert.ok(Number.isInteger(n) && n >= 1, `Menge ${n}`);
    assert.equal(a.ergebnis, teile.reduce((s, n) => s + n, 0));
    if (stufe <= 5) assert.ok(a.ergebnis <= 10);
    if (teile.length === 3) return; // drei Mengen: eigener Test
    assert.ok(a.ergebnis <= PLUS_BIS[stufe], `Summe ${a.ergebnis}`);
    pruefeAuswahl(a, a.ergebnis, PLUS_BIS[stufe] + 2);
    pruefeNaehe(a, a.ergebnis, stufe);
    assert.ok(!a.auswahl.includes(0));
  });
});

test('plus: drei Mengen gibt es nur auf Stufe 10, zusammen höchstens 20', () => {
  let gesehen = 0;
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'plus' || a.c === undefined) return;
    gesehen++;
    assert.equal(stufe, 10);
    for (const n of [a.a, a.b, a.c]) assert.ok(n >= 1 && n <= 8, `Menge ${n}`);
    assert.equal(a.ergebnis, a.a + a.b + a.c);
    assert.ok(a.ergebnis >= 3 && a.ergebnis <= 20, `Summe ${a.ergebnis}`);
    pruefeAuswahl(a, a.ergebnis, 22);
    pruefeNaehe(a, a.ergebnis, stufe);
    for (const n of a.auswahl) assert.ok(n >= 3, 'weniger als drei können es nicht sein');
    // Erklärt wird in zwei Schritten: erst die Zwischensumme, dann das Ergebnis.
    assert.equal(a.erklaerung.split('. ').length, 2);
  });
  assert.ok(gesehen > 20, 'drei Mengen kommen auf Stufe 10 regelmäßig vor');
});

test('plus über den Zehner (Stufe 9 und 10): zwei einstellige Mengen, zusammen mehr als zehn', () => {
  let gesehen = 0;
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'plus' || stufe < 9 || a.c !== undefined) return;
    gesehen++;
    assert.ok(a.a >= 1 && a.a <= 9 && a.b >= 1 && a.b <= 9, `${a.a} + ${a.b}`);
    assert.ok(a.a + a.b > 10, `${a.a} + ${a.b} bleibt unter dem Zehner`);
    assert.ok(a.ergebnis <= 18);
  });
  assert.ok(gesehen > 50);
});

test('minus: es bleibt nie weniger als nichts, Ergebnis stimmt', () => {
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'minus') return;
    assert.ok(Number.isInteger(a.a) && Number.isInteger(a.b));
    assert.ok(a.a >= 2 && a.a <= MINUS_BIS[stufe] && a.b >= 1 && a.b <= a.a, `${a.a} − ${a.b}`);
    assert.equal(a.ergebnis, a.a - a.b);
    assert.ok(a.ergebnis >= 0);
    pruefeAuswahl(a, a.ergebnis, MINUS_BIS[stufe]);
    pruefeNaehe(a, a.ergebnis, stufe);
  });
});

test('minus über den Zehner (Stufe 9 und 10): von mehr als zehn auf weniger als zehn', () => {
  let gesehen = 0;
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art !== 'minus' || stufe < 9) return;
    gesehen++;
    assert.ok(a.a > 10 && a.a <= 18, `Anfang ${a.a}`);
    assert.ok(a.b >= 1 && a.b <= 9, `weg gehen ${a.b}`);
    assert.ok(a.a - a.b < 10, `${a.a} − ${a.b} bleibt über dem Zehner`);
    assert.ok(a.a - a.b >= 1);
  });
  assert.ok(gesehen > 50);
});

test('der Zahlenraum der höheren Stufen wird auch ausgenutzt', () => {
  const groesste = STUFEN.map(() => 0);
  fuerAlle(zaehlen, (a, stufe) => {
    if (a.art === 'plus' || a.art === 'minus') groesste[stufe - 1] = Math.max(groesste[stufe - 1], a.art === 'plus' ? a.ergebnis : a.a);
  });
  assert.deepEqual(groesste.slice(3), [10, 10, 12, 15, 20, 18, 20]);
});
