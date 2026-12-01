import test from 'node:test';
import assert from 'node:assert/strict';
import { zahlwort, WIE, sprechdauer } from '../app/js/kern/sprechen.js';
import { WOERTER } from '../app/js/kern/woerter.js';

test('jede Zahl von 0 bis 20 hat ihr eigenes Wort', () => {
  const woerter = Array.from({ length: 21 }, (_, n) => zahlwort(n));
  assert.equal(new Set(woerter).size, 21);
  assert.equal(woerter[0], 'Null');
  assert.equal(woerter[7], 'Sieben');
  assert.equal(woerter[12], 'Zwölf');
  assert.equal(woerter[17], 'Siebzehn');
  assert.equal(woerter[20], 'Zwanzig');
  assert.equal(zahlwort(25), '25', 'über 20 bleibt es bei der Ziffer');
});

test('zu jedem Buchstaben gibt es ein Merkwort, das mit ihm beginnt', () => {
  assert.deepEqual(Object.keys(WIE).sort(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  for (const [b, wort] of Object.entries(WIE)) assert.ok(wort.startsWith(b), `${b}: ${wort}`);
});

test('sprechdauer wächst mit der Länge und bleibt in Grenzen', () => {
  assert.ok(sprechdauer('') >= 900);
  assert.ok(sprechdauer('Maus und Mond fangen beide mit M an.') > sprechdauer('Maus'));
  assert.ok(sprechdauer('x'.repeat(500)) <= 7000);
});

test('jedes Wort ist in Sprechsilben zerlegt', () => {
  for (const w of WOERTER) {
    assert.ok(Array.isArray(w.teile), w.wort);
    assert.equal(w.teile.join(''), w.wort, w.wort);
    assert.equal(w.teile.length, w.silben, `${w.wort}: ${w.teile.join('-')}`);
    for (const t of w.teile) assert.match(t, /[aeiouäöüyAEIOUÄÖÜ]/, `${w.wort}: Silbe ${t} ohne Vokal`);
  }
});
