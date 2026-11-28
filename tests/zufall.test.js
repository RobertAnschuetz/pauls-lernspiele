import test from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeZufall } from '../app/js/kern/zufall.js';

test('gleicher Startwert, gleiche Folge', () => {
  const a = erzeugeZufall(7), b = erzeugeZufall(7);
  assert.deepEqual([a.zahl(), a.zahl(), a.zahl()], [b.zahl(), b.zahl(), b.zahl()]);
});

test('verschiedene Startwerte, verschiedene Folgen', () => {
  assert.notEqual(erzeugeZufall(1).zahl(), erzeugeZufall(2).zahl());
});

test('zahl liegt in [0,1)', () => {
  const z = erzeugeZufall(4);
  for (let i = 0; i < 1000; i++) { const n = z.zahl(); assert.ok(n >= 0 && n < 1); }
});

test('ganz bleibt in den Grenzen', () => {
  const z = erzeugeZufall(1);
  const gesehen = new Set();
  for (let i = 0; i < 1000; i++) {
    const n = z.ganz(3, 5);
    assert.ok(n >= 3 && n <= 5 && Number.isInteger(n));
    gesehen.add(n);
  }
  assert.equal(gesehen.size, 3);
});

test('wahl liefert ein Element der Liste', () => {
  const z = erzeugeZufall(9);
  for (let i = 0; i < 50; i++) assert.ok(['a', 'b', 'c'].includes(z.wahl(['a', 'b', 'c'])));
});

test('mische verändert die Vorlage nicht und behält alle Elemente', () => {
  const v = [1, 2, 3, 4, 5], m = erzeugeZufall(2).mische(v);
  assert.deepEqual(v, [1, 2, 3, 4, 5]);
  assert.deepEqual([...m].sort(), v);
});

test('stichprobe liefert n verschiedene', () => {
  const s = erzeugeZufall(3).stichprobe([1, 2, 3, 4, 5, 6], 4);
  assert.equal(s.length, 4);
  assert.equal(new Set(s).size, 4);
});
