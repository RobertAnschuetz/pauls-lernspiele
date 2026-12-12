import test from 'node:test';
import assert from 'node:assert/strict';
import malen, { pruefe, laenge, abdeckung, STIFTE, BLATT, BILD } from '../app/js/spiele/malen.js';
import { SPIELE } from '../app/js/spiele/index.js';
import { bereichVon } from '../app/js/kern/bereiche.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const strich = (farbe, lang, x = 100, y = 100) => ({ farbe, punkte: [[x, y], [x + lang, y]] });

test('malen: gehört zu den Spielen und zum Bereich Schreiben', () => {
  assert.ok(SPIELE.includes(malen));
  assert.equal(bereichVon('malen').id, 'schreiben');
});

test('malen: jede Aufgabe hat Ansage und Tipp, nichts wird vorgemacht', () => {
  fuerAlle(malen, (a, stufe) => {
    assert.equal(a.art, stufe <= 2 ? 'ergaenzen' : stufe === 3 ? 'haelfte' : 'malen');
    if (a.art === 'malen') assert.ok(a.ansage.startsWith(`Male ${a.was}. `), a.ansage);
    assert.ok(a.ansage.endsWith('tippe auf den grünen Haken.'), a.ansage);
    assert.ok(a.tipp.length > 10, a.tipp);
    assert.equal(a.erklaerung, undefined, 'ohne Erklärung: Es wird nichts vorgemacht');
    for (const text of [a.ansage, a.tipp, ...a.warum]) assert.doesNotMatch(text, /undefined|NaN|null/);
  });
});

const imFeld = (linien) => linien.every(l => l.length >= 2 && l.every(([x, y]) => x >= 0 && x <= BILD[0] && y >= 0 && y <= BILD[1]));

test('malen Stufe 1 und 2: ein Bild, dem etwas fehlt; das Haus ohne Dach ist dabei', () => {
  const je = [new Set(), new Set()];
  fuerAlle(malen, (a, stufe) => {
    if (stufe > 2) return;
    je[stufe - 1].add(a.was);
    assert.match(a.ansage, /fehl(t|en) .*\. Male (es|sie|ihn) dazu\. /, a.ansage);
    assert.ok(a.vorgabe.length >= 1 && a.fehlt.length >= 1);
    assert.ok(imFeld(a.vorgabe) && imFeld(a.fehlt), a.was);
    // Wer nichts oder nur woanders malt, ist nicht fertig; wer das Fehlende malt, schon.
    assert.equal(pruefe(a, []), 'wenig');
    assert.equal(pruefe(a, [{ farbe: 'schwarz', punkte: [[5, 5], [5, 495], [10, 495], [10, 5]] }]), 'fehlt', a.was);
    assert.equal(pruefe(a, a.fehlt.map(punkte => ({ farbe: 'schwarz', punkte }))), null, a.was);
  });
  assert.ok(je[0].has('haus-dach'));
  for (const m of je) assert.ok(m.size >= 6);
});

test('malen Stufe 1 und 2: auch etwas schief gemalt gilt, auf dem Blatt verschoben ebenso', () => {
  fuerAlle(malen, (a, stufe) => {
    if (stufe > 2) return;
    const schief = a.fehlt.map(punkte => ({ farbe: 'rot', punkte: punkte.map(([x, y]) => [x + 25, y - 20]) }));
    assert.equal(pruefe(a, schief), null, a.was);
    const verschoben = a.fehlt.map(punkte => ({ farbe: 'rot', punkte: punkte.map(([x, y]) => [x + 200, y + 22]) }));
    assert.equal(pruefe(a, verschoben, [200, 22]), null, a.was);
    assert.equal(pruefe(a, verschoben.map(s => ({ ...s, punkte: s.punkte.map(([x, y]) => [x + 300, y + 300]) })), [200, 22]), 'fehlt', a.was);
  }, 60);
});

test('malen Stufe 1 und 2: nur ein Teil des Fehlenden reicht nicht, wenn mehrere Teile fehlen', () => {
  fuerAlle(malen, (a, stufe) => {
    if (stufe > 2 || a.fehlt.length < 2) return;
    assert.equal(pruefe(a, [{ farbe: 'schwarz', punkte: a.fehlt[0] }, { farbe: 'schwarz', punkte: [[0, 499], [90, 499]] }]), 'fehlt', a.was);
  }, 60);
});

test('malen Stufe 3: die linke Hälfte ist da, die rechte ist ihr Spiegelbild', () => {
  const namen = new Set();
  fuerAlle(malen, (a, stufe) => {
    if (stufe !== 3) return;
    namen.add(a.was);
    assert.match(a.ansage, /^Das ist (ein halbes|eine halbe|ein halber) .*\. Male die andere Hälfte dazu\. /);
    assert.ok(imFeld(a.vorgabe) && imFeld(a.fehlt));
    for (const l of a.vorgabe) for (const [x] of l) assert.ok(x <= BILD[0] / 2, `${a.was}: ${x}`);
    assert.deepEqual(a.fehlt, a.vorgabe.map(l => l.map(([x, y]) => [BILD[0] - x, y])));
    assert.equal(pruefe(a, a.fehlt.map(punkte => ({ farbe: 'blau', punkte }))), null);
    // Die linke Hälfte noch einmal nachzumalen gilt nicht.
    assert.equal(pruefe(a, a.vorgabe.map(punkte => ({ farbe: 'blau', punkte }))), 'fehlt', a.was);
  });
  assert.ok(namen.size >= 6);
});

test('malen ab Stufe 4: frei; es beginnt mit Dreieck und Haus, dann Gesicht und Mensch', () => {
  const je = STUFEN.map(() => new Set());
  fuerAlle(malen, (a, stufe) => { je[stufe - 1].add(a.was); if (stufe >= 4) { assert.equal(a.vorgabe, undefined); assert.equal(a.fehlt, undefined); } });
  for (const was of ['ein Dreieck', 'ein Haus']) assert.ok(je[3].has(was), was);
  for (const was of ['ein Gesicht', 'einen Menschen']) assert.ok(je[4].has(was), was);
  for (const menge of je) assert.ok(menge.size >= 6, `nur ${menge.size} Bilder`);
  // Kein Bild kommt auf zwei Stufen vor.
  const alle = je.flatMap(m => [...m]);
  assert.equal(new Set(alle).size, alle.length);
});

test('malen: Farben nur auf Stufe 7, Anzahl nur auf Stufe 8; es wird mit der Stufe mehr verlangt', () => {
  let vorher = 0, mitZwei = 0, mitAnzahl = 0;
  const mindestens = [];
  fuerAlle(malen, (a, stufe) => {
    if (stufe === 7) { assert.ok(a.farben.length === 1 || a.farben.length === 2); if (a.farben.length === 2) mitZwei++; }
    else assert.equal(a.farben.length, 0);
    for (const f of a.farben) assert.ok(STIFTE.some(s => s.id === f), f);
    if (stufe === 8) { assert.ok(a.anzahl >= 1 && a.anzahl <= 6); if (a.anzahl > 1) mitAnzahl++; } else assert.equal(a.anzahl, 1);
    mindestens[stufe - 1] = a.mindestens;
  });
  assert.ok(mitZwei > 0 && mitAnzahl > 0);
  for (const m of mindestens) { assert.ok(m >= vorher); vorher = m; }
  assert.ok(mindestens[9] > mindestens[0]);
});

test('malen: die Rückmeldungen passen zur Aufgabe', () => {
  fuerAlle(malen, (a) => {
    assert.equal(a.warum.length, 1 + (a.fehlt ? 1 : 0) + (a.anzahl > 1 ? 1 : 0) + a.farben.length);
    for (const f of a.farben) assert.ok(a.warum.includes(STIFTE.find(s => s.id === f).nimm));
  });
});

test('abdeckung: Anteil des Fehlenden, der gemalt ist', () => {
  const fehlt = [[[0, 0], [200, 0]]];
  assert.equal(abdeckung(fehlt, [], 30), 0);
  assert.equal(abdeckung(fehlt, [{ punkte: [[0, 10], [200, 10]] }], 30), 1);
  const halb = abdeckung(fehlt, [{ punkte: [[0, 0], [100, 0]] }], 10);
  assert.ok(halb > 0.45 && halb < 0.7, String(halb));
  // Ein schneller Strich mit wenigen Punkten zählt genauso wie ein langsamer.
  assert.equal(abdeckung(fehlt, [{ punkte: [[0, 0], [200, 0]] }], 10), 1);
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

test('malen: steigt langsam auf (ein freies Bild kann nicht falsch sein)', async () => {
  assert.equal(malen.langsamerAufstieg, true);
  const { rundeBeendet, leererStand, stufeVon } = await import('../app/js/kern/fortschritt.js');
  const { erzeugeZufall } = await import('../app/js/kern/zufall.js');
  // So meldet die Runde das Malspiel: höchstens vier von fünf. Erst die dritte Runde hebt die Stufe.
  let stand = leererStand();
  const z = erzeugeZufall(1);
  for (let runde = 1; runde <= 3; runde++) {
    stand = rundeBeendet(stand, 'malen', 4, z).stand;
    assert.equal(stufeVon(stand, 'malen'), runde < 3 ? 1 : 2, `nach Runde ${runde}`);
  }
});
