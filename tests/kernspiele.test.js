import test from 'node:test';
import assert from 'node:assert/strict';
import buchstaben, { VERWECHSLER } from '../app/js/spiele/buchstaben.js';
import zahlsymbole from '../app/js/spiele/zahlsymbole.js';
import messen from '../app/js/spiele/messen.js';
import { WOERTER, BUCHSTABEN } from '../app/js/kern/woerter.js';
import { zahlwort, WIE } from '../app/js/kern/sprechen.js';
import { merke } from '../app/js/kern/lernstand.js';
import { leererStand } from '../app/js/kern/fortschritt.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';
import { fuerAlle, EINSTELLUNGEN } from './hilfe.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const artenJeStufe = (spiel) => {
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(spiel, (a, stufe) => arten[stufe - 1].add(a.art));
  return arten.map(m => [...m].sort().join('+'));
};
const eindeutig = (a) => {
  assert.equal(new Set(a.auswahl.map(x => JSON.stringify(x))).size, a.auswahl.length, 'Auswahl ohne Doppelte');
  assert.ok(a.richtig >= 0 && a.richtig < a.auswahl.length);
  assert.ok(a.erklaerung.length >= 6 && a.erklaerung.length <= 170);
};

// ---------- Buchstaben ----------

test('buchstaben: Arten und Anzahl je Stufe', () => {
  assert.deepEqual(artenJeStufe(buchstaben), ['hoeren', 'hoeren', 'bild', 'klein', 'hoerenklein']);
  fuerAlle(buchstaben, (a, stufe) => assert.equal(a.auswahl.length, [3, 4, 4, 4, 4][stufe - 1]));
});

test('buchstaben hoeren: genau die gesuchte Karte ist richtig, die Ansage nennt Buchstabe und Merkwort', () => {
  fuerAlle(buchstaben, (a) => {
    if (a.art !== 'hoeren' && a.art !== 'hoerenklein') return;
    eindeutig(a);
    assert.ok(ABC.includes(a.buchstabe));
    const erwartet = a.art === 'hoeren' ? a.buchstabe : a.buchstabe.toLowerCase();
    assert.equal(a.auswahl[a.richtig], erwartet);
    for (const k of a.auswahl) assert.match(k, a.art === 'hoeren' ? /^[A-Z]$/ : /^[a-z]$/);
    assert.ok(a.ansage.includes(` ${a.buchstabe}`) && a.ansage.includes(WIE[a.buchstabe]), a.ansage);
    assert.deepEqual(a.lernt, { art: 'buchstaben', ding: a.buchstabe });
    assert.equal(a.warum.length, a.auswahl.length);
  });
});

test('buchstaben bild: genau ein Bild beginnt mit dem Buchstaben', () => {
  fuerAlle(buchstaben, (a) => {
    if (a.art !== 'bild') return;
    eindeutig(a);
    assert.ok(BUCHSTABEN.includes(a.buchstabe));
    const w = a.auswahl.map(e => WOERTER.find(x => x.wort === e.wort));
    assert.deepEqual(w.map((x, i) => (x.anlaut === a.buchstabe ? i : -1)).filter(i => i >= 0), [a.richtig]);
    w.forEach((x, i) => { if (i !== a.richtig) assert.ok(!x.wort.startsWith(a.buchstabe), x.wort); });
    for (const e of a.auswahl) assert.ok(a.ansage.includes(e.wort));
  });
});

test('buchstaben klein: der passende Kleinbuchstabe ist richtig, ein Verwechsler liegt dabei', () => {
  fuerAlle(buchstaben, (a) => {
    if (a.art !== 'klein' && a.art !== 'hoerenklein') return;
    const klein = a.buchstabe.toLowerCase();
    assert.equal(a.auswahl[a.richtig], klein);
    assert.ok(a.auswahl.some(k => VERWECHSLER[klein].includes(k)), `${klein}: ${a.auswahl.join()}`);
  });
});

test('Verwechsler: für jeden Kleinbuchstaben mindestens zwei, nie er selbst', () => {
  for (const b of ABC.map(x => x.toLowerCase())) {
    assert.ok(VERWECHSLER[b].length >= 2, b);
    assert.ok(!VERWECHSLER[b].includes(b));
  }
});

test('buchstaben: was noch nicht sitzt, kommt deutlich öfter dran', () => {
  let lernstand = leererStand().lernstand;
  for (const b of ABC.filter(x => x !== 'Q')) for (let i = 0; i < 3; i++) lernstand = merke(lernstand, 'buchstaben', b, true);
  const zahl = {};
  for (let start = 1; start <= 1500; start++) {
    const a = buchstaben.neueAufgabe(1, erzeugeZufall(start), EINSTELLUNGEN, lernstand);
    zahl[a.buchstabe] = (zahl[a.buchstabe] ?? 0) + 1;
  }
  const meiste = Math.max(...ABC.filter(x => x !== 'Q').map(b => zahl[b] ?? 0));
  assert.ok(zahl.Q >= 3 * meiste, `Q ${zahl.Q}, sonst höchstens ${meiste}`);
});

// ---------- Zahlsymbole ----------

test('zahlsymbole: Arten je Stufe', () => {
  assert.deepEqual(artenJeStufe(zahlsymbole), ['hoeren', 'hoeren', 'menge', 'hoeren', 'nachbar']);
});

test('zahlsymbole hoeren: Zahlenraum je Stufe, die Ansage nennt das Zahlwort', () => {
  const RAUM = { 1: [1, 5, 3], 2: [0, 10, 4], 4: [11, 20, 4] };
  fuerAlle(zahlsymbole, (a, stufe) => {
    if (a.art !== 'hoeren') return;
    eindeutig(a);
    const [min, max, anzahl] = RAUM[stufe];
    assert.ok(a.zahl >= min && a.zahl <= max, `Zahl ${a.zahl}`);
    assert.equal(a.auswahl.length, anzahl);
    assert.equal(a.auswahl[a.richtig], a.zahl);
    for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0 && n <= 20);
    assert.ok(a.ansage.includes(zahlwort(a.zahl)));
    assert.ok(a.erklaerung.includes(zahlwort(a.zahl)));
    assert.deepEqual(a.lernt, { art: 'zahlen', ding: String(a.zahl) });
  });
});

test('zahlsymbole menge: genau eine Gruppe hat so viele wie die Ziffer zeigt', () => {
  fuerAlle(zahlsymbole, (a) => {
    if (a.art !== 'menge') return;
    eindeutig(a);
    assert.ok(a.zahl >= 2 && a.zahl <= 10, 'eins wäre sprachlich schief (genau eins)');
    assert.equal(a.auswahl.length, 3);
    assert.equal(a.auswahl[a.richtig], a.zahl);
    for (const n of a.auswahl) assert.ok(n >= 1 && n <= 12);
  });
});

test('zahlsymbole nachbar: Vorgänger und Nachfolger bleiben zwischen 0 und 20', () => {
  const richtungen = new Set();
  fuerAlle(zahlsymbole, (a) => {
    if (a.art !== 'nachbar') return;
    eindeutig(a);
    richtungen.add(a.richtung);
    assert.equal(a.ergebnis, a.zahl + (a.richtung === 'nach' ? 1 : -1));
    assert.ok(a.ergebnis >= 0 && a.ergebnis <= 20 && a.zahl >= 0 && a.zahl <= 20);
    assert.equal(a.auswahl[a.richtig], a.ergebnis);
    assert.ok(!a.auswahl.includes(a.zahl), 'die genannte Zahl selbst steht nicht zur Wahl');
    assert.ok(a.ansage.includes(a.richtung === 'nach' ? 'nach der' : 'vor der'));
  });
  assert.equal(richtungen.size, 2);
});

// ---------- Messen und Uhr ----------

test('messen: Arten je Stufe', () => {
  assert.deepEqual(artenJeStufe(messen), ['laenge', 'laenge', 'voll+waage', 'uhr', 'uhrwahl']);
});

test('messen laenge und voll: eindeutiger Sieger mit genug Abstand', () => {
  fuerAlle(messen, (a, stufe) => {
    if (a.art !== 'laenge' && a.art !== 'voll') return;
    const werte = a.art === 'laenge' ? a.laengen : a.fuellung;
    assert.equal(werte.length, a.art === 'voll' ? 3 : [3, 4][stufe - 1]);
    for (const w of werte) assert.ok(w >= 15 && w <= 100, `Wert ${w}`);
    const sortiert = [...werte].sort((x, y) => x - y);
    const abstand = stufe === 1 ? 25 : 12;
    for (let i = 1; i < sortiert.length; i++) assert.ok(sortiert[i] - sortiert[i - 1] >= abstand, `Abstand in ${werte}`);
    const gross = ['laengsten', 'meisten'].includes(a.frage);
    assert.equal(werte[a.richtig], gross ? sortiert.at(-1) : sortiert[0]);
    if (stufe === 1) assert.equal(a.frage, 'laengsten');
    assert.ok(a.erklaerung.length > 10);
  });
});

test('messen waage: das schwerere Ding liegt auf der Seite, die unten ist', () => {
  fuerAlle(messen, (a) => {
    if (a.art !== 'waage') return;
    assert.notEqual(a.links.gewicht, a.rechts.gewicht);
    assert.equal(a.schwerer, a.links.gewicht > a.rechts.gewicht ? 'links' : 'rechts');
    assert.notEqual(a.links.emoji, a.rechts.emoji);
  });
});

test('messen uhr: volle Stunden von 1 bis 12, die richtige steht zur Wahl', () => {
  const stunden = new Set();
  fuerAlle(messen, (a) => {
    if (a.art !== 'uhr' && a.art !== 'uhrwahl') return;
    eindeutig(a);
    stunden.add(a.stunde);
    assert.equal(a.auswahl.length, 3);
    assert.equal(a.auswahl[a.richtig], a.stunde);
    for (const h of a.auswahl) assert.ok(Number.isInteger(h) && h >= 1 && h <= 12);
    assert.ok(a.erklaerung.includes(`${a.stunde} Uhr`));
    if (a.art === 'uhrwahl') assert.ok(a.ansage.includes(`${a.stunde} Uhr`));
  });
  assert.equal(stunden.size, 12);
});

test('buchstaben klein (reines Formen-Zuordnen) zählt nicht für den Lernstand, Hören und Bild schon', () => {
  fuerAlle(buchstaben, (a) => {
    if (a.art === 'klein') assert.equal(a.lernt, undefined);
    else assert.deepEqual(a.lernt, { art: 'buchstaben', ding: a.buchstabe });
  });
});
