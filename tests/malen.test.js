import test from 'node:test';
import assert from 'node:assert/strict';
import malen, { pruefe, laenge, STIFTE, BLATT } from '../app/js/spiele/malen.js';
import { SPIELE } from '../app/js/spiele/index.js';
import { bereichVon } from '../app/js/kern/bereiche.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const strich = (farbe, lang, x = 100, y = 100) => ({ farbe, punkte: [[x, y], [x + lang, y]] });

test('malen: gehört zu den Spielen und zum Bereich Schreiben', () => {
  assert.ok(SPIELE.includes(malen));
  assert.equal(bereichVon('malen').id, 'schreiben');
});

test('malen: jede Aufgabe sagt, was gemalt wird, und hat einen Tipp', () => {
  fuerAlle(malen, (a) => {
    assert.equal(a.art, 'malen');
    assert.ok(a.ansage.startsWith(`Male ${a.was}. `), a.ansage);
    assert.ok(a.ansage.endsWith('tippe auf den grünen Haken.'), a.ansage);
    assert.ok(a.tipp.length > 10, a.tipp);
    assert.equal(a.erklaerung, undefined, 'ohne Erklärung: Es wird nichts vorgemacht');
    for (const text of [a.ansage, a.tipp, ...a.warum]) assert.doesNotMatch(text, /undefined|NaN|null/);
  });
});

test('malen: es beginnt einfach (Dreieck, Haus) und geht über Gesicht und Mensch weiter', () => {
  const je = STUFEN.map(() => new Set());
  fuerAlle(malen, (a, stufe) => je[stufe - 1].add(a.was));
  for (const was of ['ein Dreieck', 'ein Haus']) assert.ok(je[0].has(was), was);
  for (const was of ['ein Gesicht', 'einen Menschen']) assert.ok(je[1].has(was), was);
  for (const menge of je) assert.ok(menge.size >= 6, `nur ${menge.size} Bilder`);
  // Kein Bild kommt auf zwei Stufen vor.
  const alle = je.flatMap(m => [...m]);
  assert.equal(new Set(alle).size, alle.length);
});

test('malen: Farben nur auf Stufe 4 und 5, Anzahl nur auf Stufe 6; es wird mit der Stufe mehr verlangt', () => {
  let vorher = 0;
  const mindestens = [];
  fuerAlle(malen, (a, stufe) => {
    assert.equal(a.farben.length, stufe === 4 ? 1 : stufe === 5 ? 2 : 0);
    for (const f of a.farben) assert.ok(STIFTE.some(s => s.id === f), f);
    if (stufe === 6) assert.ok(a.anzahl >= 2 && a.anzahl <= 6); else assert.equal(a.anzahl, 1);
    mindestens[stufe - 1] = a.mindestens;
  });
  for (const m of mindestens) { assert.ok(m >= vorher); vorher = m; }
  assert.ok(mindestens[9] > mindestens[0]);
});

test('malen: die Rückmeldungen passen zur Aufgabe', () => {
  fuerAlle(malen, (a) => {
    assert.equal(a.warum.length, 1 + (a.anzahl > 1 ? 1 : 0) + a.farben.length);
    for (const f of a.farben) assert.ok(a.warum.includes(STIFTE.find(s => s.id === f).nimm));
  });
});

test('laenge: Summe der Teilstrecken', () => {
  assert.equal(laenge([]), 0);
  assert.equal(laenge([[0, 0]]), 0);
  assert.equal(laenge([[0, 0], [3, 4], [3, 14]]), 15);
});

test('pruefe: ein leeres oder fast leeres Blatt gilt nicht', () => {
  const a = { mindestens: 250, farben: [], anzahl: 1 };
  assert.equal(pruefe(a, []), 'wenig');
  assert.equal(pruefe(a, [strich('schwarz', 100)]), 'wenig');
  assert.equal(pruefe(a, [strich('schwarz', 100), strich('rot', 160)]), null);
});

test('pruefe: verlangte Farben müssen benutzt sein', () => {
  const a = { mindestens: 300, farben: ['rot', 'blau'], anzahl: 1 };
  assert.deepEqual(pruefe(a, [strich('schwarz', 400)]), { farbe: 'rot' });
  assert.deepEqual(pruefe(a, [strich('rot', 400)]), { farbe: 'blau' });
  assert.deepEqual(pruefe(a, [strich('rot', 400), strich('blau', 10)]), { farbe: 'blau' }, 'ein Tupfer reicht nicht');
  assert.equal(pruefe(a, [strich('rot', 400), strich('blau', 80)]), null);
});

test('pruefe: bei Mengen braucht es mindestens so viele Striche', () => {
  const a = { mindestens: 400, farben: [], anzahl: 3 };
  assert.equal(pruefe(a, [strich('schwarz', 500)]), 'anzahl');
  assert.equal(pruefe(a, [strich('schwarz', 200), strich('schwarz', 200), strich('schwarz', 200)]), null);
});

test('Stifte: acht verschiedene Farben, jede mit eigenem Hinweis; das Blatt ist quer', () => {
  assert.equal(STIFTE.length, 8);
  assert.equal(new Set(STIFTE.map(s => s.id)).size, 8);
  assert.equal(new Set(STIFTE.map(s => s.farbe)).size, 8);
  assert.equal(new Set(STIFTE.map(s => s.nimm)).size, 8);
  assert.ok(BLATT[0] > BLATT[1]);
});
