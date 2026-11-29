import test from 'node:test';
import assert from 'node:assert/strict';
import { SPIELE } from '../app/js/spiele/index.js';
import { BEREICHE, bereichVon, uebersicht } from '../app/js/kern/bereiche.js';
import { heute, vortag, planeReise, holeReise, reiseSchritt } from '../app/js/kern/reise.js';
import { leererStand, rundeBeendet, setzeStufe } from '../app/js/kern/fortschritt.js';
import { ladeStand, sichereStand } from '../app/js/kern/speicher.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';

const anzahlSticker = (s) => s.album.seiten.reduce((n, seite) => n + seite.length, 0);
const spieleReise = (stand, tag, zufall) => {
  let s = holeReise(stand, tag, zufall), letzter = null;
  for (const id of s.reise.spiele) { const e = reiseSchritt(s, id, tag, zufall); s = e.stand; letzter = e.zusatz; }
  return { stand: s, zusatz: letzter };
};

// ---------- Bereiche ----------

test('jedes Spiel gehört zu genau einem Bereich, jeder Bereich hat Spiele', () => {
  const zugeordnet = BEREICHE.flatMap(b => b.spiele);
  assert.deepEqual([...zugeordnet].sort(), SPIELE.map(s => s.id).sort());
  assert.equal(new Set(zugeordnet).size, zugeordnet.length);
  for (const b of BEREICHE) { assert.ok(b.spiele.length >= 1); assert.ok(b.name && b.symbol && b.id); }
  assert.ok(BEREICHE.length >= 5);
  assert.equal(bereichVon('reime').id, 'sprache');
});

// ---------- Datum ----------

test('heute: Datum des Geräts als JJJJ-MM-TT', () => {
  assert.equal(heute(new Date(2026, 10, 30, 7, 5)), '2026-11-30');
  assert.equal(heute(new Date(2027, 0, 3, 23, 59)), '2027-01-03');
});

test('vortag: auch über Monats- und Jahresgrenzen', () => {
  assert.equal(vortag('2026-11-30'), '2026-11-29');
  assert.equal(vortag('2026-12-01'), '2026-11-30');
  assert.equal(vortag('2027-01-01'), '2026-12-31');
  assert.equal(vortag('2028-03-01'), '2028-02-29');
});

// ---------- Planen ----------

test('planeReise: drei Spiele aus drei verschiedenen Bereichen', () => {
  for (let start = 1; start <= 300; start++) {
    const plan = planeReise(leererStand(), erzeugeZufall(start));
    assert.equal(plan.length, 3);
    assert.equal(new Set(plan.map(id => bereichVon(id).id)).size, 3);
    for (const id of plan) assert.ok(SPIELE.some(s => s.id === id), id);
  }
});

test('planeReise: wenig gespielte Bereiche kommen sicher dran', () => {
  // Alles außer Sprache und Schreiben wurde schon oft gespielt.
  let stand = leererStand(); const z = erzeugeZufall(1);
  for (const b of BEREICHE) {
    if (b.id === 'sprache' || b.id === 'schreiben') continue;
    for (const id of b.spiele) for (let i = 0; i < 6; i++) stand = rundeBeendet(stand, id, 3, z, '2026-11-01').stand;
  }
  for (let start = 1; start <= 100; start++) {
    const bereiche = planeReise(stand, erzeugeZufall(start)).map(id => bereichVon(id).id);
    assert.ok(bereiche.includes('sprache') && bereiche.includes('schreiben'), bereiche.join());
  }
});

test('planeReise: im Bereich kommt das am wenigsten gespielte Spiel dran', () => {
  let stand = leererStand(); const z = erzeugeZufall(1);
  for (let i = 0; i < 4; i++) { stand = rundeBeendet(stand, 'anlaut', 3, z).stand; stand = rundeBeendet(stand, 'reime', 3, z).stand; }
  let mitSprache = 0;
  for (let start = 1; start <= 100; start++) {
    const plan = planeReise(stand, erzeugeZufall(start));
    const sprache = plan.find(id => bereichVon(id).id === 'sprache');
    if (!sprache) continue;
    mitSprache++;
    assert.equal(sprache, 'silben');
  }
  assert.ok(mitSprache >= 10, `Sprache kam nur ${mitSprache}-mal vor`);
});

test('planeReise: über viele Tage kommt jedes Spiel einmal dran', () => {
  let stand = leererStand(); const z = erzeugeZufall(7); const gesehen = new Set();
  for (let tag = 1; tag <= 30; tag++) {
    for (const id of planeReise(stand, z)) { gesehen.add(id); stand = rundeBeendet(stand, id, 3, z).stand; }
  }
  assert.equal(gesehen.size, SPIELE.length);
});

// ---------- Tagesablauf ----------

test('holeReise: am selben Tag bleibt die Reise, am nächsten gibt es eine neue', () => {
  const z = erzeugeZufall(3);
  const a = holeReise(leererStand(), '2026-11-30', z);
  assert.equal(a.reise.tag, '2026-11-30');
  assert.equal(a.reise.erledigt, 0);
  assert.equal(holeReise(a, '2026-11-30', z), a, 'gleicher Tag: derselbe Stand');
  const b = holeReise(a, '2026-12-01', z);
  assert.equal(b.reise.tag, '2026-12-01');
  assert.equal(b.reise.erledigt, 0);
});

test('reiseSchritt: nur das nächste Spiel der Reise zählt', () => {
  const z = erzeugeZufall(4), tag = '2026-11-30';
  const s = holeReise(leererStand(), tag, z);
  const falsches = SPIELE.map(x => x.id).find(id => !s.reise.spiele.includes(id));
  assert.equal(reiseSchritt(s, falsches, tag, z).zusatz, null);
  assert.equal(reiseSchritt(s, s.reise.spiele[1], tag, z).zusatz, null, 'das zweite vor dem ersten zählt nicht');
  assert.equal(reiseSchritt(s, s.reise.spiele[0], '2026-12-01', z).zusatz, null, 'falscher Tag');

  const e = reiseSchritt(s, s.reise.spiele[0], tag, z);
  assert.equal(e.stand.reise.erledigt, 1);
  assert.deepEqual(e.zusatz, { erledigt: 1, fertig: false, naechstes: s.reise.spiele[1], sticker: null, pokal: false });
  assert.equal(s.reise.erledigt, 0, 'der alte Stand bleibt unverändert');
});

test('reiseSchritt: nach dem dritten Spiel ist die Reise fertig und es gibt einen Sticker dazu', () => {
  const z = erzeugeZufall(5), tag = '2026-11-30';
  const { stand, zusatz } = spieleReise(leererStand(), tag, z);
  assert.equal(stand.reise.erledigt, 3);
  assert.equal(zusatz.fertig, true);
  assert.equal(zusatz.naechstes, null);
  assert.ok(Number.isInteger(zusatz.sticker));
  assert.equal(anzahlSticker(stand), 1);
  assert.equal(stand.serie.tage, 1);
  // Danach zählt am selben Tag nichts mehr.
  assert.equal(reiseSchritt(stand, stand.reise.spiele[0], tag, z).zusatz, null);
});

test('Serie: wächst an aufeinanderfolgenden Tagen, beginnt nach einer Pause neu', () => {
  const z = erzeugeZufall(6);
  let s = spieleReise(leererStand(), '2026-11-29', z).stand;
  s = spieleReise(s, '2026-11-30', z).stand;
  assert.equal(s.serie.tage, 2);
  s = spieleReise(s, '2026-12-01', z).stand;
  assert.equal(s.serie.tage, 3);
  s = spieleReise(s, '2026-12-04', z).stand;
  assert.equal(s.serie.tage, 1);
});

// ---------- Statistik und Übersicht ----------

test('rundeBeendet zählt Runden, Aufgaben ohne Hilfe und den letzten Spieltag', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  s = rundeBeendet(s, 'reime', 4, z, '2026-11-29').stand;
  s = rundeBeendet(s, 'reime', 2, z, '2026-11-30').stand;
  assert.deepEqual(s.statistik.reime, { runden: 2, ohneHilfe: 6, zuletzt: '2026-11-30' });
  assert.equal(s.statistik.silben, undefined);
});

test('uebersicht: je Bereich die Spiele mit Stufe, Runden, Quote und Hinweis', () => {
  let s = setzeStufe(leererStand(), 'reime', 3); const z = erzeugeZufall(1);
  for (let i = 0; i < 3; i++) s = rundeBeendet(s, 'silben', 1, z, '2026-11-30').stand;   // 3 von 15 ohne Hilfe
  for (let i = 0; i < 2; i++) s = rundeBeendet(s, 'anlaut', 3, z, '2026-11-28').stand;   // 6 von 10
  s = rundeBeendet(s, 'memory', 0, z, '2026-11-30').stand;                                // erst eine Runde
  const u = uebersicht(s);
  assert.deepEqual(u.map(b => b.id), BEREICHE.map(b => b.id));
  const sprache = Object.fromEntries(u.find(b => b.id === 'sprache').spiele.map(x => [x.id, x]));
  assert.equal(sprache.silben.runden, 3);
  assert.equal(sprache.silben.quote, 0.2);
  assert.equal(sprache.silben.hinweis, 'hilfe');
  assert.equal(sprache.silben.zuletzt, '2026-11-30');
  assert.equal(sprache.anlaut.quote, 0.6);
  assert.equal(sprache.anlaut.hinweis, null);
  assert.equal(sprache.reime.hinweis, 'neu');
  assert.equal(sprache.reime.quote, null);
  assert.equal(sprache.reime.runden, 0);
  const memory = u.find(b => b.id === 'merken').spiele.find(x => x.id === 'memory');
  assert.equal(memory.hinweis, null, 'eine einzelne Runde reicht nicht für den Hinweis');
});

// ---------- Speichern ----------

test('Reise, Serie und Statistik überstehen Sichern und Laden', () => {
  const d = {}; const lager = { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } };
  const z = erzeugeZufall(9);
  let s = rundeBeendet(leererStand(), 'reime', 4, z, '2026-11-30').stand;
  s = spieleReise(s, '2026-11-30', z).stand;
  sichereStand(s, lager);
  assert.deepEqual(ladeStand(lager), s);
});

test('kaputte Reise-, Serien- und Statistikdaten werden verworfen, der Rest bleibt', () => {
  const lade = (roh) => ladeStand({ getItem: () => JSON.stringify({ ...leererStand(), sterne: 9, ...roh }), setItem() {} });
  for (const reise of [5, 'x', { tag: 1 }, { tag: '2026-11-30', spiele: ['reime'], erledigt: 0 },
    { tag: '2026-11-30', spiele: ['reime', 'gibtesnicht', 'memory'], erledigt: 0 },
    { tag: '2026-11-30', spiele: ['reime', 'memory', 'sudoku'], erledigt: 7 }]) {
    const s = lade({ reise });
    assert.equal(s.reise, null, JSON.stringify(reise));
    assert.equal(s.sterne, 9);
  }
  assert.deepEqual(lade({ serie: 'x' }).serie, { tage: 0, tag: null });
  assert.deepEqual(lade({ statistik: { reime: { runden: -2, ohneHilfe: 'x' }, memory: 5 } }).statistik, {});
  // Ein Stand von vor der Tagesreise bekommt die neuen Felder.
  const alt = ladeStand({ getItem: () => JSON.stringify({ version: 1, sterne: 3, album: { seiten: [[1]] }, spiele: {}, einstellungen: {} }), setItem() {} });
  assert.equal(alt.reise, null);
  assert.deepEqual(alt.statistik, {});
  assert.deepEqual(alt.serie, { tage: 0, tag: null });
});

// Prüfung 30.11.
test('Zusatz-Sticker der Reise füllt die Albumseite: Pokal und neue Seite', () => {
  const z = erzeugeZufall(11), tag = '2026-11-30';
  const voll = { ...leererStand(), album: { seiten: [Array.from({ length: 59 }, (_, i) => i)] } };
  const { stand, zusatz } = spieleReise(voll, tag, z);
  assert.equal(zusatz.pokal, true);
  assert.equal(zusatz.sticker, 59);
  assert.equal(stand.album.seiten[0].length, 60);
  assert.deepEqual(stand.album.seiten[1], []);
});

test('Serie: liegt der gespeicherte Tag in der Zukunft, beginnt sie neu', () => {
  const z = erzeugeZufall(12);
  const s = spieleReise({ ...leererStand(), serie: { tage: 9, tag: '2027-05-01' } }, '2026-11-30', z).stand;
  assert.deepEqual(s.serie, { tage: 1, tag: '2026-11-30' });
});

test('eine fertige Reise von gestern wird heute durch eine neue ersetzt', () => {
  const z = erzeugeZufall(13);
  const gestern = spieleReise(leererStand(), '2026-11-29', z).stand;
  const heuteStand = holeReise(gestern, '2026-11-30', z);
  assert.equal(heuteStand.reise.erledigt, 0);
  assert.equal(heuteStand.reise.tag, '2026-11-30');
});

test('Statistik mit mehr gelösten Aufgaben als möglich wird verworfen', () => {
  const s = ladeStand({ getItem: () => JSON.stringify({ ...leererStand(), statistik: { reime: { runden: 1, ohneHilfe: 6, zuletzt: null }, silben: { runden: 1, ohneHilfe: 5, zuletzt: null } } }), setItem() {} });
  assert.deepEqual(Object.keys(s.statistik), ['silben']);
});
