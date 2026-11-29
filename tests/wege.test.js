import test from 'node:test';
import assert from 'node:assert/strict';
import wege from '../app/js/spiele/wege.js';
import { fuerAlle } from './hilfe.js';

const LINIEN = [3, 4, 5, 6, 6];
const nah = (a, b) => Math.abs(a - b) < 1e-9;

test('Zahl der Linien je Stufe, oben und unten ohne Doppelte', () => {
  fuerAlle(wege, (a, stufe) => {
    const n = LINIEN[stufe - 1];
    assert.equal(a.oben.length, n);
    assert.equal(a.unten.length, n);
    assert.equal(a.linien.length, n);
    assert.equal(new Set(a.oben).size, n);
    assert.equal(new Set(a.unten).size, n);
    assert.ok(a.frage >= 0 && a.frage < n);
  });
});

test('ziel ist eine echte Vertauschung', () => {
  fuerAlle(wege, (a) => {
    const n = a.ziel.length;
    assert.deepEqual([...a.ziel].sort((x, y) => x - y), [...Array(n).keys()]);
    assert.ok(a.ziel.some((z, i) => z !== i));
  });
});

test('jede Linie läuft von ihrem Tier oben zu ihrem Ziel unten und nur abwärts', () => {
  fuerAlle(wege, (a) => {
    const n = a.linien.length, x = (i) => (i + 0.5) / n;
    a.linien.forEach((linie, i) => {
      assert.ok(linie.length >= 4 && linie.length <= 7);
      assert.ok(nah(linie[0][0], x(i)) && nah(linie[0][1], 0));
      assert.ok(nah(linie.at(-1)[0], x(a.ziel[i])) && nah(linie.at(-1)[1], 1));
      for (let k = 1; k < linie.length; k++) assert.ok(linie[k][1] > linie[k - 1][1]);
      for (const [px] of linie) assert.ok(px >= 0 && px <= 1);
    });
  });
});

test('die gefragte Linie führt nicht einfach gerade nach unten', () => {
  fuerAlle(wege, (a) => assert.notEqual(a.ziel[a.frage], a.frage));
});

// Schlussprüfung: Zwei Linien dürfen nicht über ein ganzes Stück fast aufeinander liegen.
test('keine zwei Linien laufen über ein ganzes Stück dicht nebeneinander', () => {
  fuerAlle(wege, (a) => {
    const n = a.linien.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = a.linien[i], q = a.linien[j];
      for (let k = 0; k + 1 < p.length; k++) {
        const dicht = Math.abs(p[k][0] - q[k][0]) < 0.06 && Math.abs(p[k + 1][0] - q[k + 1][0]) < 0.06;
        assert.ok(!dicht, `Linien ${i} und ${j} liegen bei Stück ${k} aufeinander`);
      }
    }
  }, 400);
});
