import test from 'node:test';
import assert from 'node:assert/strict';
import { ziehZustand, start, bewege, ende, abbruch } from '../app/js/kern/ziehen.js';

test('der ziehende Finger wird verfolgt', () => {
  const z = start(ziehZustand(), 1);
  assert.equal(bewege(z, 1).folgen, true);
});

test('ohne Start folgt nichts und es wird nichts abgelegt', () => {
  const z = ziehZustand();
  assert.equal(bewege(z, 1).folgen, false);
  assert.equal(ende(z, 1).ablegen, false);
});

test('zweiter Finger während des Ziehens wird ignoriert', () => {
  let z = start(ziehZustand(), 1);
  z = start(z, 2);
  assert.equal(bewege(z, 2).folgen, false);
  assert.equal(bewege(z, 1).folgen, true);
});

test('Loslassen des zweiten Fingers legt nicht ab und beendet das Ziehen nicht', () => {
  let z = start(start(ziehZustand(), 1), 2);
  const e = ende(z, 2);
  assert.equal(e.ablegen, false);
  assert.equal(bewege(e.z, 1).folgen, true);
});

test('Loslassen des ziehenden Fingers legt ab', () => {
  const e = ende(start(ziehZustand(), 1), 1);
  assert.equal(e.ablegen, true);
  assert.equal(bewege(e.z, 1).folgen, false);
});

test('abbruch beendet das Ziehen ohne Ablage', () => {
  const z = abbruch(start(ziehZustand(), 1));
  assert.equal(bewege(z, 1).folgen, false);
  assert.equal(ende(z, 1).ablegen, false);
});

test('nach ende kann neu gestartet werden', () => {
  let z = ende(start(ziehZustand(), 1), 1).z;
  z = start(z, 7);
  assert.equal(bewege(z, 7).folgen, true);
});

// ---------- Antippen statt Ziehen ----------
import { istTipp, tippWahl } from '../app/js/kern/ziehen.js';

test('istTipp: kaum Bewegung ist ein Tipp, ein Stück Weg ist Ziehen', () => {
  assert.equal(istTipp(0, 0), true);
  assert.equal(istTipp(3, 4), true);
  assert.equal(istTipp(12, 0), false);
  assert.equal(istTipp(-9, -9), false);
});

test('tippWahl: es ist immer nur die zuletzt angetippte Karte gewählt', () => {
  const a = { name: 'a' }, b = { name: 'b' };
  let gewaehlt = tippWahl(null, a);
  assert.equal(gewaehlt, a);
  gewaehlt = tippWahl(gewaehlt, b);
  assert.equal(gewaehlt, b, 'eine andere Karte antippen wechselt die Wahl');
  gewaehlt = tippWahl(gewaehlt, b);
  assert.equal(gewaehlt, null, 'dieselbe Karte noch einmal hebt die Wahl auf');
});
