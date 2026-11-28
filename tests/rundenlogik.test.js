import test from 'node:test';
import assert from 'node:assert/strict';
import { neueRunde, fehlversuch, hilfeGenommen, geloest, weiter, AUFGABEN_JE_RUNDE } from '../app/js/kern/rundenlogik.js';

test('eine Runde hat fünf Aufgaben', () => {
  assert.equal(AUFGABEN_JE_RUNDE, 5);
});

test('zweimal geloest zählt nur einmal', () => {
  let { r, gezaehlt } = geloest(neueRunde());
  assert.equal(gezaehlt, true);
  ({ r, gezaehlt } = geloest(r));
  assert.equal(gezaehlt, false);
  assert.equal(r.ohneHilfe, 1);
});

test('Hilfe wird genau beim zweiten Fehler fällig', () => {
  let r = neueRunde(); const faellig = [];
  for (let i = 0; i < 3; i++) { const e = fehlversuch(r); r = e.r; faellig.push(e.hilfeFaellig); }
  assert.deepEqual(faellig, [false, true, false]);
});

test('gelöst nach Hilfe zählt nicht als ohne Hilfe', () => {
  const { r, gezaehlt } = geloest(hilfeGenommen(neueRunde()));
  assert.equal(gezaehlt, true);
  assert.equal(r.ohneHilfe, 0);
});

test('gelöst nach zwei Fehlern zählt nicht als ohne Hilfe', () => {
  let r = fehlversuch(fehlversuch(neueRunde()).r).r;
  assert.equal(geloest(r).r.ohneHilfe, 0);
});

test('gelöst nach einem Fehler zählt als ohne Hilfe', () => {
  assert.equal(geloest(fehlversuch(neueRunde()).r).r.ohneHilfe, 1);
});

test('fehlversuch bei gesperrter Runde ändert nichts', () => {
  const r = geloest(neueRunde()).r;
  const e = fehlversuch(r);
  assert.deepEqual(e.r, r);
  assert.equal(e.hilfeFaellig, false);
});

test('weiter setzt fehler und hilfeGenutzt zurück und entsperrt', () => {
  let r = fehlversuch(fehlversuch(neueRunde()).r).r;
  r = weiter(geloest(r).r);
  assert.equal(r.nr, 1);
  assert.equal(r.fehler, 0);
  assert.equal(r.hilfeGenutzt, false);
  assert.equal(r.gesperrt, false);
  assert.equal(r.fertig, false);
});

test('weiter ohne geloest ändert nichts', () => {
  const r = neueRunde();
  assert.deepEqual(weiter(r), r);
});

test('nach fünfmal geloest und weiter ist die Runde fertig', () => {
  let r = neueRunde();
  for (let i = 0; i < 5; i++) r = weiter(geloest(r).r);
  assert.equal(r.fertig, true);
  assert.equal(r.ohneHilfe, 5);
  assert.equal(geloest(r).gezaehlt, false);
});
