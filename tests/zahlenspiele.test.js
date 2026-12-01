import test from 'node:test';
import assert from 'node:assert/strict';
import wuerfel from '../app/js/spiele/wuerfel.js';
import zahlenreihe from '../app/js/spiele/zahlenreihe.js';
import { fuerAlle } from './hilfe.js';

const pruefeAuswahl = (a, richtig) => {
  assert.equal(a.auswahl.length, 3);
  assert.equal(new Set(a.auswahl).size, 3);
  assert.ok(a.auswahl.includes(richtig), `${richtig} fehlt in ${a.auswahl}`);
  assert.deepEqual([...a.auswahl].sort((x, y) => x - y), a.auswahl);
  for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0);
};

// ---------- Würfelblick ----------

test('wuerfel: ein oder zwei Würfel je Stufe, Ergebnis ist die Summe der Augen', () => {
  fuerAlle(wuerfel, (a, stufe) => {
    assert.equal(a.wuerfel.length, [1, 2, 2, 1, 2][stufe - 1]);
    for (const w of a.wuerfel) assert.ok(Number.isInteger(w) && w >= 1 && w <= 6);
    assert.equal(a.ergebnis, a.wuerfel.reduce((s, w) => s + w, 0));
    if (stufe === 2) assert.ok(a.ergebnis <= 6);
    assert.equal(a.blitz, stufe >= 4);
    pruefeAuswahl(a, a.ergebnis);
    assert.ok(!a.auswahl.includes(0));
  });
});

test('wuerfel: alle Augenzahlen von 1 bis 6 kommen vor', () => {
  const gesehen = new Set();
  fuerAlle(wuerfel, (a) => a.wuerfel.forEach(w => gesehen.add(w)));
  assert.equal(gesehen.size, 6);
});

// ---------- Zahlenreihe ----------

test('zahlenreihe: gleichmäßige Schritte, eine Lücke, Zahlenraum je Stufe', () => {
  const HOECHSTENS = [5, 5, 10, 20, 30];
  fuerAlle(zahlenreihe, (a, stufe) => {
    assert.ok(a.folge.length >= 4 && a.folge.length <= 6);
    for (let i = 1; i < a.folge.length; i++) assert.equal(a.folge[i] - a.folge[i - 1], a.schritt);
    for (const n of a.folge) assert.ok(n >= 0 && n <= HOECHSTENS[stufe - 1], `Zahl ${n}`);
    assert.ok(a.luecke >= 0 && a.luecke < a.folge.length);
    pruefeAuswahl(a, a.folge[a.luecke]);
  });
});

test('zahlenreihe: Schritte je Stufe', () => {
  const schritte = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(zahlenreihe, (a, stufe) => schritte[stufe - 1].add(a.schritt));
  assert.deepEqual(schritte.map(m => [...m].sort((x, y) => x - y).join(',')), ['1', '-1', '-1,1', '-1,1', '-2,2,5']);
});

test('zahlenreihe: auf Stufe 1 und 2 ist die Lücke nie ganz vorn', () => {
  fuerAlle(zahlenreihe, (a, stufe) => { if (stufe <= 2) assert.ok(a.luecke >= 1); });
});

test('zahlenreihe: links und rechts der Lücke ist mindestens eine Zahl zu sehen, wenn sie nicht am Rand liegt', () => {
  fuerAlle(zahlenreihe, (a) => {
    // Es bleiben mindestens drei sichtbare Zahlen, sonst ist der Schritt nicht zu erkennen.
    assert.ok(a.folge.length - 1 >= 3);
  });
});

// Prüfung 30.11.
test('zahlenreihe: keine falsche Antwort steht schon in der Reihe', () => {
  fuerAlle(zahlenreihe, (a) => {
    const richtig = a.folge[a.luecke];
    for (const n of a.auswahl) if (n !== richtig) assert.ok(!a.folge.includes(n), `${n} steht schon in ${a.folge}`);
  }, 600);
});
