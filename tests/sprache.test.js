import test from 'node:test';
import assert from 'node:assert/strict';
import { sprich, setzeVorlesen } from '../app/js/kern/sprache.js';

class Aeusserung { constructor(text) { this.text = text; } }
const synth = (stimmen = []) => {
  const protokoll = [];
  return {
    protokoll,
    getVoices: () => stimmen,
    cancel: () => protokoll.push('cancel'),
    speak: (a) => protokoll.push(a),
  };
};

test('ohne speechSynthesis wirft sprich nicht', () => {
  setzeVorlesen(true);
  sprich('Hallo', undefined, Aeusserung);
  sprich('Hallo', synth(), undefined);
});

test('ohne deutsche Stimme wird trotzdem gesprochen, mit lang de-DE', () => {
  setzeVorlesen(true);
  const s = synth([]);
  sprich('Hallo Paul', s, Aeusserung);
  const a = s.protokoll.at(-1);
  assert.equal(a.text, 'Hallo Paul');
  assert.equal(a.lang, 'de-DE');
  assert.equal(a.rate, 0.9);
  assert.equal(a.voice, undefined);
});

test('eine deutsche Stimme wird gewählt', () => {
  setzeVorlesen(true);
  const anna = { lang: 'de-DE', name: 'Anna' };
  const s = synth([{ lang: 'en-US', name: 'Sam' }, anna]);
  sprich('Hallo', s, Aeusserung);
  assert.equal(s.protokoll.at(-1).voice, anna);
});

test('neue Ansage bricht die alte ab', () => {
  setzeVorlesen(true);
  const s = synth();
  sprich('Eins', s, Aeusserung);
  sprich('Zwei', s, Aeusserung);
  assert.equal(s.protokoll[2], 'cancel');
  assert.equal(s.protokoll[3].text, 'Zwei');
});

test('Vorlesen aus → speak wird nicht aufgerufen', () => {
  setzeVorlesen(false);
  const s = synth();
  sprich('Hallo', s, Aeusserung);
  assert.equal(s.protokoll.filter(e => e !== 'cancel').length, 0);
  setzeVorlesen(true);
});

test('wirft speak, wirft sprich nicht', () => {
  setzeVorlesen(true);
  sprich('Hallo', { getVoices: () => [], cancel() {}, speak() { throw new Error('x'); } }, Aeusserung);
});

test('leerer Text wird nicht gesprochen', () => {
  setzeVorlesen(true);
  const s = synth();
  sprich('', s, Aeusserung);
  assert.equal(s.protokoll.filter(e => e !== 'cancel').length, 0);
});
