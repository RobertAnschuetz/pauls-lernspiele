import test from 'node:test';
import assert from 'node:assert/strict';
import wuerfel from '../app/js/spiele/wuerfel.js';
import zahlenreihe from '../app/js/spiele/zahlenreihe.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const pruefeAuswahl = (a, richtig) => {
  assert.equal(a.auswahl.length, 3);
  assert.equal(new Set(a.auswahl).size, 3);
  assert.ok(a.auswahl.includes(richtig), `${richtig} fehlt in ${a.auswahl}`);
  assert.deepEqual([...a.auswahl].sort((x, y) => x - y), a.auswahl);
  for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0);
};
const ohnePlatzhalter = (a) => {
  for (const text of [a.ansage, a.erklaerung]) {
    assert.equal(typeof text, 'string');
    assert.ok(text.length >= 6, text);
    assert.doesNotMatch(text, /undefined|NaN|null/);
  }
};

// ---------- Würfelblick ----------

const WUERFEL = [1, 2, 2, 1, 2, 2, 3, 3, 3, 3];
// Wie lange die Würfel zu sehen sind (0 = sie bleiben offen liegen).
const SICHTBAR = [0, 0, 0, 1600, 1600, 1200, 0, 1600, 1200, 900];

test('wuerfel: ein, zwei oder drei Würfel je Stufe, Ergebnis ist die Summe der Augen', () => {
  fuerAlle(wuerfel, (a, stufe) => {
    const anzahl = WUERFEL[stufe - 1];
    assert.equal(a.wuerfel.length, anzahl);
    for (const w of a.wuerfel) assert.ok(Number.isInteger(w) && w >= 1 && w <= 6);
    assert.equal(a.ergebnis, a.wuerfel.reduce((s, w) => s + w, 0));
    if (stufe === 2) assert.ok(a.ergebnis <= 6);
    if (stufe <= 5) assert.equal(a.blitz, stufe >= 4);
    pruefeAuswahl(a, a.ergebnis);
    assert.ok(!a.auswahl.includes(0));
    // Zur Wahl steht nur, was die Würfel überhaupt zeigen können.
    for (const n of a.auswahl) assert.ok(n >= anzahl && n <= 6 * anzahl, `Auswahl ${n} bei ${anzahl} Würfeln`);
    for (const n of a.auswahl) assert.ok(Math.abs(n - a.ergebnis) <= 2, `Auswahl ${n} liegt zu weit von ${a.ergebnis}`);
    assert.equal(a.art, ['einer', 'zwei', 'drei'][anzahl - 1]);
    ohnePlatzhalter(a);
  });
});

test('wuerfel: Blitzblick und Dauer je Stufe', () => {
  fuerAlle(wuerfel, (a, stufe) => {
    assert.equal(a.sichtbar, SICHTBAR[stufe - 1]);
    assert.equal(a.blitz, SICHTBAR[stufe - 1] > 0);
    assert.equal(a.ansage.startsWith('Schau schnell hin!'), a.blitz);
  });
});

test('wuerfel: auf Stufe 9 und 10 liegen die Antworten direkt neben der richtigen', () => {
  fuerAlle(wuerfel, (a, stufe) => {
    if (stufe < 9) return;
    const e = a.ergebnis;
    // Am Rand (3 oder 18) gibt es nur eine Nachbarzahl; dann rückt die übernächste nach.
    const erwartet = e === 3 ? [3, 4, 5] : e === 18 ? [16, 17, 18] : [e - 1, e, e + 1];
    assert.deepEqual(a.auswahl, erwartet);
  });
});

test('wuerfel: drei Würfel werden in zwei Schritten erklärt', () => {
  fuerAlle(wuerfel, (a) => {
    if (a.wuerfel.length !== 3) return;
    assert.ok(a.ansage.includes('zusammen'));
    assert.equal(a.erklaerung.split('. ').length, 2);
  });
});

test('wuerfel: alle Augenzahlen von 1 bis 6 kommen vor', () => {
  const gesehen = new Set();
  fuerAlle(wuerfel, (a) => a.wuerfel.forEach(w => gesehen.add(w)));
  assert.equal(gesehen.size, 6);
});

test('wuerfel: mit drei Würfeln kommen kleine und große Summen vor', () => {
  const summen = new Set();
  fuerAlle(wuerfel, (a) => { if (a.wuerfel.length === 3) summen.add(a.ergebnis); });
  assert.ok(Math.min(...summen) <= 5 && Math.max(...summen) >= 16, [...summen].join());
});

// ---------- Zahlenreihe ----------

const HOECHSTENS = [5, 5, 10, 20, 30, 30, 50, 50, 100, 100];
const LAENGE = [4, 4, 5, 5, 5, 6, 5, 5, 5, 6];
const SCHRITTE = ['1', '-1', '-1,1', '-1,1', '-2,2,5', '-5,-2,2,5', '-5,5,10', '-3,-2,2,3', '-10,-5,-2,2,5,10', '-10,-5,-3,-2,2,3,5,10'];
// Alle Lücken einer Aufgabe: die erste und, auf Stufe 10, eine weitere. Jede hat ihre eigene Auswahl.
const luecken = (a) => [{ luecke: a.luecke, auswahl: a.auswahl }, ...(a.weitere ?? [])];

test('zahlenreihe: gleichmäßige Schritte, eine Lücke, Zahlenraum je Stufe', () => {
  fuerAlle(zahlenreihe, (a, stufe) => {
    assert.ok(a.folge.length >= 4 && a.folge.length <= 6);
    assert.equal(a.folge.length, LAENGE[stufe - 1]);
    assert.notEqual(a.schritt, 0);
    for (let i = 1; i < a.folge.length; i++) assert.equal(a.folge[i] - a.folge[i - 1], a.schritt);
    for (const n of a.folge) assert.ok(Number.isInteger(n) && n >= 0 && n <= HOECHSTENS[stufe - 1], `Zahl ${n}`);
    assert.ok(Number.isInteger(a.luecke) && a.luecke >= 0 && a.luecke < a.folge.length);
    pruefeAuswahl(a, a.folge[a.luecke]);
    assert.equal(a.weitere === undefined, stufe < 10, 'eine zweite Lücke gibt es nur auf Stufe 10');
    assert.equal(a.art, a.schritt === 1 ? 'vor' : a.schritt === -1 ? 'zurueck' : 'sprung');
    ohnePlatzhalter(a);
  });
});

test('zahlenreihe: Schritte je Stufe', () => {
  const schritte = STUFEN.map(() => new Set());
  fuerAlle(zahlenreihe, (a, stufe) => schritte[stufe - 1].add(a.schritt));
  assert.deepEqual(schritte.map(m => [...m].sort((x, y) => x - y).join(',')), SCHRITTE);
});

test('zahlenreihe: Fünfer- und Zehnerschritte beginnen auf einer glatten Zahl', () => {
  let gesehen = 0;
  fuerAlle(zahlenreihe, (a) => {
    const weite = Math.abs(a.schritt);
    if (weite < 5) return;
    gesehen++;
    for (const n of a.folge) assert.equal(n % weite, 0, `${n} passt nicht in die ${weite}er-Reihe`);
  }, 400);
  assert.ok(gesehen > 100);
});

test('zahlenreihe: der Zahlenraum der höheren Stufen wird auch ausgenutzt', () => {
  const groesste = STUFEN.map(() => 0);
  fuerAlle(zahlenreihe, (a, stufe) => { groesste[stufe - 1] = Math.max(groesste[stufe - 1], ...a.folge); }, 400);
  assert.deepEqual(groesste, HOECHSTENS);
});

test('zahlenreihe: auf Stufe 1 und 2 ist die Lücke nie ganz vorn', () => {
  fuerAlle(zahlenreihe, (a, stufe) => { if (stufe <= 2) assert.ok(a.luecke >= 1); });
});

test('zahlenreihe: links und rechts der Lücke ist mindestens eine Zahl zu sehen, wenn sie nicht am Rand liegt', () => {
  fuerAlle(zahlenreihe, (a) => {
    // Es bleiben mindestens drei sichtbare Zahlen, sonst ist der Schritt nicht zu erkennen.
    assert.ok(a.folge.length - luecken(a).length >= 3);
    // Irgendwo stehen zwei sichtbare Zahlen direkt nebeneinander: Dort lässt sich der Schritt ablesen.
    const offen = new Set(luecken(a).map(l => l.luecke));
    assert.ok(a.folge.some((_, i) => i > 0 && !offen.has(i) && !offen.has(i - 1)), `Lücken ${[...offen]}`);
  });
});

test('zahlenreihe Stufe 10: zwei Lücken, nicht nebeneinander, jede mit eigener Auswahl', () => {
  fuerAlle(zahlenreihe, (a, stufe) => {
    if (stufe !== 10) return;
    assert.equal(a.weitere.length, 1);
    const [erste, zweite] = luecken(a);
    assert.ok(Number.isInteger(zweite.luecke) && zweite.luecke < a.folge.length);
    assert.ok(zweite.luecke - erste.luecke >= 2, `Lücken ${erste.luecke} und ${zweite.luecke} liegen nebeneinander oder falsch herum`);
    for (const l of [erste, zweite]) {
      pruefeAuswahl(l, a.folge[l.luecke]);
      assert.equal(l.auswahl.filter(n => n === a.folge[l.luecke]).length, 1);
    }
    // Die Antwort der einen Lücke ist nie eine falsche Antwort der anderen.
    assert.ok(!erste.auswahl.includes(a.folge[zweite.luecke]));
    assert.ok(!zweite.auswahl.includes(a.folge[erste.luecke]));
    assert.ok(a.ansage.includes('Zwei Zahlen fehlen'));
    assert.ok(a.erklaerung.includes(String(a.folge[erste.luecke])) || a.folge[erste.luecke] <= 20);
  }, 400);
});

// Prüfung 30.11.
test('zahlenreihe: keine falsche Antwort steht schon in der Reihe', () => {
  fuerAlle(zahlenreihe, (a) => {
    for (const l of luecken(a)) {
      const richtig = a.folge[l.luecke];
      for (const n of l.auswahl) if (n !== richtig) assert.ok(!a.folge.includes(n), `${n} steht schon in ${a.folge}`);
    }
  }, 600);
});

// Die falschen Antworten dürfen knapp über den Zahlenraum hinausragen (wie schon auf Stufe 5: 35 bei Reihen bis 30),
// aber nie weiter als zwei Fünferschritte.
test('zahlenreihe: die Auswahl bleibt in der Nähe des Zahlenraums', () => {
  fuerAlle(zahlenreihe, (a, stufe) => {
    for (const l of luecken(a)) for (const n of l.auswahl) assert.ok(n <= HOECHSTENS[stufe - 1] + 10, `Auswahl ${n}`);
  }, 600);
});

// Ab Stufe 6 verrät die Form der Zahl die Lösung nicht mehr: Bei Fünfer- und Zehnerschritten sind alle Antworten glatt.
test('zahlenreihe: ab Stufe 6 sind bei Fünfer- und Zehnerschritten auch die falschen Antworten glatt', () => {
  fuerAlle(zahlenreihe, (a, stufe) => {
    if (stufe < 6 || Math.abs(a.schritt) < 5) return;
    for (const l of luecken(a)) for (const n of l.auswahl) assert.equal(n % 5, 0, `Auswahl ${l.auswahl} bei ${a.folge}`);
  }, 600);
});
