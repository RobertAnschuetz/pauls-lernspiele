import test from 'node:test';
import assert from 'node:assert/strict';
import nachfahren, { spurSchritt, punktBei } from '../app/js/spiele/nachfahren.js';
import { ZIFFERN, BUCHSTABEN_FORM, LINIEN, FORMEN_SPUR, punkteVon, BREITE, HOEHE } from '../app/js/kern/glyphen.js';
import { zahlwort } from '../app/js/kern/sprechen.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('punkteVon: gerade Linie wird in gleichen Abständen abgetastet', () => {
  const p = punkteVon('M0 0 L100 0', 10);
  assert.equal(p.length, 11);
  assert.deepEqual(p[0], [0, 0]);
  assert.deepEqual(p.at(-1), [100, 0]);
  assert.ok(Math.abs(p[5][0] - 50) < 0.01);
});

test('punkteVon: Ecken bleiben erhalten, Anfang und Ende stimmen bei Kurven', () => {
  const ecke = punkteVon('M0 0 L50 0 L50 50', 10);
  assert.ok(ecke.some(q => abstand(q, [50, 0]) < 0.01), 'die Ecke ist ein Stützpunkt');
  const kurve = punkteVon('M10 20 Q50 100 90 20', 8);
  assert.ok(abstand(kurve[0], [10, 20]) < 0.01 && abstand(kurve.at(-1), [90, 20]) < 0.01);
  const kubisch = punkteVon('M10 10 C10 90 90 90 90 10', 8);
  assert.ok(abstand(kubisch.at(-1), [90, 10]) < 0.01);
  assert.ok(Math.max(...kubisch.map(q => q[1])) > 60, 'die Kurve hängt durch');
});

test('alle Ziffern und alle Buchstaben A bis Z sind vorhanden', () => {
  assert.deepEqual(Object.keys(ZIFFERN).sort(), '0123456789'.split(''));
  assert.deepEqual(Object.keys(BUCHSTABEN_FORM).sort(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  assert.ok(Object.keys(LINIEN).length >= 5);
  assert.ok(Object.keys(FORMEN_SPUR).length >= 5);
});

test('jede Form liegt im Feld und jeder Strich lässt sich lückenlos abtasten', () => {
  for (const satz of [ZIFFERN, BUCHSTABEN_FORM, LINIEN, FORMEN_SPUR]) {
    for (const [name, striche] of Object.entries(satz)) {
      assert.ok(striche.length >= 1 && striche.length <= 4, name);
      for (const strich of striche) {
        const p = punkteVon(strich, 8);
        assert.ok(p.length >= 5, `${name}: Strich zu kurz`);
        for (const [x, y] of p) assert.ok(x >= 0 && x <= BREITE && y >= 0 && y <= HOEHE, `${name}: Punkt ${x},${y} außerhalb`);
        for (let i = 1; i < p.length; i++) assert.ok(abstand(p[i], p[i - 1]) <= 8.5, `${name}: Sprung bei ${i}`);
      }
    }
  }
});

test('spurSchritt: rückt nur vor, wenn der Finger am nächsten Punkt ist', () => {
  const p = [[0, 0], [10, 0], [20, 0], [30, 0]];
  assert.equal(spurSchritt(p, 0, [0, 1], 5), 1);
  assert.equal(spurSchritt(p, 1, [50, 50], 5), 1, 'weit weg: bleibt stehen');
  assert.equal(spurSchritt(p, 1, [30, 0], 5), 1, 'Punkte überspringen geht nicht');
  assert.equal(spurSchritt(p, 1, [14, 0], 7), 3, 'mehrere Punkte in Reichweite werden zusammen genommen');
  assert.equal(spurSchritt(p, 4, [30, 0], 5), 4, 'am Ende bleibt es am Ende');
});

test('punktBei: rechnet Bildschirmpunkte in das Feld um, auch wenn das Bild nicht dieselbe Form hat', () => {
  // Sichtfenster des Bildes: BREITE+20 mal HOEHE+20, Feld beginnt bei -10/-10.
  const b = BREITE + 20, h = HOEHE + 20;
  assert.deepEqual(punktBei({ left: 0, top: 0, width: b, height: h }, 10, 10), [0, 0]);
  assert.deepEqual(punktBei({ left: 0, top: 0, width: 2 * b, height: 2 * h }, 20, 20), [0, 0]);
  const breit = punktBei({ left: 0, top: 0, width: b + 200, height: h }, 110, 10);
  assert.ok(abstand(breit, [0, 0]) < 0.01, 'breites Bild: Feld sitzt in der Mitte');
});

test('nachfahren: Art je Stufe, Striche als Punktlisten, strenger Modus nur auf Stufe 5 bis 7', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(nachfahren, (a, stufe) => {
    arten[stufe - 1].add(a.art);
    assert.equal(a.streng, stufe >= 5 && stufe <= 7);
    assert.ok(a.striche.length >= 1);
    for (const s of a.striche) {
      assert.ok(s.length >= 5);
      for (const q of s) assert.equal(q.length, 2);
    }
  }, 60);
  assert.deepEqual(arten.map(m => [...m].sort().join('+')), ['linie', 'form', 'ziffer', 'buchstabe', 'buchstabe+ziffer',
    'buchstabe+ziffer', 'zahl', 'buchstabe+ziffer', 'wort', 'wort']);
});

test('nachfahren: aus dem Kopf schreiben (blasse Vorlage) nur auf Stufe 8 und 10; die Ansage sagt es', () => {
  fuerAlle(nachfahren, (a, stufe) => {
    assert.equal(a.blass, stufe === 8 || stufe === 10);
    assert.equal(a.ansage.includes('Setze den Finger bei jedem Strich erst am Ende ab.'), a.streng);
    assert.equal(a.ansage.includes('Die Linie verschwindet gleich.'), a.blass);
    assert.ok(!(a.streng && a.blass));
    assert.ok(a.radius >= 9 && a.radius <= 14, `Radius ${a.radius}`);
  }, 60);
});

test('nachfahren: breite = Zeichenzahl mal BREITE, alle Punkte liegen im Feld', () => {
  fuerAlle(nachfahren, (a) => {
    const zeichen = a.art === 'zahl' || a.art === 'wort' ? a.name.length : 1;
    assert.equal(a.breite, zeichen * BREITE);
    for (const s of a.striche) {
      for (const [x, y] of s) assert.ok(x >= 0 && x <= a.breite && y >= 0 && y <= HOEHE, `${a.name}: Punkt ${x},${y} außerhalb`);
      for (let i = 1; i < s.length; i++) assert.ok(abstand(s[i], s[i - 1]) <= 6.5, `${a.name}: Sprung bei ${i}`);
    }
  }, 100);
});

// Die Striche einer Zahl oder eines Wortes: Zeichen für Zeichen, jedes ein Feld weiter rechts.
const nebeneinander = (formen) => formen.flatMap((pfade, nr) => pfade.map(pfad =>
  punkteVon(pfad, 6).map(([x, y]) => [Math.round((x + nr * BREITE) * 10) / 10, Math.round(y * 10) / 10])));

test('nachfahren zahl (Stufe 7): Zahlen von 10 bis 20, Ziffer für Ziffer nebeneinander', () => {
  const namen = new Set();
  fuerAlle(nachfahren, (a, stufe) => {
    if (stufe === 7) assert.equal(a.art, 'zahl');
    if (a.art !== 'zahl') return;
    assert.match(a.name, /^(1[0-9]|20)$/);
    namen.add(a.name);
    assert.equal(a.breite, 2 * BREITE);
    const ziffern = [...a.name].map(z => ZIFFERN[z]);
    assert.deepEqual(a.striche, nebeneinander(ziffern));
    // Erst die linke Ziffer, dann die rechte: Kein Strich reicht ins andere Feld.
    const links = ziffern[0].length;
    a.striche.forEach((s, i) => {
      for (const [x] of s) assert.ok(i < links ? x <= BREITE : x >= BREITE, `${a.name}: Strich ${i} bei x=${x}`);
    });
    assert.ok(a.ansage.startsWith(`Das ist die ${zahlwort(Number(a.name))}. Schreibe sie mit dem Finger nach.`), a.ansage);
  }, 150);
  assert.equal(namen.size, 11, [...namen].sort().join());
});

test('nachfahren wort (Stufe 9 und 10): kurze Wörter in Großbuchstaben, Buchstabe für Buchstabe nebeneinander', () => {
  const namen = new Set();
  fuerAlle(nachfahren, (a, stufe) => {
    if (stufe >= 9) assert.equal(a.art, 'wort');
    if (a.art !== 'wort') return;
    assert.match(a.name, /^[A-Z][a-z]{2,3}$/);
    namen.add(a.name);
    const buchstaben = [...a.name.toUpperCase()].map(b => BUCHSTABEN_FORM[b]);
    assert.ok(buchstaben.every(Boolean), a.name);
    assert.equal(a.breite, a.name.length * BREITE);
    assert.deepEqual(a.striche, nebeneinander(buchstaben));
    // Die Striche kommen in Leserichtung: Das Feld eines Strichs liegt nie links vom vorigen.
    const feld = a.striche.map(s => Math.min(a.name.length - 1, Math.floor(s.reduce((m, q) => m + q[0], 0) / s.length / BREITE)));
    for (let i = 1; i < feld.length; i++) assert.ok(feld[i] >= feld[i - 1], `${a.name}: Strich ${i}`);
    assert.equal(new Set(feld).size, a.name.length, 'jeder Buchstabe hat mindestens einen Strich');
    assert.ok(a.ansage.startsWith(`Das ist das Wort ${a.name}. Schreibe es mit dem Finger nach.`), a.ansage);
  }, 150);
  assert.deepEqual([...namen].sort(), ['Mama', 'Oma', 'Opa', 'Papa', 'Paul']);
});

test('punktBei: bei breiten Vorlagen (Zahl, Wort) wird mit der Breite der Aufgabe gerechnet', () => {
  const breite = 4 * BREITE, b = breite + 20, h = HOEHE + 20;
  assert.deepEqual(punktBei({ left: 0, top: 0, width: b, height: h }, 10, 10, breite), [0, 0]);
  assert.deepEqual(punktBei({ left: 0, top: 0, width: b, height: h }, b - 10, h - 10, breite), [breite, HOEHE]);
});

test('nachfahren: alle Ziffern und viele Buchstaben kommen dran', () => {
  const namen = new Set();
  fuerAlle(nachfahren, (a) => namen.add(`${a.art}:${a.name}`), 150);
  assert.equal([...namen].filter(n => n.startsWith('ziffer:')).length, 10);
  assert.ok([...namen].filter(n => n.startsWith('buchstabe:')).length >= 24);
});

// ---------- Strichfolge wie in der Schule ----------
test('5, 8, M, N und T beginnen oben; die 5 hat zwei Striche (erst Abstrich mit Bauch, dann Fahne)', () => {
  const erster = (striche) => punkteVon(striche[0], 8)[0];
  for (const [name, striche] of [['5', ZIFFERN[5]], ['8', ZIFFERN[8]], ['M', BUCHSTABEN_FORM.M], ['N', BUCHSTABEN_FORM.N], ['T', BUCHSTABEN_FORM.T]]) {
    assert.ok(erster(striche)[1] < 50, `${name} beginnt bei y=${erster(striche)[1]}`);
  }
  assert.equal(ZIFFERN[5].length, 2);
  const fahne = punkteVon(ZIFFERN[5][1], 8);
  assert.ok(fahne.every(p => p[1] < 20), 'der zweite Strich der 5 ist die Fahne oben');
  // T: erst der Abstrich (senkrecht), dann der Querstrich.
  const abstrich = punkteVon(BUCHSTABEN_FORM.T[0], 8);
  assert.ok(Math.abs(abstrich[0][0] - abstrich.at(-1)[0]) < 1);
  // M und N: der erste Strich geht von oben nach unten.
  for (const b of ['M', 'N']) {
    const p = punkteVon(BUCHSTABEN_FORM[b][0], 8);
    assert.ok(p.at(-1)[1] > p[0][1] + 80, `${b}: erster Strich ist ein Abstrich`);
  }
});
