import test from 'node:test';
import assert from 'node:assert/strict';
import { deutscheStimmen, waehleStimme, istKunststimme, TEMPI } from '../app/js/kern/stimme.js';
import { sprich, setzeVorlesen, setzeSprache } from '../app/js/kern/sprache.js';
import { leererStand } from '../app/js/kern/fortschritt.js';
import { ladeStand } from '../app/js/kern/speicher.js';

const s = (name, lang = 'de-DE', mehr = {}) => ({ name, lang, localService: true, voiceURI: name, ...mehr });
// So ähnlich meldet ein iPad seine deutschen Stimmen: die künstlichen stehen im Alphabet weit vorn.
const IPAD = [
  s('Samantha', 'en-US'), s('Anna'), s('Eddy (Deutsch (Deutschland))'), s('Flo (Deutsch (Deutschland))'),
  s('Grandma (Deutsch (Deutschland))'), s('Grandpa (Deutsch (Deutschland))'), s('Helena'), s('Martin'),
  s('Reed (Deutsch (Deutschland))'), s('Rocko (Deutsch (Deutschland))'), s('Sandy (Deutsch (Deutschland))'),
  s('Shelley (Deutsch (Deutschland))'),
];

test('nur deutsche Stimmen, die natürlichen vor den künstlichen', () => {
  const namen = deutscheStimmen(IPAD).map(v => v.name);
  assert.ok(!namen.includes('Samantha'));
  assert.equal(namen.length, 11);
  const ersteKuenstliche = namen.findIndex(n => /Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/.test(n));
  assert.equal(ersteKuenstliche, 3, namen.join(' | '));
  assert.deepEqual(namen.slice(0, 3).sort(), ['Anna', 'Helena', 'Martin']);
});

test('ohne Wunsch wird nie eine künstliche Stimme gewählt, wenn es eine natürliche gibt', () => {
  assert.ok(['Anna', 'Helena', 'Martin'].includes(waehleStimme(IPAD, '').name));
  // Auch wenn die künstliche in der Liste zuerst steht (so wählte die App bisher).
  assert.equal(waehleStimme([s('Eddy (Deutsch (Deutschland))'), s('Anna')], '').name, 'Anna');
});

test('erweiterte und Premium-Stimmen gehen vor', () => {
  const mit = [...IPAD, s('Anna (Erweitert)'), s('Petra (Premium)')];
  assert.equal(waehleStimme(mit, '').name, 'Petra (Premium)');
  assert.equal(waehleStimme([...IPAD, s('Anna (Enhanced)')], '').name, 'Anna (Enhanced)');
  assert.equal(deutscheStimmen(mit)[1].name, 'Anna (Erweitert)');
});

test('eine gewünschte Stimme gewinnt; gibt es sie nicht mehr, wird automatisch gewählt', () => {
  assert.equal(waehleStimme(IPAD, 'Martin').name, 'Martin');
  assert.equal(waehleStimme(IPAD, 'Rocko (Deutsch (Deutschland))').name, 'Rocko (Deutsch (Deutschland))', 'der Wunsch der Eltern zählt');
  assert.ok(['Anna', 'Helena', 'Martin'].includes(waehleStimme(IPAD, 'Gelöschte Stimme').name));
});

test('ohne deutsche Stimme gibt es keine (die Sprachausgabe nimmt dann ihre eigene)', () => {
  assert.equal(waehleStimme([s('Samantha', 'en-US')], ''), null);
  assert.equal(waehleStimme([], ''), null);
  assert.equal(waehleStimme(undefined, ''), null);
});

test('Deutsch aus Deutschland geht vor Österreich und der Schweiz; Kunststimmen werden erkannt', () => {
  assert.equal(waehleStimme([s('Lena', 'de-AT'), s('Lisa', 'de-DE')], '').name, 'Lisa');
  assert.equal(istKunststimme(s('Eddy (Deutsch (Deutschland))')), true);
  assert.equal(istKunststimme(s('Anna')), false);
  assert.equal(istKunststimme(s('Florian')), false, 'Florian ist nicht Flo');
});

test('drei Tempi, das mittlere ist die Voreinstellung', () => {
  assert.deepEqual(TEMPI.map(t => t.wert), [0.7, 0.85, 1]);
  assert.equal(leererStand().sprache.tempo, 0.85);
  assert.equal(leererStand().sprache.stimme, '');
});

test('sprich nimmt die gewünschte Stimme und das eingestellte Tempo', () => {
  class Aeusserung { constructor(text) { this.text = text; } }
  const gesprochen = [];
  const synth = { getVoices: () => IPAD, cancel() {}, speak: (a) => gesprochen.push(a) };
  setzeVorlesen(true);
  setzeSprache({ stimme: 'Helena', tempo: 0.7 });
  sprich('Hallo', {}, synth, Aeusserung);
  assert.equal(gesprochen[0].voice.name, 'Helena');
  assert.equal(gesprochen[0].rate, 0.7);
  setzeSprache({ stimme: '', tempo: 0.85 });
  sprich('Hallo', {}, synth, Aeusserung);
  assert.ok(!/Eddy|Flo |Rocko/.test(gesprochen[1].voice.name));
  assert.equal(gesprochen[1].rate, 0.85);
});

test('Stimme und Tempo überstehen das Laden; Unsinn wird durch die Voreinstellung ersetzt', () => {
  const lade = (sprache) => ladeStand({ getItem: () => JSON.stringify({ ...leererStand(), sprache }), setItem() {} }).sprache;
  assert.deepEqual(lade({ stimme: 'Helena', tempo: 0.7 }), { stimme: 'Helena', tempo: 0.7 });
  assert.deepEqual(lade({ stimme: 5, tempo: 'schnell' }), { stimme: '', tempo: 0.85 });
  assert.deepEqual(lade({ stimme: 'x'.repeat(300), tempo: 9 }), { stimme: '', tempo: 0.85 });
  assert.deepEqual(lade(undefined), { stimme: '', tempo: 0.85 });
});
