import test from 'node:test';
import assert from 'node:assert/strict';
import reihe from '../app/js/spiele/reihe.js';
import { fuerAlle } from './hilfe.js';

const gleich = (a, b) => a.form === b.form && a.farbe === b.farbe && a.groesse === b.groesse;
const AUSWAHL = [3, 3, 3, 4, 4, 5, 5, 5, 5, 6];
// Alle Lücken einer Aufgabe mit ihrer Auswahl: erst die linke, ab Stufe 9 dazu die rechte.
const luecken = (a) => [{ luecke: a.luecke, auswahl: a.auswahl, richtig: a.richtig }, ...(a.weitere ?? [])];

test('die Folge wiederholt sich mit der angegebenen Periode', () => {
  fuerAlle(reihe, (a) => {
    assert.ok(a.periode >= 2 && a.periode <= 6);
    a.folge.forEach((teil, i) => assert.ok(gleich(teil, a.folge[i % a.periode]), `Stelle ${i}`));
    // Innerhalb einer Periode gibt es mindestens zwei verschiedene Teile.
    assert.ok(a.folge.slice(0, a.periode).some(t => !gleich(t, a.folge[0])));
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
  });
});

test('genau eine Auswahl füllt die Lücke', () => {
  fuerAlle(reihe, (a, stufe) => {
    for (const l of luecken(a)) {
      assert.equal(l.auswahl.length, AUSWAHL[stufe - 1]);
      assert.ok(l.richtig >= 0 && l.richtig < l.auswahl.length);
      assert.ok(gleich(l.auswahl[l.richtig], a.folge[l.luecke]));
      l.auswahl.forEach((t, i) => { if (i !== l.richtig) assert.ok(!gleich(t, a.folge[l.luecke])); });
      for (let i = 0; i < l.auswahl.length; i++) for (let j = i + 1; j < l.auswahl.length; j++) {
        assert.ok(!gleich(l.auswahl[i], l.auswahl[j]));
      }
    }
  });
});

test('bis Stufe 4 ist die Lücke am Ende, ab Stufe 5 mittendrin', () => {
  fuerAlle(reihe, (a, stufe) => {
    if (stufe < 5) assert.equal(a.luecke, a.folge.length - 1);
    else if (stufe < 9) assert.ok(a.luecke > 0 && a.luecke < a.folge.length - 1);
    // Mit zwei Lücken liegt mindestens eine mittendrin.
    else assert.ok(luecken(a).some(l => l.luecke > 0 && l.luecke < a.folge.length - 1));
  });
});

test('bis Stufe 8 gibt es eine Lücke, ab Stufe 9 zwei', () => {
  fuerAlle(reihe, (a, stufe) => {
    if (stufe < 9) { assert.equal(a.weitere, undefined); assert.doesNotMatch(a.ansage, /zwei/); return; }
    assert.equal(a.weitere.length, 1);
    assert.match(a.ansage, /zwei Teile/);
    const zweite = a.weitere[0].luecke;
    assert.ok(Number.isInteger(zweite) && zweite < a.folge.length);
    // Erst die linke, dann die rechte, und die beiden liegen nicht direkt nebeneinander.
    assert.ok(zweite - a.luecke > 1, `Lücken ${a.luecke} und ${zweite}`);
  });
});

test('vor und nach der Lücke ist genug zu sehen, um die Regel zu erkennen', () => {
  fuerAlle(reihe, (a) => {
    // Jede Stelle der Periode ist mindestens einmal sichtbar, auch wenn zwei Teile fehlen.
    const fehlt = new Set(luecken(a).map(l => l.luecke));
    const sichtbar = new Set(a.folge.map((_, i) => i).filter(i => !fehlt.has(i)).map(i => i % a.periode));
    assert.equal(sichtbar.size, a.periode);
    assert.ok(a.folge.length <= 9);
  });
});

test('Stufe 1 ist ein einfaches Hin-und-her', () => {
  fuerAlle(reihe, (a, stufe) => { if (stufe === 1) assert.equal(a.periode, 2); });
});

test('Stufe 4 wechselt Form und Farbe unabhängig voneinander', () => {
  fuerAlle(reihe, (a, stufe) => {
    if (stufe !== 4) return;
    assert.equal(a.periode, 6);
    assert.equal(new Set(a.folge.map(t => t.form)).size, 2);
    assert.equal(new Set(a.folge.map(t => t.farbe)).size, 3);
  });
});

test('Stufe 7: vier Teile je Runde, drei oder vier davon verschieden', () => {
  const arten = new Set();
  fuerAlle(reihe, (a, stufe) => {
    if (stufe !== 7) return;
    assert.equal(a.periode, 4);
    assert.equal(a.folge.length, 9);
    const p = a.folge.slice(0, 4);
    const verschieden = p.filter((t, i) => p.findIndex(u => gleich(u, t)) === i).length;
    // ABCD: vier verschiedene. AABC: die ersten beiden sind gleich.
    if (verschieden === 3) assert.ok(gleich(p[0], p[1]));
    else assert.equal(verschieden, 4);
    arten.add(verschieden);
  });
  assert.deepEqual([...arten].sort(), [3, 4]);
});

test('Stufe 8: Sechserrunden, entweder mit drei Farben oder mit wachsender Größe', () => {
  const arten = new Set();
  fuerAlle(reihe, (a, stufe) => {
    if (stufe !== 8) return;
    assert.equal(a.periode, 6);
    assert.equal(new Set(a.folge.map(t => t.form)).size, 2);
    a.folge.forEach((t, i) => assert.equal(t.form, a.folge[i % 2].form));
    if (new Set(a.folge.map(t => t.groesse)).size === 1) {
      assert.equal(new Set(a.folge.map(t => t.farbe)).size, 3);
      arten.add('doppelt');
    } else {
      // Zwei Formen wechseln sich ab, die Größe wächst im Dreiertakt.
      a.folge.forEach((t, i) => assert.equal(t.groesse, 1 + (i % 3), `Stelle ${i}`));
      a.folge.forEach((t, i) => assert.equal(t.farbe, a.folge[i % 2].farbe));
      arten.add('doppeltgross');
    }
  });
  assert.deepEqual([...arten].sort(), ['doppelt', 'doppeltgross']);
});

test('wächst nur die Größe, dann liegen die beiden anderen Größen als Falle dabei', () => {
  let anzahl = 0;
  fuerAlle(reihe, (a) => {
    if (a.periode !== 3 || new Set(a.folge.map(t => t.groesse)).size !== 3) return;
    anzahl++;
    for (const l of luecken(a)) {
      const loesung = a.folge[l.luecke];
      const groessen = l.auswahl.filter(t => t.form === loesung.form && t.farbe === loesung.farbe).map(t => t.groesse);
      assert.deepEqual(groessen.sort(), [1, 2, 3]);
    }
  });
  assert.ok(anzahl > 50);
});
