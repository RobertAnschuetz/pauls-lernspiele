import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zerlege, teile, ohneNaehte, schluessel, FESTE_SAETZE } from '../app/js/kern/saetze.js';
import { ladeAufnahmen, vergissAufnahmen, anzahlAufnahmen, stueckeFuer, spieleAufnahmen, stoppeAufnahmen } from '../app/js/kern/aufnahmen.js';
import { aufzaehlung } from '../app/js/kern/sprechen.js';
import { sammle } from '../tools/saetze.mjs';
import { SPIELE } from '../app/js/spiele/index.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';
import { leererStand, HOECHSTE_STUFE } from '../app/js/kern/fortschritt.js';

// ---------- Zerlegen ----------

test('eine Ansage zerfällt an Satzenden, Doppelpunkten und Nähten', () => {
  assert.deepEqual(
    zerlege(`Banane. Was reimt sich auf Banane? ${aufzaehlung(['Hase', 'Sahne', 'Dose'])}?`),
    ['Banane', 'Was reimt sich auf Banane?', 'Hase,', 'Sahne', 'oder Dose?'],
  );
  assert.deepEqual(zerlege('Klatsche noch einmal mit: Ba, na, ne.'), ['Klatsche noch einmal mit:', 'Ba, na, ne']);
  assert.deepEqual(zerlege('Wo ist das M ? M wie Maus.'), ['Wo ist das M?', 'M wie Maus']);
  assert.deepEqual(zerlege(''), []);
  assert.deepEqual(zerlege(null), []);
});

test('nach jedem Stück steht fest, wie lang die Pause ist', () => {
  assert.deepEqual(teile('Hase, |Sahne |oder Dose? Gut.').map(t => t.pause), ['komma', 'naht', 'satz', 'satz']);
});

test('ohne Nähte bleibt der Satz, wie man ihn schreibt', () => {
  assert.equal(ohneNaehte(aufzaehlung(['Maus', 'Mond', 'Ball'])), 'Maus, Mond oder Ball');
  assert.equal(ohneNaehte(aufzaehlung(['Maus', 'Mond'], 'und')), 'Maus und Mond');
  assert.equal(ohneNaehte(aufzaehlung(['Maus'])), 'Maus');
});

test('der Schlüssel ist acht Hex-Zeichen lang und hängt nur vom Satz ab', () => {
  assert.match(schluessel('Banane'), /^[0-9a-f]{8}$/);
  assert.equal(schluessel('Banane'), schluessel('Banane'));
  assert.notEqual(schluessel('Banane'), schluessel('Banane?'));
});

// ---------- Die Sammlung ist vollständig ----------

const SAMMLUNG = sammle(3000);

test('keine zwei Sätze teilen sich einen Schlüssel', () => {
  assert.equal(new Set(SAMMLUNG.map(schluessel)).size, SAMMLUNG.length);
});

test('die Zahl der Aufnahmen bleibt überschaubar', () => {
  // Gemessen mit zehn Stufen: 5179 Stücke (120337 Zeichen). Die Grenze lässt etwa 15 % Luft.
  assert.ok(SAMMLUNG.length < 6000, `${SAMMLUNG.length} Sätze`);
});

test('kein Stück enthält einen kaputten Platzhalter (undefined, NaN, null)', () => {
  for (const stueck of SAMMLUNG) assert.doesNotMatch(stueck, /undefined|NaN|null|\[object/, stueck);
});

test('für jede Stufe gibt es die Ansage „Stufe …"', () => {
  const stufen = FESTE_SAETZE.filter(s => /^Stufe \p{L}+\.$/u.test(s));
  assert.equal(stufen.length, HOECHSTE_STUFE);
  assert.equal(new Set(stufen).size, HOECHSTE_STUFE);
});

test('feste Sätze sind dabei', () => {
  for (const s of FESTE_SAETZE) for (const stueck of zerlege(s)) assert.ok(SAMMLUNG.includes(stueck), stueck);
});

test('auch neue, nie gesammelte Aufgaben bestehen fast nur aus gesammelten Stücken', () => {
  const bekannt = new Set(SAMMLUNG);
  const stand = leererStand();
  let alle = 0, fremd = 0;
  for (const spiel of SPIELE) {
    for (let stufe = 1; stufe <= HOECHSTE_STUFE; stufe++) {
      for (let saat = 1; saat <= 150; saat++) {
        const a = spiel.neueAufgabe(stufe, erzeugeZufall(1e6 + saat * 31 + stufe), stand.einstellungen, stand.lernstand);
        for (const text of [a.ansage, a.erklaerung, ...(a.warum ?? [])]) {
          if (typeof text !== 'string') continue;
          alle++;
          if (!zerlege(text).every(s => bekannt.has(s))) fremd++;
        }
      }
    }
  }
  assert.ok(fremd / alle < 0.005, `${fremd} von ${alle} Ansagen enthalten ein unbekanntes Stück`);
});

// ---------- Laden und Abspielen ----------

function paketMit(saetze) {
  const clips = {};
  let ab = 0;
  saetze.forEach((s) => { clips[schluessel(s)] = [0, ab, 10]; ab += 10; });
  const index = { stimme: 'test', pakete: ['paket-1.bin'], clips };
  const hole = async (adresse) => (adresse.endsWith('index.json')
    ? { ok: true, json: async () => index }
    : { ok: true, arrayBuffer: async () => new ArrayBuffer(ab) });
  return hole;
}

class Tonausgang {
  constructor() { this.state = 'running'; this.currentTime = 5; this.destination = {}; this.gestartet = []; this.scheitern = false; }
  decodeAudioData(daten, gut, schlecht) { if (this.scheitern) schlecht(new Error('kaputt')); else gut({ duration: 1, bytes: daten.byteLength }); }
  createBufferSource() {
    const q = { connect() {}, start: (zeit) => this.gestartet.push({ q, zeit }), stop() { q.gestoppt = true; }, onended: null };
    return q;
  }
  resume() { return Promise.resolve(); }
}
const gleich = () => new Promise(gut => setImmediate(gut));

test('ohne Verzeichnis gibt es keine Aufnahmen', async () => {
  vergissAufnahmen();
  assert.equal(await ladeAufnahmen(async () => ({ ok: false })), false);
  assert.equal(await ladeAufnahmen(async () => { throw new Error('offline'); }), false);
  assert.equal(await ladeAufnahmen(async () => ({ ok: true, json: async () => ({ pakete: ['../boese'], clips: {} }) })), false);
  assert.equal(anzahlAufnahmen(), 0);
  assert.equal(stueckeFuer('Banane.'), null);
  assert.equal(spieleAufnahmen('Banane.', new Tonausgang()), false);
});

test('eine Ansage wird nur gespielt, wenn jedes Stück eine Aufnahme hat', async () => {
  vergissAufnahmen();
  assert.equal(await ladeAufnahmen(paketMit(['Banane', 'Das reimt sich'])), true);
  assert.equal(anzahlAufnahmen(), 2);
  assert.equal(stueckeFuer('Banane. Das reimt sich.').length, 2);
  assert.equal(stueckeFuer('Banane. Das reimt sich nicht.'), null);
  assert.equal(stueckeFuer(''), null);
});

test('die Stücke laufen nacheinander, mit Pause, und melden das Ende genau einmal', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  vergissAufnahmen();
  await ladeAufnahmen(paketMit(['Hase,', 'Dose', 'Das reimt sich nicht']));
  const ac = new Tonausgang();
  let enden = 0;
  assert.equal(spieleAufnahmen('Hase, |Dose. Das reimt sich nicht.', ac, { beiEnde: () => enden++ }), true);
  await gleich();
  assert.equal(ac.gestartet.length, 3);
  const [a, b, c] = ac.gestartet.map(g => g.zeit);
  assert.ok(a >= 5 && b > a + 1 && b < a + 1.3 && c > b + 1.2, `${a} ${b} ${c}`);
  assert.equal(enden, 0);
  ac.gestartet[2].q.onended();
  t.mock.timers.tick(60000);
  assert.equal(enden, 1);
});

test('meldet das Gerät kein Ende, geht es nach der Spieldauer trotzdem weiter', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  vergissAufnahmen();
  await ladeAufnahmen(paketMit(['Banane']));
  let enden = 0;
  spieleAufnahmen('Banane.', new Tonausgang(), { beiEnde: () => enden++ });
  await gleich();
  t.mock.timers.tick(500);
  assert.equal(enden, 0);
  t.mock.timers.tick(2000);
  assert.equal(enden, 1);
});

test('eine neue Ansage oder Schweigen bricht die laufende ab und meldet deren Ende', async () => {
  vergissAufnahmen();
  await ladeAufnahmen(paketMit(['Banane', 'Hase']));
  const ac = new Tonausgang();
  let erste = 0, zweite = 0;
  spieleAufnahmen('Banane.', ac, { beiEnde: () => erste++ });
  await gleich();
  spieleAufnahmen('Hase.', ac, { beiEnde: () => zweite++ });
  assert.equal(erste, 1);
  assert.equal(ac.gestartet[0].q.gestoppt, true);
  await gleich();
  stoppeAufnahmen();
  assert.equal(zweite, 1);
  stoppeAufnahmen();
  assert.equal(zweite, 1);
});

test('lässt sich eine Aufnahme nicht entpacken, übernimmt das Gerät', async () => {
  vergissAufnahmen();
  await ladeAufnahmen(paketMit(['Banane']));
  const ac = new Tonausgang();
  ac.scheitern = true;
  let enden = 0, fehler = 0;
  assert.equal(spieleAufnahmen('Banane.', ac, { beiEnde: () => enden++, beiFehler: () => fehler++ }), true);
  await gleich();
  assert.deepEqual([enden, fehler], [0, 1]);
  vergissAufnahmen();
});

// ---------- Offline ----------

test('der Zwischenspeicher der Stimme übersteht einen Versionswechsel', () => {
  const sw = readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /n !== VERSION && n !== 'lernspiele-ton'/);
  assert.match(sw, /caches\.open\('lernspiele-ton'\)/);
});
