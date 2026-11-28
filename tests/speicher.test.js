import test from 'node:test';
import assert from 'node:assert/strict';
import { leererStand, aufgabeGeloest } from '../app/js/kern/fortschritt.js';
import { ladeStand, sichereStand } from '../app/js/kern/speicher.js';

const lager = (anfang = {}) => {
  const d = { ...anfang };
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, d };
};

test('leeres Lager → leerer Stand', () => {
  assert.deepEqual(ladeStand(lager()), leererStand());
});

test('kaputtes JSON → leerer Stand', () => {
  assert.deepEqual(ladeStand(lager({ 'pauls-lernspiele': '{kaputt' })), leererStand());
});

test('gespeicherter Unsinn (Zahl, null, Liste) → leerer Stand', () => {
  for (const wert of ['5', 'null', '[1,2]', '"text"']) {
    assert.deepEqual(ladeStand(lager({ 'pauls-lernspiele': wert })), leererStand(), wert);
  }
});

test('getItem wirft → leerer Stand', () => {
  const l = { getItem() { throw new Error('gesperrt'); }, setItem() {} };
  assert.deepEqual(ladeStand(l), leererStand());
});

test('kein Lager vorhanden → leerer Stand, sichern wirft nicht', () => {
  assert.deepEqual(ladeStand(undefined), leererStand());
  sichereStand(leererStand(), undefined);
});

test('setItem wirft → sichereStand wirft nicht', () => {
  const l = { getItem: () => null, setItem() { throw new Error('voll'); } };
  sichereStand(leererStand(), l);
});

test('alter Stand ohne einstellungen.punkte → wird ergänzt, Sterne bleiben', () => {
  const alt = { version: 1, sterne: 12, album: { seiten: [[3, 7]] }, spiele: { reihe: { stufe: 2, aufstieg: 1, schwach: 0 } }, einstellungen: { ton: false } };
  const s = ladeStand(lager({ 'pauls-lernspiele': JSON.stringify(alt) }));
  assert.equal(s.sterne, 12);
  assert.deepEqual(s.einstellungen, { ton: false, vorlesen: true, punkte: true });
  assert.deepEqual(s.album.seiten, [[3, 7]]);
  assert.equal(s.spiele.reihe.stufe, 2);
});

test('Stand mit kaputten Feldern wird repariert', () => {
  const s = ladeStand(lager({ 'pauls-lernspiele': JSON.stringify({ sterne: 'viele', album: { seiten: [] }, spiele: null }) }));
  assert.equal(s.sterne, 0);
  assert.deepEqual(s.album.seiten, [[]]);
  assert.deepEqual(s.spiele, {});
});

test('sichern und laden ergibt denselben Stand', () => {
  const l = lager(), s = aufgabeGeloest(leererStand());
  sichereStand(s, l);
  assert.deepEqual(ladeStand(l), s);
});
