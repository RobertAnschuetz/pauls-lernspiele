import test from 'node:test';
import assert from 'node:assert/strict';
import { WOERTER, reimgruppe, BUCHSTABEN } from '../app/js/kern/woerter.js';

test('mindestens 120 Wörter, jedes Bild und jedes Wort nur einmal', () => {
  assert.ok(WOERTER.length >= 120, String(WOERTER.length));
  assert.equal(new Set(WOERTER.map(w => w.emoji)).size, WOERTER.length);
  assert.equal(new Set(WOERTER.map(w => w.wort)).size, WOERTER.length);
});

test('der Anlaut steht am Wortanfang, Silben liegen zwischen 1 und 4', () => {
  for (const w of WOERTER) {
    assert.ok(w.wort.startsWith(w.anlaut), `${w.wort} beginnt nicht mit ${w.anlaut}`);
    assert.ok(Number.isInteger(w.silben) && w.silben >= 1 && w.silben <= 4, w.wort);
  }
});

test('Wörter mit Sch, St, Sp, Pf, Ei, Au, Eu tragen den ganzen Anlaut, nicht nur den ersten Buchstaben', () => {
  for (const w of WOERTER) {
    for (const laut of ['Sch', 'St', 'Sp', 'Pf', 'Ei', 'Au', 'Eu']) {
      if (w.wort.startsWith(laut)) assert.equal(w.anlaut, laut, w.wort);
    }
  }
});

test('grobe Silbenprobe: Zahl der Vokalgruppen passt zur Silbenzahl', () => {
  // Zählt Vokalgruppen; ie, ei, au, eu, äu, ee, oo, aa gelten als eine.
  for (const w of WOERTER) {
    const gruppen = w.wort.toLowerCase().match(/[aeiouäöüy]+/g).length;
    assert.ok(Math.abs(gruppen - w.silben) <= 1, `${w.wort}: ${gruppen} Vokalgruppen, ${w.silben} Silben`);
  }
});

test('jede Reimgruppe hat mindestens zwei Wörter, mindestens 18 Gruppen, 8 davon mit drei', () => {
  const namen = [...new Set(WOERTER.map(w => w.reim).filter(Boolean))];
  assert.ok(namen.length >= 18);
  for (const n of namen) assert.ok(reimgruppe(n).length >= 2, n);
  assert.ok(namen.filter(n => reimgruppe(n).length >= 3).length >= 8);
});

test('für jede Silbenzahl gibt es genug Wörter', () => {
  for (const [silben, mindestens] of [[1, 20], [2, 30], [3, 12], [4, 4]]) {
    assert.ok(WOERTER.filter(w => w.silben === silben).length >= mindestens, `Silben ${silben}`);
  }
});

test('Buchstaben für die Buchstabenspiele: einzelne Großbuchstaben mit je mindestens drei Wörtern', () => {
  assert.ok(BUCHSTABEN.length >= 14);
  for (const b of BUCHSTABEN) {
    assert.match(b, /^[A-Z]$/);
    assert.ok(WOERTER.filter(w => w.anlaut === b).length >= 3, b);
  }
});

// Prüfung 30.11.: Zwielaute beginnen hörbar wie ein einfacher Vokal.
import { klingenAehnlich, fastReime } from '../app/js/kern/woerter.js';

test('Zwielaute gelten als ähnlich zu dem Vokal, mit dem sie hörbar beginnen', () => {
  for (const [a, b] of [['A', 'Ei'], ['Au', 'Ei'], ['O', 'Eu'], ['A', 'Au'], ['Z', 'T']]) {
    assert.ok(klingenAehnlich(a, b), `${a} ~ ${b}`);
    assert.ok(klingenAehnlich(b, a), `${b} ~ ${a}`);
  }
  assert.ok(!klingenAehnlich('M', 'H'));
});

test('Wörter, die sich fast reimen, sind je Reimgruppe als Gegenspieler gesperrt', () => {
  const gesperrt = (gruppe, wort) => fastReime(gruppe).includes(wort);
  assert.ok(gesperrt('wal', 'Ball'));
  assert.ok(gesperrt('nuss', 'Fuß'));
  assert.ok(gesperrt('kanne', 'Banane'));
  assert.ok(gesperrt('krone', 'Sonne'));
  assert.ok(gesperrt('ohr', 'Traktor'));
  assert.deepEqual(fastReime('gibtesnicht'), []);
  // Jedes gesperrte Wort gibt es wirklich und es gehört nicht selbst zur Gruppe.
  for (const gruppe of new Set(WOERTER.map(w => w.reim).filter(Boolean))) {
    for (const wort of fastReime(gruppe)) {
      const w = WOERTER.find(x => x.wort === wort);
      assert.ok(w, wort);
      assert.notEqual(w.reim, gruppe);
    }
  }
});
