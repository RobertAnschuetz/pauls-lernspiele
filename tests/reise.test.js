import test from 'node:test';
import assert from 'node:assert/strict';
import { SPIELE } from '../app/js/spiele/index.js';
import { BEREICHE, bereichVon, uebersicht } from '../app/js/kern/bereiche.js';
import { heute, vortag, planeReise, holeReise, reiseSchritt, AUFTRAEGE, auftragFuer } from '../app/js/kern/reise.js';
import { leererStand, rundeBeendet, setzeStufe } from '../app/js/kern/fortschritt.js';
import { ladeStand, sichereStand } from '../app/js/kern/speicher.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';

const anzahlSticker = (s) => s.album.seiten.reduce((n, seite) => n + seite.length, 0);
const spieleReise = (stand, tag, zufall) => {
  let s = holeReise(stand, tag, zufall), letzter = null;
  for (const id of s.reise.spiele) { const e = reiseSchritt(s, id, tag, zufall); s = e.stand; letzter = e.zusatz; }
  return { stand: s, zusatz: letzter };
};
const KERN = BEREICHE.filter(b => b.kern).map(b => b.id);

// ---------- Bereiche ----------

test('jedes Spiel gehört zu genau einem Bereich, jeder Bereich hat Spiele', () => {
  const zugeordnet = BEREICHE.flatMap(b => b.spiele);
  assert.deepEqual([...zugeordnet].sort(), SPIELE.map(s => s.id).sort());
  assert.equal(new Set(zugeordnet).size, zugeordnet.length);
  for (const b of BEREICHE) { assert.ok(b.spiele.length >= 1); assert.ok(b.name && b.symbol && b.id); }
  assert.equal(bereichVon('reime').id, 'sprache');
});

test('Kernbereiche sind Sprache, Zahlen und Schreiben', () => {
  assert.deepEqual([...KERN].sort(), ['schreiben', 'sprache', 'zahlen']);
});

// ---------- Datum ----------

test('heute: Datum des Geräts als JJJJ-MM-TT', () => {
  assert.equal(heute(new Date(2026, 10, 30, 7, 5)), '2026-11-30');
  assert.equal(heute(new Date(2027, 0, 3, 23, 59)), '2027-01-03');
});

test('vortag: auch über Monats- und Jahresgrenzen', () => {
  assert.equal(vortag('2026-12-01'), '2026-11-30');
  assert.equal(vortag('2027-01-01'), '2026-12-31');
  assert.equal(vortag('2028-03-01'), '2028-02-29');
});

// ---------- Planen ----------

test('planeReise: zwei Kernspiele aus zwei Kernbereichen, dann ein Knobelspiel, nie Farben', () => {
  for (let start = 1; start <= 300; start++) {
    const plan = planeReise(leererStand(), erzeugeZufall(start));
    assert.equal(plan.length, 3);
    const bereiche = plan.map(id => bereichVon(id));
    assert.ok(bereiche[0].kern && bereiche[1].kern, plan.join());
    assert.notEqual(bereiche[0].id, bereiche[1].id);
    assert.ok(!bereiche[2].kern, plan.join());
    assert.ok(!plan.includes('farben'));
    for (const id of plan) assert.ok(SPIELE.some(s => s.id === id), id);
  }
});

test('planeReise: die zwei am wenigsten gespielten Kernbereiche kommen dran', () => {
  let stand = leererStand(); const z = erzeugeZufall(1);
  for (const id of bereichVon('zaehlen').spiele) for (let i = 0; i < 6; i++) stand = rundeBeendet(stand, id, 3, z, '2026-11-01').stand;
  for (let start = 1; start <= 100; start++) {
    const bereiche = planeReise(stand, erzeugeZufall(start)).slice(0, 2).map(id => bereichVon(id).id).sort();
    assert.deepEqual(bereiche, ['schreiben', 'sprache']);
  }
});

test('planeReise: im Bereich kommt das am wenigsten gespielte Spiel dran', () => {
  let stand = leererStand(); const z = erzeugeZufall(1);
  const sprache = bereichVon('silben').spiele;
  for (const id of sprache.filter(x => x !== 'silben')) for (let i = 0; i < 4; i++) stand = rundeBeendet(stand, id, 3, z).stand;
  // Die anderen Kernbereiche wurden noch mehr gespielt, damit Sprache überhaupt drankommt.
  for (const id of [...bereichVon('zaehlen').spiele, ...bereichVon('nachfahren').spiele]) for (let i = 0; i < 6; i++) stand = rundeBeendet(stand, id, 3, z).stand;
  let mitSprache = 0;
  for (let start = 1; start <= 100; start++) {
    const gewaehlt = planeReise(stand, erzeugeZufall(start)).find(id => bereichVon(id).id === 'sprache');
    if (!gewaehlt) continue;
    mitSprache++;
    assert.equal(gewaehlt, 'silben');
  }
  assert.ok(mitSprache >= 10);
});

test('planeReise: über viele Tage kommt jedes Spiel außer Farben einmal dran', () => {
  let stand = leererStand(); const z = erzeugeZufall(7); const gesehen = new Set();
  for (let tag = 1; tag <= 40; tag++) {
    for (const id of planeReise(stand, z)) { gesehen.add(id); stand = rundeBeendet(stand, id, 3, z).stand; }
  }
  assert.deepEqual([...gesehen].sort(), SPIELE.map(s => s.id).filter(id => id !== 'farben').sort());
});

// ---------- Tagesablauf ----------

test('holeReise: am selben Tag bleibt die Reise, am nächsten gibt es eine neue', () => {
  const z = erzeugeZufall(3);
  const a = holeReise(leererStand(), '2026-11-30', z);
  assert.equal(a.reise.erledigt, 0);
  assert.equal(holeReise(a, '2026-11-30', z), a);
  const b = holeReise(spieleReise(a, '2026-11-30', z).stand, '2026-12-01', z);
  assert.equal(b.reise.tag, '2026-12-01');
  assert.equal(b.reise.erledigt, 0);
});

test('reiseSchritt: nur das nächste Spiel der Reise zählt', () => {
  const z = erzeugeZufall(4), tag = '2026-11-30';
  const s = holeReise(leererStand(), tag, z);
  const falsches = SPIELE.map(x => x.id).find(id => !s.reise.spiele.includes(id));
  assert.equal(reiseSchritt(s, falsches, tag, z).zusatz, null);
  assert.equal(reiseSchritt(s, s.reise.spiele[1], tag, z).zusatz, null);
  assert.equal(reiseSchritt(s, s.reise.spiele[0], '2026-12-01', z).zusatz, null);
  const e = reiseSchritt(s, s.reise.spiele[0], tag, z);
  assert.deepEqual(e.zusatz, { erledigt: 1, fertig: false, naechstes: s.reise.spiele[1] });
  assert.equal(s.reise.erledigt, 0);
});

test('reiseSchritt: nach dem dritten Spiel ist die Reise fertig – ohne Zusatz-Sticker und ohne Serie', () => {
  const z = erzeugeZufall(5), tag = '2026-11-30';
  const { stand, zusatz } = spieleReise(leererStand(), tag, z);
  assert.deepEqual(zusatz, { erledigt: 3, fertig: true, naechstes: null });
  assert.equal(anzahlSticker(stand), 0, 'die Reise selbst bringt keinen Sticker');
  assert.equal('serie' in stand, false);
  assert.equal(reiseSchritt(stand, stand.reise.spiele[0], tag, z).zusatz, null);
});

// ---------- Aufträge für die echte Welt ----------

test('Aufträge: je Kernbereich mindestens fünf, kurz und an einen Erwachsenen gerichtet', () => {
  assert.deepEqual(Object.keys(AUFTRAEGE).sort(), [...KERN].sort());
  for (const [bereich, liste] of Object.entries(AUFTRAEGE)) {
    assert.ok(liste.length >= 5, bereich);
    assert.equal(new Set(liste).size, liste.length);
    for (const a of liste) { assert.ok(a.length >= 20 && a.length <= 140, a); assert.match(a, /Mama oder Papa/); }
  }
});

test('auftragFuer: kommt aus einem der Kernbereiche der Reise', () => {
  for (let start = 1; start <= 100; start++) {
    const z = erzeugeZufall(start);
    const s = holeReise(leererStand(), '2026-11-30', z);
    const erlaubt = s.reise.spiele.slice(0, 2).flatMap(id => AUFTRAEGE[bereichVon(id).id]);
    assert.ok(erlaubt.includes(auftragFuer(s.reise, z)));
  }
});

// ---------- Statistik und Übersicht ----------

test('rundeBeendet zählt Runden, Aufgaben ohne Hilfe und den letzten Spieltag', () => {
  let s = leererStand(); const z = erzeugeZufall(1);
  s = rundeBeendet(s, 'reime', 4, z, '2026-11-29').stand;
  s = rundeBeendet(s, 'reime', 2, z, '2026-11-30').stand;
  assert.deepEqual(s.statistik.reime, { runden: 2, ohneHilfe: 6, zuletzt: '2026-11-30' });
});

test('uebersicht: je Bereich die Spiele mit Stufe, Runden, Quote und Hinweis', () => {
  let s = setzeStufe(leererStand(), 'reime', 3); const z = erzeugeZufall(1);
  for (let i = 0; i < 3; i++) s = rundeBeendet(s, 'silben', 1, z, '2026-11-30').stand;
  for (let i = 0; i < 2; i++) s = rundeBeendet(s, 'anlaut', 3, z, '2026-11-28').stand;
  s = rundeBeendet(s, 'memory', 0, z, '2026-11-30').stand;
  const u = uebersicht(s);
  assert.deepEqual(u.map(b => b.id), BEREICHE.map(b => b.id));
  assert.equal(u.find(b => b.id === 'sprache').kern, true);
  const sprache = Object.fromEntries(u.find(b => b.id === 'sprache').spiele.map(x => [x.id, x]));
  assert.equal(sprache.silben.quote, 0.2);
  assert.equal(sprache.silben.hinweis, 'hilfe');
  assert.equal(sprache.anlaut.hinweis, null);
  assert.equal(sprache.reime.hinweis, 'neu');
  assert.equal(u.find(b => b.id === 'merken').spiele.find(x => x.id === 'memory').hinweis, null);
});

// ---------- Speichern ----------

test('Reise und Statistik überstehen Sichern und Laden', () => {
  const d = {}; const lager = { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } };
  const z = erzeugeZufall(9);
  let s = rundeBeendet(leererStand(), 'reime', 4, z, '2026-11-30').stand;
  s = spieleReise(s, '2026-11-30', z).stand;
  sichereStand(s, lager);
  assert.deepEqual(ladeStand(lager), s);
});

test('kaputte Reise- und Statistikdaten werden verworfen, der Rest bleibt', () => {
  const lade = (roh) => ladeStand({ getItem: () => JSON.stringify({ ...leererStand(), sterne: 9, ...roh }), setItem() {} });
  for (const reise of [5, 'x', { tag: 1 }, { tag: '2026-11-30', spiele: ['reime'], erledigt: 0 },
    { tag: '2026-11-30', spiele: ['reime', 'gibtesnicht', 'memory'], erledigt: 0 },
    { tag: '2026-11-30', spiele: ['reime', 'memory', 'sudoku'], erledigt: 7 }]) {
    const s = lade({ reise });
    assert.equal(s.reise, null, JSON.stringify(reise));
    assert.equal(s.sterne, 9);
  }
  assert.deepEqual(lade({ statistik: { reime: { runden: -2, ohneHilfe: 'x' }, memory: 5 } }).statistik, {});
  assert.deepEqual(Object.keys(lade({ statistik: { reime: { runden: 1, ohneHilfe: 6, zuletzt: null }, silben: { runden: 1, ohneHilfe: 5, zuletzt: null } } }).statistik), ['silben']);
});

// ---------- Prüfung 01.12.: Der Auftrag bleibt bis zum nächsten Tag abrufbar ----------
test('ein gespeicherter Auftrag übersteht Sichern und Laden; Unsinn wird verworfen', () => {
  const lade = (reise) => ladeStand({ getItem: () => JSON.stringify({ ...leererStand(), reise }), setItem() {} }).reise;
  const basis = { tag: '2026-12-01', spiele: ['reime', 'zaehlen', 'sudoku'], erledigt: 3 };
  assert.equal(lade({ ...basis, auftrag: 'Zähle mit Mama oder Papa die Stufen.' }).auftrag, 'Zähle mit Mama oder Papa die Stufen.');
  assert.equal('auftrag' in lade(basis), false);
  assert.equal('auftrag' in lade({ ...basis, auftrag: 7 }), false);
  assert.equal('auftrag' in lade({ ...basis, auftrag: 'x'.repeat(400) }), false);
});
