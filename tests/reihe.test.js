import test from 'node:test';
import assert from 'node:assert/strict';
import reihe from '../app/js/spiele/reihe.js';
import { fuerAlle } from './hilfe.js';

const gleich = (a, b) => a.form === b.form && a.farbe === b.farbe && a.groesse === b.groesse;

test('die Folge wiederholt sich mit der angegebenen Periode', () => {
  fuerAlle(reihe, (a) => {
    assert.ok(a.periode >= 2 && a.periode <= 6);
    a.folge.forEach((teil, i) => assert.ok(gleich(teil, a.folge[i % a.periode]), `Stelle ${i}`));
    // Innerhalb einer Periode gibt es mindestens zwei verschiedene Teile.
    assert.ok(a.folge.slice(0, a.periode).some(t => !gleich(t, a.folge[0])));
  });
});

test('genau eine Auswahl füllt die Lücke', () => {
  fuerAlle(reihe, (a, stufe) => {
    assert.equal(a.auswahl.length, stufe >= 4 ? 4 : 3);
    assert.ok(gleich(a.auswahl[a.richtig], a.folge[a.luecke]));
    a.auswahl.forEach((t, i) => { if (i !== a.richtig) assert.ok(!gleich(t, a.folge[a.luecke])); });
    for (let i = 0; i < a.auswahl.length; i++) for (let j = i + 1; j < a.auswahl.length; j++) {
      assert.ok(!gleich(a.auswahl[i], a.auswahl[j]));
    }
  });
});

test('bis Stufe 4 ist die Lücke am Ende, auf Stufe 5 mittendrin', () => {
  fuerAlle(reihe, (a, stufe) => {
    if (stufe < 5) assert.equal(a.luecke, a.folge.length - 1);
    else assert.ok(a.luecke > 0 && a.luecke < a.folge.length - 1);
  });
});

test('vor und nach der Lücke ist genug zu sehen, um die Regel zu erkennen', () => {
  fuerAlle(reihe, (a) => {
    // Jede Stelle der Periode ist mindestens einmal sichtbar.
    const sichtbar = new Set(a.folge.map((_, i) => i).filter(i => i !== a.luecke).map(i => i % a.periode));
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
