import test from 'node:test';
import assert from 'node:assert/strict';
import nachfahren, { spurSchritt, punktBei } from '../app/js/spiele/nachfahren.js';
import { ZIFFERN, BUCHSTABEN_FORM, LINIEN, FORMEN_SPUR, punkteVon, BREITE, HOEHE } from '../app/js/kern/glyphen.js';
import { fuerAlle } from './hilfe.js';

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

test('nachfahren: Art je Stufe, Striche als Punktlisten, strenger Modus nur auf Stufe 5', () => {
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(nachfahren, (a, stufe) => {
    arten[stufe - 1].add(a.art);
    assert.equal(a.streng, stufe === 5);
    assert.ok(a.striche.length >= 1);
    for (const s of a.striche) {
      assert.ok(s.length >= 5);
      for (const q of s) assert.equal(q.length, 2);
    }
  }, 60);
  assert.deepEqual(arten.map(m => [...m].sort().join('+')), ['linie', 'form', 'ziffer', 'buchstabe', 'buchstabe+ziffer']);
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
