import test from 'node:test';
import assert from 'node:assert/strict';
import { sprich, setzeVorlesen } from '../app/js/kern/sprache.js';
import { sprechdauer } from '../app/js/kern/sprechen.js';

class Aeusserung { constructor(text) { this.text = text; } }
const synth = (stimmen = []) => {
  const protokoll = [];
  return {
    protokoll,
    getVoices: () => stimmen,
    cancel: () => protokoll.push('cancel'),
    speak: (a) => protokoll.push(a),
    letzte: () => protokoll.filter(e => e !== 'cancel').at(-1),
  };
};

test('ohne speechSynthesis wirft sprich nicht', () => {
  setzeVorlesen(true);
  sprich('Hallo', {}, undefined, Aeusserung);
  sprich('Hallo', {}, synth(), undefined);
});

test('ohne deutsche Stimme wird trotzdem gesprochen, mit lang de-DE', () => {
  setzeVorlesen(true);
  const s = synth([]);
  sprich('Hallo Paul', {}, s, Aeusserung);
  const a = s.letzte();
  assert.equal(a.text, 'Hallo Paul');
  assert.equal(a.lang, 'de-DE');
  assert.equal(a.rate, 0.85);
  assert.equal(a.voice, undefined);
});

test('eine deutsche Stimme wird gewählt', () => {
  setzeVorlesen(true);
  const anna = { lang: 'de-DE', name: 'Anna' };
  const s = synth([{ lang: 'en-US', name: 'Sam' }, anna]);
  sprich('Hallo', {}, s, Aeusserung);
  assert.equal(s.letzte().voice, anna);
});

test('neue Ansage bricht die alte ab', () => {
  setzeVorlesen(true);
  const s = synth();
  sprich('Eins', {}, s, Aeusserung);
  sprich('Zwei', {}, s, Aeusserung);
  assert.equal(s.protokoll[2], 'cancel');
  assert.equal(s.protokoll[3].text, 'Zwei');
});

test('Vorlesen aus → speak wird nicht aufgerufen', () => {
  setzeVorlesen(false);
  const s = synth();
  sprich('Hallo', {}, s, Aeusserung);
  assert.equal(s.letzte(), undefined);
  setzeVorlesen(true);
});

test('wirft speak, wirft sprich nicht', () => {
  setzeVorlesen(true);
  sprich('Hallo', {}, { getVoices: () => [], cancel() {}, speak() { throw new Error('x'); } }, Aeusserung);
});

// ---------- beiEnde: Die Runde darf nie an der Sprachausgabe hängen bleiben ----------

test('beiEnde kommt, wenn das Gerät das Ende meldet', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  setzeVorlesen(true);
  const s = synth(); let enden = 0;
  sprich('Hallo', { beiEnde: () => enden++ }, s, Aeusserung);
  assert.equal(enden, 0);
  s.letzte().onend();
  assert.equal(enden, 1);
});

test('beiEnde kommt sofort, wenn gar nicht gesprochen wird', () => {
  let enden = 0;
  const zaehle = { beiEnde: () => enden++ };
  setzeVorlesen(true);
  sprich('Hallo', zaehle, undefined, Aeusserung);
  sprich('', zaehle, synth(), Aeusserung);
  setzeVorlesen(false);
  sprich('Hallo', zaehle, synth(), Aeusserung);
  setzeVorlesen(true);
  sprich('Hallo', zaehle, { getVoices: () => [], cancel() {}, speak() { throw new Error('x'); } }, Aeusserung);
  assert.equal(enden, 4);
});

test('beiEnde kommt nach der geschätzten Sprechdauer, wenn das Gerät nichts meldet', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  setzeVorlesen(true);
  let enden = 0;
  sprich('Maus und Mond', { beiEnde: () => enden++ }, synth(), Aeusserung);
  t.mock.timers.tick(sprechdauer('Maus und Mond') / 0.85 - 2);
  assert.equal(enden, 0);
  t.mock.timers.tick(4);
  assert.equal(enden, 1);
});

test('beiEnde kommt nie doppelt', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  setzeVorlesen(true);
  const s = synth(); let enden = 0;
  sprich('Hallo', { beiEnde: () => enden++ }, s, Aeusserung);
  s.letzte().onend();
  s.letzte().onerror();
  t.mock.timers.tick(30000);
  assert.equal(enden, 1);
});
