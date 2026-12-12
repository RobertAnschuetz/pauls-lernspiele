import test from 'node:test';
import assert from 'node:assert/strict';
import buchstaben, { VERWECHSLER } from '../app/js/spiele/buchstaben.js';
import zahlsymbole from '../app/js/spiele/zahlsymbole.js';
import messen from '../app/js/spiele/messen.js';
import { WOERTER, BUCHSTABEN } from '../app/js/kern/woerter.js';
import { zahlwort, zahl, WIE } from '../app/js/kern/sprechen.js';
import { merke } from '../app/js/kern/lernstand.js';
import { leererStand } from '../app/js/kern/fortschritt.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';
import { fuerAlle, EINSTELLUNGEN, STUFEN } from './hilfe.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const artenJeStufe = (spiel) => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(spiel, (a, stufe) => arten[stufe - 1].add(a.art));
  return arten.map(m => [...m].sort().join('+'));
};
const eindeutig = (a) => {
  assert.equal(new Set(a.auswahl.map(x => JSON.stringify(x))).size, a.auswahl.length, 'Auswahl ohne Doppelte');
  assert.ok(a.richtig >= 0 && a.richtig < a.auswahl.length);
  assert.ok(a.erklaerung.length >= 6 && a.erklaerung.length <= 170);
};
// Kein Ansagetext darf einen Platzhalter enthalten.
const ohnePlatzhalter = (a) => {
  for (const text of [a.ansage, a.erklaerung, ...(a.warum ?? [])]) {
    assert.equal(typeof text, 'string');
    assert.ok(text.length >= 6, text);
    assert.doesNotMatch(text, /undefined|NaN|null|\[object/);
  }
};
const istKlein = (x) => /^[a-z]$/.test(x);
const istGross = (x) => /^[A-Z]$/.test(x);

// ---------- Buchstaben ----------

test('buchstaben: Arten und Anzahl je Stufe', () => {
  assert.deepEqual(artenJeStufe(buchstaben), ['hoeren', 'hoeren', 'bild', 'klein', 'hoerenklein',
    'hoerenklein', 'gross', 'kleinbild', 'gemischt', 'gemischt+gross+hoerenklein+kleinbild']);
  // Auf Stufe 10 hängt die Anzahl von der Art ab.
  const ZEHN = { hoerenklein: 6, gross: 6, kleinbild: 5, gemischt: 6 };
  fuerAlle(buchstaben, (a, stufe) => {
    assert.equal(a.auswahl.length, stufe === 10 ? ZEHN[a.art] : [3, 4, 4, 4, 4, 5, 4, 4, 6][stufe - 1]);
    eindeutig(a);
    ohnePlatzhalter(a);
    assert.equal(a.warum.length, a.auswahl.length);
  });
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
    if (a.art !== 'bild' && a.art !== 'kleinbild') return;
    eindeutig(a);
    assert.ok(BUCHSTABEN.includes(a.buchstabe));
    const w = a.auswahl.map(e => WOERTER.find(x => x.wort === e.wort));
    assert.deepEqual(w.map((x, i) => (x.anlaut === a.buchstabe ? i : -1)).filter(i => i >= 0), [a.richtig]);
    w.forEach((x, i) => { if (i !== a.richtig) assert.ok(!x.wort.startsWith(a.buchstabe), x.wort); });
    for (const e of a.auswahl) assert.ok(a.ansage.includes(e.wort));
    assert.equal(new Set(a.auswahl.map(e => e.wort)).size, a.auswahl.length);
  });
});

test('buchstaben kleinbild: gezeigt wird der kleine Buchstabe, genannt wird er nicht', () => {
  let gesehen = 0;
  fuerAlle(buchstaben, (a, stufe) => {
    if (a.art !== 'kleinbild') return;
    gesehen++;
    assert.ok(stufe === 8 || stufe === 10);
    assert.equal(a.zeigt, a.buchstabe.toLowerCase());
    assert.match(a.zeigt, /^[a-z]$/);
    // Vor der Aufzählung der Bilder fällt der Buchstabe nicht.
    const frage = a.ansage.slice(0, a.ansage.indexOf('?'));
    assert.ok(!frage.includes(` ${a.buchstabe} `) && !frage.includes(WIE[a.buchstabe]), a.ansage);
    assert.ok(a.erklaerung.includes(a.auswahl[a.richtig].wort));
  });
  assert.ok(gesehen > 200);
});

test('buchstaben klein: der passende Kleinbuchstabe ist richtig, ein Verwechsler liegt dabei', () => {
  fuerAlle(buchstaben, (a, stufe) => {
    if (a.art !== 'klein' && a.art !== 'hoerenklein') return;
    const klein = a.buchstabe.toLowerCase();
    assert.equal(a.auswahl[a.richtig], klein);
    assert.equal(a.auswahl.filter(k => k === klein).length, 1);
    assert.ok(a.auswahl.some(k => VERWECHSLER[klein].includes(k)), `${klein}: ${a.auswahl.join()}`);
    // Stufe 6: zwei Verwechsler. Stufe 10: drei, soweit es für den Buchstaben so viele gibt.
    const fallen = a.auswahl.filter(k => VERWECHSLER[klein].includes(k)).length;
    if (stufe === 6) assert.ok(fallen >= 2, `${klein}: ${a.auswahl.join()}`);
    if (stufe === 10) assert.ok(fallen >= Math.min(3, VERWECHSLER[klein].length), `${klein}: ${a.auswahl.join()}`);
    for (const k of a.auswahl) assert.ok(istKlein(k), k);
  });
});

test('buchstaben gross: zum gezeigten kleinen Buchstaben gehört genau ein großer, zwei Verwechsler liegen dabei', () => {
  let gesehen = 0;
  fuerAlle(buchstaben, (a, stufe) => {
    if (a.art !== 'gross') return;
    gesehen++;
    assert.ok(stufe === 7 || stufe === 10);
    eindeutig(a);
    assert.ok(ABC.includes(a.buchstabe));
    assert.equal(a.zeigt, a.buchstabe.toLowerCase());
    for (const k of a.auswahl) assert.ok(istGross(k), k);
    assert.equal(a.auswahl[a.richtig], a.buchstabe);
    assert.equal(a.auswahl.filter(k => k === a.buchstabe).length, 1);
    const aehnlich = VERWECHSLER[a.zeigt].map(x => x.toUpperCase());
    assert.ok(a.auswahl.filter(k => aehnlich.includes(k)).length >= 2, `${a.buchstabe}: ${a.auswahl.join()}`);
    // Der Buchstabe wird nur gezeigt: Die Ansage verrät ihn nicht.
    assert.ok(!a.ansage.includes(` ${a.buchstabe} `) && !a.ansage.includes(WIE[a.buchstabe]), a.ansage);
    assert.ok(a.erklaerung.includes(` ${a.buchstabe} `));
  });
  assert.ok(gesehen > 200);
});

test('buchstaben gemischt: gesucht ist der kleine Buchstabe, der große liegt als Falle dabei', () => {
  let gesehen = 0;
  fuerAlle(buchstaben, (a, stufe) => {
    if (a.art !== 'gemischt') return;
    gesehen++;
    assert.ok(stufe >= 9);
    eindeutig(a);
    const klein = a.buchstabe.toLowerCase();
    assert.ok(ABC.includes(a.buchstabe));
    assert.equal(a.auswahl[a.richtig], klein);
    assert.equal(a.auswahl.filter(k => k === klein).length, 1);
    assert.equal(a.auswahl.filter(k => k === a.buchstabe).length, 1, 'der große Buchstabe liegt dabei');
    assert.equal(a.auswahl.filter(istKlein).length, 3);
    assert.equal(a.auswahl.filter(istGross).length, 3);
    assert.equal(a.auswahl.filter(k => VERWECHSLER[klein].includes(k)).length, 2, `${klein}: ${a.auswahl.join()}`);
    assert.ok(a.ansage.includes('kleine') && a.ansage.includes(` ${a.buchstabe}`) && a.ansage.includes(WIE[a.buchstabe]), a.ansage);
    // Die Rückmeldung nennt zu jeder Karte, ob sie groß oder klein ist.
    a.auswahl.forEach((k, i) => {
      assert.ok(a.warum[i].includes(istKlein(k) ? 'kleines' : 'großes'), a.warum[i]);
      assert.ok(a.warum[i].includes(` ${k.toUpperCase()} `), a.warum[i]);
    });
  });
  assert.ok(gesehen > 200);
});

test('Verwechsler: für jeden Kleinbuchstaben mindestens zwei, nie er selbst', () => {
  for (const b of ABC.map(x => x.toLowerCase())) {
    assert.ok(VERWECHSLER[b].length >= 2, b);
    assert.ok(!VERWECHSLER[b].includes(b));
    assert.equal(new Set(VERWECHSLER[b]).size, VERWECHSLER[b].length, `${b}: Verwechsler doppelt`);
    for (const x of VERWECHSLER[b]) assert.ok(istKlein(x), x);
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
  assert.deepEqual(artenJeStufe(zahlsymbole), ['hoeren', 'hoeren', 'menge', 'hoeren', 'nachbar',
    'hoeren', 'hoeren', 'nachbar', 'nachbar', 'hoeren+nachbar']);
  fuerAlle(zahlsymbole, (a) => {
    ohnePlatzhalter(a);
    assert.equal(a.warum.length, a.auswahl.length);
  });
});

// [kleinste Zahl, größte Zahl, Anzahl der Ziffern zur Wahl]
const RAUM = { 1: [1, 5, 3], 2: [0, 10, 4], 4: [11, 20, 4], 6: [21, 50, 4], 7: [21, 100, 5], 10: [21, 100, 6] };

test('zahlsymbole hoeren: Zahlenraum je Stufe, die Ansage nennt das Zahlwort', () => {
  fuerAlle(zahlsymbole, (a, stufe) => {
    if (a.art !== 'hoeren') return;
    eindeutig(a);
    const [min, max, anzahl] = RAUM[stufe];
    assert.ok(a.zahl >= min && a.zahl <= max, `Zahl ${a.zahl}`);
    assert.equal(a.auswahl.length, anzahl);
    assert.equal(a.auswahl[a.richtig], a.zahl);
    assert.equal(a.auswahl.filter(n => n === a.zahl).length, 1);
    for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0 && n <= Math.max(20, max), `Auswahl ${n}`);
    // Über 20 bleibt alles im Zahlenraum der Stufe.
    if (stufe >= 6) for (const n of a.auswahl) assert.ok(n >= min && n <= max, `Auswahl ${n}`);
    assert.deepEqual([...a.auswahl].sort((x, y) => x - y), a.auswahl, 'aufsteigend sortiert');
    assert.ok(a.ansage.includes(zahlwort(a.zahl)));
    assert.ok(a.erklaerung.includes(zahlwort(a.zahl)));
    // Der Lernstand merkt sich nur die Zahlen bis 20.
    if (stufe <= 5) assert.deepEqual(a.lernt, { art: 'zahlen', ding: String(a.zahl) });
    else assert.equal(a.lernt, undefined);
  });
});

test('zahlsymbole hoeren über 20: der Zahlendreher und ein Nachbar-Zehner liegen als Falle dabei', () => {
  let dreher = 0, gesehen = 0;
  fuerAlle(zahlsymbole, (a, stufe) => {
    if (a.art !== 'hoeren' || stufe < 6) return;
    gesehen++;
    const [min, max] = RAUM[stufe];
    const imRaum = (n) => n !== a.zahl && n >= min && n <= max;
    // 23 und 32: Man hört erst die Einer.
    const gedreht = (a.zahl % 10) * 10 + Math.floor(a.zahl / 10);
    if (imRaum(gedreht)) { dreher++; assert.ok(a.auswahl.includes(gedreht), `Zahlendreher ${gedreht} fehlt in ${a.auswahl}`); }
    // Dieselben Einer, ein Zehner mehr oder weniger (34 und 44).
    assert.ok([a.zahl + 10, a.zahl - 10].some(n => imRaum(n) && a.auswahl.includes(n)), `kein Nachbar-Zehner in ${a.auswahl}`);
  });
  assert.ok(gesehen > 400 && dreher > 100, `${dreher} von ${gesehen} mit Zahlendreher`);
});

test('zahlsymbole hoeren 11 bis 20: die Zahl mit denselben Einern liegt als Falle dabei', () => {
  fuerAlle(zahlsymbole, (a, stufe) => {
    if (a.art !== 'hoeren' || stufe !== 4) return;
    assert.ok(a.auswahl.includes(a.zahl - 10), `${a.zahl - 10} fehlt in ${a.auswahl}`);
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

const NACHBAR_BIS = { 5: 20, 8: 50, 9: 100, 10: 100 };

test('zahlsymbole nachbar: Vorgänger und Nachfolger bleiben im Zahlenraum der Stufe', () => {
  const richtungen = STUFEN.map(() => new Set());
  const groesste = STUFEN.map(() => 0);
  fuerAlle(zahlsymbole, (a, stufe) => {
    if (a.art !== 'nachbar' || a.zehner) return;
    eindeutig(a);
    richtungen[stufe - 1].add(a.richtung);
    groesste[stufe - 1] = Math.max(groesste[stufe - 1], a.zahl);
    const max = NACHBAR_BIS[stufe];
    assert.equal(a.ergebnis, a.zahl + (a.richtung === 'nach' ? 1 : -1));
    assert.ok(a.ergebnis >= 0 && a.ergebnis <= max && a.zahl >= 0 && a.zahl <= max, `${a.zahl} → ${a.ergebnis}`);
    // Die höheren Stufen üben die großen Zahlen: nichts unter 20.
    if (stufe >= 8) assert.ok(a.zahl >= 20, `Zahl ${a.zahl}`);
    assert.equal(a.auswahl.length, 3);
    assert.equal(a.auswahl[a.richtig], a.ergebnis);
    assert.equal(a.auswahl.filter(n => n === a.ergebnis).length, 1);
    assert.ok(!a.auswahl.includes(a.zahl), 'die genannte Zahl selbst steht nicht zur Wahl');
    for (const n of a.auswahl) {
      assert.ok(Number.isInteger(n) && n >= 0 && n <= max, `Auswahl ${n}`);
      assert.ok(Math.abs(n - a.zahl) <= 3, `Auswahl ${n} liegt zu weit von ${a.zahl}`);
    }
    assert.ok(a.ansage.includes(a.richtung === 'nach' ? 'nach der' : 'vor der'));
    assert.ok(a.ansage.includes(zahlwort(a.zahl)) && a.erklaerung.includes(zahlwort(a.ergebnis)));
    if (stufe <= 5) assert.deepEqual(a.lernt, { art: 'zahlen', ding: String(a.zahl) });
    else assert.equal(a.lernt, undefined);
  });
  for (const stufe of [5, 8, 9, 10]) assert.equal(richtungen[stufe - 1].size, 2, `Stufe ${stufe}`);
  assert.ok(groesste[7] > 40 && groesste[8] > 90, `größte Zahlen ${groesste}`);
});

test('zahlsymbole Nachbar-Zehner (Stufe 10): zehn weiter oder zehn zurück, die Zahl daneben liegt als Falle dabei', () => {
  const richtungen = new Set();
  let gesehen = 0;
  fuerAlle(zahlsymbole, (a, stufe) => {
    if (!a.zehner) return;
    gesehen++;
    assert.equal(stufe, 10);
    assert.equal(a.art, 'nachbar');
    eindeutig(a);
    richtungen.add(a.richtung);
    assert.ok(a.zahl % 10 === 0 && a.zahl >= 10 && a.zahl <= 100, `Zahl ${a.zahl}`);
    assert.equal(a.ergebnis, a.zahl + (a.richtung === 'nach' ? 10 : -10));
    assert.ok(a.ergebnis >= 10 && a.ergebnis <= 100, `Ergebnis ${a.ergebnis}`);
    assert.equal(a.auswahl.length, 3);
    assert.equal(a.auswahl[a.richtig], a.ergebnis);
    assert.equal(a.auswahl.filter(n => n === a.ergebnis).length, 1);
    assert.ok(!a.auswahl.includes(a.zahl), 'die genannte Zahl selbst steht nicht zur Wahl');
    for (const n of a.auswahl) assert.ok(Number.isInteger(n) && n >= 0 && n <= 100, `Auswahl ${n}`);
    // Falle: die Zahl direkt daneben (41 statt 50).
    assert.ok(a.auswahl.includes(a.zahl + (a.richtung === 'nach' ? 1 : -1)), `Nachbar fehlt in ${a.auswahl}`);
    assert.ok(a.ansage.includes('Zehner') && a.ansage.includes(a.richtung === 'nach' ? 'nach der' : 'vor der'));
    assert.ok(a.ansage.includes(zahlwort(a.zahl)) && a.erklaerung.includes(zahlwort(a.ergebnis)));
    assert.equal(a.lernt, undefined);
  });
  assert.equal(richtungen.size, 2);
  assert.ok(gesehen > 40);
});

// ---------- Messen und Uhr ----------

test('messen: Arten je Stufe', () => {
  assert.deepEqual(artenJeStufe(messen), ['laenge', 'laenge', 'voll+waage', 'uhr', 'uhrwahl',
    'laenge+voll+waage', 'uhrwahl', 'uhr', 'uhrwahl', 'uhr+uhrwahl']);
  fuerAlle(messen, ohnePlatzhalter);
});

test('messen laenge und voll: eindeutiger Sieger mit genug Abstand', () => {
  // Stufe 6: fünf Stifte und vier Gläser, die dichter beieinanderliegen.
  const ANZAHL = { laenge: { 1: 3, 2: 4, 6: 5 }, voll: { 3: 3, 6: 4 } };
  const ABSTAND = { laenge: { 1: 25, 2: 12, 6: 8 }, voll: { 3: 12, 6: 10 } };
  fuerAlle(messen, (a, stufe) => {
    if (a.art !== 'laenge' && a.art !== 'voll') return;
    const werte = a.art === 'laenge' ? a.laengen : a.fuellung;
    assert.equal(werte.length, ANZAHL[a.art][stufe]);
    for (const w of werte) assert.ok(w >= 15 && w <= 100, `Wert ${w}`);
    const sortiert = [...werte].sort((x, y) => x - y);
    for (let i = 1; i < sortiert.length; i++) assert.ok(sortiert[i] - sortiert[i - 1] >= ABSTAND[a.art][stufe], `Abstand in ${werte}`);
    const gross = ['laengsten', 'meisten'].includes(a.frage);
    assert.ok(['laengsten', 'kuerzesten', 'meisten', 'wenigsten'].includes(a.frage));
    assert.equal(werte[a.richtig], gross ? sortiert.at(-1) : sortiert[0]);
    assert.equal(werte.filter(w => w === werte[a.richtig]).length, 1, 'der Sieger ist eindeutig');
    if (stufe === 1) assert.equal(a.frage, 'laengsten');
    assert.ok(a.erklaerung.length > 10);
    if (a.art === 'laenge') {
      assert.equal(a.farben.length, werte.length);
      assert.equal(new Set(a.farben).size, werte.length, 'jeder Stift hat seine eigene Farbe');
    }
  });
});

test('messen waage: das schwerere Ding liegt auf der Seite, die unten ist', () => {
  fuerAlle(messen, (a, stufe) => {
    if (a.art !== 'waage') return;
    assert.notEqual(a.links.gewicht, a.rechts.gewicht);
    assert.equal(a.schwerer, a.links.gewicht > a.rechts.gewicht ? 'links' : 'rechts');
    assert.notEqual(a.links.emoji, a.rechts.emoji);
    // Stufe 6: fast gleich schwer, die Waage neigt sich nur wenig. Sonst liegen die Dinge weit auseinander.
    const unterschied = Math.abs(a.links.gewicht - a.rechts.gewicht);
    assert.equal(a.knapp, stufe === 6);
    if (a.knapp) assert.equal(unterschied, 1);
    else assert.ok(unterschied >= 2, `Unterschied ${unterschied}`);
  });
});

test('messen uhr: volle Stunden von 1 bis 12, die richtige steht zur Wahl', () => {
  const stunden = new Set();
  fuerAlle(messen, (a, stufe) => {
    if (a.art !== 'uhr' && a.art !== 'uhrwahl') return;
    if (stufe >= 8) return; // halbe Stunden: eigene Tests
    eindeutig(a);
    stunden.add(a.stunde);
    assert.ok(!a.halb && !a.ohneZahlen);
    assert.equal(a.art, stufe === 4 ? 'uhr' : 'uhrwahl');
    // Stufe 7: vier Uhren statt drei.
    assert.equal(a.auswahl.length, stufe === 7 ? 4 : 3);
    assert.equal(a.auswahl[a.richtig], a.stunde);
    assert.equal(a.auswahl.filter(h => h === a.stunde).length, 1);
    for (const h of a.auswahl) assert.ok(Number.isInteger(h) && h >= 1 && h <= 12);
    assert.ok(a.erklaerung.includes(`${a.stunde} Uhr`));
    if (a.art === 'uhrwahl') assert.ok(a.ansage.includes(`${a.stunde} Uhr`));
    assert.equal(a.warum.length, a.auswahl.length);
  });
  assert.equal(stunden.size, 12);
});

const stundeDavor = (h) => (h === 1 ? 12 : h - 1);
const stundeDanach = (h) => (h === 12 ? 1 : h + 1);

test('messen halb (Stufe 8 und 10): gesucht ist die Stunde, zu der der Zeiger unterwegs ist; die Stunde davor ist die Falle', () => {
  const stunden = new Set();
  let gesehen = 0;
  fuerAlle(messen, (a, stufe) => {
    if (a.art !== 'uhr' || stufe < 8) return;
    gesehen++;
    eindeutig(a);
    stunden.add(a.stunde);
    assert.equal(a.halb, true);
    assert.equal(a.ohneZahlen, stufe === 10);
    assert.ok(Number.isInteger(a.stunde) && a.stunde >= 1 && a.stunde <= 12);
    assert.equal(a.auswahl.length, 3);
    for (const h of a.auswahl) assert.ok(Number.isInteger(h) && h >= 1 && h <= 12, `Auswahl ${h}`);
    assert.deepEqual([...a.auswahl].sort((x, y) => x - y), a.auswahl, 'aufsteigend sortiert');
    assert.equal(a.auswahl[a.richtig], a.stunde);
    assert.equal(a.auswahl.filter(h => h === a.stunde).length, 1);
    // „Halb drei": Der kleine Zeiger steht zwischen Zwei und Drei. Die Zwei liegt als Falle dabei.
    assert.ok(a.auswahl.includes(stundeDavor(a.stunde)), `${stundeDavor(a.stunde)} fehlt in ${a.auswahl}`);
    assert.ok(a.ansage.includes('halb'));
    assert.ok(a.erklaerung.includes(`halb ${zahl(a.stunde)}`), a.erklaerung);
    assert.equal(a.warum.length, 3);
  });
  assert.equal(stunden.size, 12);
  assert.ok(gesehen > 250);
});

test('messen uhrwahl mit halben Stunden (Stufe 9 und 10): genau eine Uhr zeigt die gesuchte Zeit', () => {
  const zeiten = new Set();
  const halbe = STUFEN.map(() => new Set());
  fuerAlle(messen, (a, stufe) => {
    if (a.art !== 'uhrwahl' || stufe < 9) return;
    eindeutig(a);
    zeiten.add(`${a.stunde}${a.halb ? 'h' : ''}`);
    halbe[stufe - 1].add(a.halb);
    assert.equal(typeof a.halb, 'boolean');
    assert.equal(a.ohneZahlen, stufe === 10);
    assert.ok(Number.isInteger(a.stunde) && a.stunde >= 1 && a.stunde <= 12);
    assert.equal(a.auswahl.length, 4);
    for (const z of a.auswahl) {
      assert.deepEqual(Object.keys(z).sort(), ['halb', 'stunde']);
      assert.ok(Number.isInteger(z.stunde) && z.stunde >= 1 && z.stunde <= 12, `Stunde ${z.stunde}`);
      assert.equal(typeof z.halb, 'boolean');
    }
    const passt = a.auswahl.map((z, i) => (z.stunde === a.stunde && z.halb === a.halb ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(passt, [a.richtig]);
    // Fallen: dieselbe Stunde voll statt halb (oder umgekehrt) und die Stunde danach.
    assert.ok(a.auswahl.some(z => z.stunde === a.stunde && z.halb !== a.halb), 'dieselbe Stunde, andere Hälfte fehlt');
    assert.ok(a.auswahl.some(z => z.stunde === stundeDanach(a.stunde) && z.halb === a.halb), 'die Stunde danach fehlt');
    // Keine zwei Uhren stehen gleich: Jede zeigt eine andere Zeit.
    assert.equal(new Set(a.auswahl.map(z => z.stunde * 2 - (z.halb ? 1 : 0))).size, 4);
    const zeit = a.halb ? `halb ${zahl(a.stunde)}` : `${a.stunde} Uhr`;
    assert.ok(a.ansage.includes(zeit), a.ansage);
    assert.ok(a.erklaerung.includes(zeit), a.erklaerung);
    assert.equal(a.warum.length, 4);
    a.auswahl.forEach((z, i) => assert.ok(a.warum[i].includes(z.halb ? `halb ${zahl(z.stunde)}` : `${z.stunde} Uhr`), a.warum[i]));
  });
  // Stufe 9 fragt nur nach halben Stunden, Stufe 10 mischt volle und halbe.
  assert.deepEqual([...halbe[8]], [true]);
  assert.equal(halbe[9].size, 2);
  assert.ok(zeiten.size >= 20, `${zeiten.size} verschiedene Zeiten`);
});

test('messen: ohne Zahlen auf dem Zifferblatt nur auf Stufe 10', () => {
  fuerAlle(messen, (a, stufe) => assert.equal(Boolean(a.ohneZahlen), stufe === 10));
});

test('buchstaben klein (reines Formen-Zuordnen) zählt nicht für den Lernstand, Hören und Bild schon', () => {
  fuerAlle(buchstaben, (a) => {
    if (a.art === 'klein') assert.equal(a.lernt, undefined);
    else assert.deepEqual(a.lernt, { art: 'buchstaben', ding: a.buchstabe });
  });
});

// Das große I und das kleine l sehen fast gleich aus.
test('buchstaben gemischt: neben einem kleinen l liegt nie ein großes I', () => {
  let mitL = 0;
  fuerAlle(buchstaben, (a) => {
    // Ist das i selbst gesucht, liegt sein großes I als Falle dabei: Dann sind I und l beide falsch, das ist harmlos.
    if (a.art !== 'gemischt' || !a.auswahl.includes('l') || a.buchstabe === 'I') return;
    mitL++;
    assert.ok(!a.auswahl.includes('I'), a.auswahl.join(' '));
  }, 3000);
  assert.ok(mitL > 100);
});
