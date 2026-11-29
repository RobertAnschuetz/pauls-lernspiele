import test from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeZufall } from '../app/js/kern/zufall.js';
import {
  leererStand, stufeVon, aufgabeGeloest, rundeBeendet, setzeStufe, setzeEinstellung,
} from '../app/js/kern/fortschritt.js';

const friere = (o) => { Object.values(o).forEach(v => v && typeof v === 'object' && friere(v)); return Object.freeze(o); };

test('leerer Stand: keine Sterne, eine leere Albumseite, alles an', () => {
  const s = leererStand();
  assert.equal(s.sterne, 0);
  assert.deepEqual(s.album.seiten, [[]]);
  assert.deepEqual(s.einstellungen, { ton: true, vorlesen: true, punkte: true });
  assert.equal(stufeVon(s, 'reihe'), 1);
});

test('aufgabeGeloest gibt einen Stern', () => {
  assert.equal(aufgabeGeloest(aufgabeGeloest(leererStand())).sterne, 2);
});

test('drei starke Runden heben die Stufe', () => {
  let s = leererStand(); const z = erzeugeZufall(1); let r;
  for (let i = 0; i < 3; i++) { r = rundeBeendet(s, 'reihe', 4, z); s = r.stand; }
  assert.equal(r.stufe, 'hoch');
  assert.equal(stufeVon(s, 'reihe'), 2);
});

test('zwei starke Runden reichen nicht', () => {
  let s = leererStand(); const z = erzeugeZufall(1); let r;
  for (let i = 0; i < 2; i++) { r = rundeBeendet(s, 'reihe', 4, z); s = r.stand; }
  assert.equal(r.stufe, 'gleich');
  assert.equal(stufeVon(s, 'reihe'), 1);
});

test('Runde mit drei ohne Hilfe zählt nicht für den Aufstieg', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  for (let i = 0; i < 5; i++) s = rundeBeendet(s, 'reihe', 3, z).stand;
  assert.equal(stufeVon(s, 'reihe'), 1);
});

test('starke Runden müssen nicht hintereinander liegen', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  for (const n of [4, 3, 4, 2, 4]) s = rundeBeendet(s, 'reihe', n, z).stand;
  assert.equal(stufeVon(s, 'reihe'), 2);
});

test('zwei schwache Runden hintereinander senken die Stufe', () => {
  let s = setzeStufe(leererStand(), 'reihe', 2); const z = erzeugeZufall(1);
  s = rundeBeendet(s, 'reihe', 1, z).stand;
  const r = rundeBeendet(s, 'reihe', 0, z);
  assert.equal(r.stufe, 'runter');
  assert.equal(stufeVon(r.stand, 'reihe'), 1);
});

test('eine mittlere Runde dazwischen setzt die schwachen zurück', () => {
  let s = setzeStufe(leererStand(), 'reihe', 2); const z = erzeugeZufall(1);
  for (const n of [1, 2, 1]) s = rundeBeendet(s, 'reihe', n, z).stand;
  assert.equal(stufeVon(s, 'reihe'), 2);
});

test('Stufe bleibt zwischen 1 und 5', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  for (let i = 0; i < 10; i++) s = rundeBeendet(s, 'reihe', 5, z).stand;
  assert.equal(stufeVon(s, 'reihe'), 5);
  s = leererStand();
  for (let i = 0; i < 10; i++) s = rundeBeendet(s, 'reihe', 0, z).stand;
  assert.equal(stufeVon(s, 'reihe'), 1);
});

test('Stufen der Spiele sind unabhängig', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  for (let i = 0; i < 3; i++) s = rundeBeendet(s, 'reihe', 5, z).stand;
  assert.equal(stufeVon(s, 'reihe'), 4);
  assert.equal(stufeVon(s, 'sudoku'), 1);
});

test('jede Runde bringt einen Sticker, der noch fehlte', () => {
  const r = rundeBeendet(leererStand(), 'reihe', 0, erzeugeZufall(3));
  assert.ok(r.sticker >= 0 && r.sticker < 60);
  assert.deepEqual(r.stand.album.seiten, [[r.sticker]]);
  assert.equal(r.pokal, false);
});

test('60 Runden füllen die Seite ohne Doppelte, dann Pokal und neue Seite', () => {
  let s = leererStand(); const z = erzeugeZufall(5); let r;
  for (let i = 0; i < 60; i++) { r = rundeBeendet(s, 'reihe', 2, z); s = r.stand; }
  assert.equal(new Set(s.album.seiten[0]).size, 60);
  assert.equal(r.pokal, true);
  assert.deepEqual(s.album.seiten[1], []);
  r = rundeBeendet(s, 'reihe', 2, z);
  assert.equal(r.stand.album.seiten[1].length, 1);
  assert.equal(r.pokal, false);
});

test('setzeStufe setzt die Zähler zurück und begrenzt auf 1 bis 5', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  for (let i = 0; i < 2; i++) s = rundeBeendet(s, 'reihe', 4, z).stand;
  s = setzeStufe(s, 'reihe', 2);
  assert.deepEqual(s.spiele.reihe, { stufe: 2, aufstieg: 0, schwach: 0 });
  assert.equal(stufeVon(setzeStufe(s, 'reihe', 9), 'reihe'), 5);
});

test('setzeEinstellung ändert genau einen Schalter', () => {
  const s = setzeEinstellung(leererStand(), 'ton', false);
  assert.deepEqual(s.einstellungen, { ton: false, vorlesen: true, punkte: true });
});

test('der alte Stand bleibt unverändert', () => {
  const s = friere(leererStand()); const z = erzeugeZufall(1);
  aufgabeGeloest(s);
  rundeBeendet(s, 'reihe', 5, z);
  setzeStufe(s, 'reihe', 3);
  setzeEinstellung(s, 'punkte', false);
  assert.deepEqual(s, leererStand());
});

test('eine Runde ganz ohne Hilfe hebt die Stufe sofort', () => {
  const r = rundeBeendet(leererStand(), 'reihe', 5, erzeugeZufall(1));
  assert.equal(r.stufe, 'hoch');
  assert.equal(stufeVon(r.stand, 'reihe'), 2);
  assert.deepEqual(r.stand.spiele.reihe, { stufe: 2, aufstieg: 0, schwach: 0 });
});

test('auf Stufe 5 geht es nicht höher', () => {
  const r = rundeBeendet(setzeStufe(leererStand(), 'reihe', 5), 'reihe', 5, erzeugeZufall(1));
  assert.equal(r.stufe, 'gleich');
  assert.equal(stufeVon(r.stand, 'reihe'), 5);
});
