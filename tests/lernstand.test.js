import test from 'node:test';
import assert from 'node:assert/strict';
import { merke, kasten, gesehen, waehle, einteilung } from '../app/js/kern/lernstand.js';
import { leererStand } from '../app/js/kern/fortschritt.js';
import { ladeStand } from '../app/js/kern/speicher.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';

const leer = () => leererStand().lernstand;
const mehrfach = (l, art, ding, gekonnt, n) => { for (let i = 0; i < n; i++) l = merke(l, art, ding, gekonnt); return l; };
const lade = (roh) => ladeStand({ getItem: () => JSON.stringify(roh), setItem() {} });

test('leerer Stand hat einen leeren Lernstand, kein gesehen und keine Serie', () => {
  const s = leererStand();
  assert.deepEqual(s.lernstand, { buchstaben: {}, zahlen: {} });
  assert.deepEqual(s.gesehen, {});
  assert.equal('serie' in s, false);
});

test('gekonnt hebt den Kasten bis höchstens 3', () => {
  let l = leer();
  assert.equal(kasten(l, 'buchstaben', 'M'), 0);
  assert.equal(gesehen(l, 'buchstaben', 'M'), false);
  l = merke(l, 'buchstaben', 'M', true);
  assert.equal(kasten(l, 'buchstaben', 'M'), 1);
  assert.equal(gesehen(l, 'buchstaben', 'M'), true);
  l = mehrfach(l, 'buchstaben', 'M', true, 5);
  assert.equal(kasten(l, 'buchstaben', 'M'), 3);
});

test('nicht gekonnt senkt den Kasten um zwei, aber nicht unter 0', () => {
  let l = mehrfach(leer(), 'zahlen', '7', true, 3);
  l = merke(l, 'zahlen', '7', false);
  assert.equal(kasten(l, 'zahlen', '7'), 1);
  l = merke(l, 'zahlen', '7', false);
  assert.equal(kasten(l, 'zahlen', '7'), 0);
  assert.equal(gesehen(l, 'zahlen', '7'), true, 'gesehen bleibt gesehen');
});

test('eine nur mit Hilfe gelöste Aufgabe zählt nicht als gekonnt', () => {
  // Die Runde meldet gekonnt = false, sobald ein Fehler oder die Hilfe im Spiel war.
  const l = merke(mehrfach(leer(), 'buchstaben', 'K', true, 2), 'buchstaben', 'K', false);
  assert.equal(kasten(l, 'buchstaben', 'K'), 0);
});

test('merke verändert die Vorlage nicht und trennt Buchstaben von Zahlen', () => {
  const vorher = leer();
  const l = merke(vorher, 'buchstaben', '1', true);
  assert.deepEqual(vorher, { buchstaben: {}, zahlen: {} });
  assert.equal(kasten(l, 'zahlen', '1'), 0);
});

test('waehle bevorzugt, was noch nicht sitzt', () => {
  let l = leer();
  for (const b of ['A', 'B', 'C']) l = mehrfach(l, 'buchstaben', b, true, 3);
  const z = erzeugeZufall(1), zahl = { A: 0, B: 0, C: 0, Q: 0 };
  for (let i = 0; i < 2000; i++) zahl[waehle(l, 'buchstaben', ['A', 'B', 'C', 'Q'], z)]++;
  for (const b of ['A', 'B', 'C']) {
    assert.ok(zahl[b] > 60, `${b} kommt trotzdem noch dran (${zahl[b]})`);
    assert.ok(zahl.Q >= 5 * zahl[b], `Q ${zahl.Q} gegen ${b} ${zahl[b]}`);
  }
});

test('waehle liefert immer einen der Kandidaten', () => {
  const z = erzeugeZufall(2);
  for (let i = 0; i < 200; i++) assert.ok(['X', 'Y'].includes(waehle(leer(), 'buchstaben', ['X', 'Y'], z)));
});

test('einteilung: sicher, übt, neu', () => {
  let l = mehrfach(leer(), 'buchstaben', 'A', true, 3);
  l = merke(l, 'buchstaben', 'B', true);
  l = merke(l, 'buchstaben', 'C', false);
  assert.deepEqual(einteilung(l, 'buchstaben', ['A', 'B', 'C', 'D']), { sicher: ['A'], uebt: ['B', 'C'], neu: ['D'] });
});

test('alter Stand mit Serie und ohne Lernstand lädt sauber', () => {
  const s = lade({ version: 1, sterne: 4, album: { seiten: [[2]] }, spiele: {}, einstellungen: {}, serie: { tage: 5, tag: '2026-11-30' } });
  assert.equal(s.sterne, 4);
  assert.equal('serie' in s, false);
  assert.deepEqual(s.lernstand, { buchstaben: {}, zahlen: {} });
  assert.deepEqual(s.gesehen, {});
});

test('kaputter Lernstand und kaputtes gesehen werden bereinigt', () => {
  const s = lade({ ...leererStand(), lernstand: { buchstaben: { A: { kasten: 9, r: 1, f: 0 }, B: 'x', C: { kasten: 2, r: 3, f: 1 } }, zahlen: 5 }, gesehen: { 'anlaut:gleich': true, x: 'ja', y: 1 } });
  assert.deepEqual(s.lernstand, { buchstaben: { C: { kasten: 2, r: 3, f: 1 } }, zahlen: {} });
  assert.deepEqual(s.gesehen, { 'anlaut:gleich': true });
});
