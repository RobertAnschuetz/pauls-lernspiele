import test from 'node:test';
import assert from 'node:assert/strict';
import { zahlwort, WIE, sprechdauer } from '../app/js/kern/sprechen.js';
import { WOERTER } from '../app/js/kern/woerter.js';

test('jede Zahl von 0 bis 20 hat ihr eigenes Wort', () => {
  const woerter = Array.from({ length: 21 }, (_, n) => zahlwort(n));
  assert.equal(new Set(woerter).size, 21);
  assert.equal(woerter[0], 'Null');
  assert.equal(woerter[7], 'Sieben');
  assert.equal(woerter[12], 'Zwölf');
  assert.equal(woerter[17], 'Siebzehn');
  assert.equal(woerter[20], 'Zwanzig');
  assert.equal(zahlwort(25), '25', 'über 20 bleibt es bei der Ziffer');
});

test('zu jedem Buchstaben gibt es ein Merkwort, das mit ihm beginnt', () => {
  assert.deepEqual(Object.keys(WIE).sort(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  for (const [b, wort] of Object.entries(WIE)) assert.ok(wort.startsWith(b), `${b}: ${wort}`);
});

test('sprechdauer wächst mit der Länge und bleibt in Grenzen', () => {
  assert.ok(sprechdauer('') >= 900);
  assert.ok(sprechdauer('Maus und Mond fangen beide mit M an.') > sprechdauer('Maus'));
  assert.ok(sprechdauer('x'.repeat(500)) <= 7000);
});

test('jedes Wort ist in Sprechsilben zerlegt', () => {
  for (const w of WOERTER) {
    assert.ok(Array.isArray(w.teile), w.wort);
    assert.equal(w.teile.join(''), w.wort, w.wort);
    assert.equal(w.teile.length, w.silben, `${w.wort}: ${w.teile.join('-')}`);
    for (const t of w.teile) assert.match(t, /[aeiouäöüyAEIOUÄÖÜ]/, `${w.wort}: Silbe ${t} ohne Vokal`);
  }
});

// ---------- Jede Aufgabe der Kernspiele erklärt ihre Lösung ----------
import anlaut from '../app/js/spiele/anlaut.js';
import reime from '../app/js/spiele/reime.js';
import silben from '../app/js/spiele/silben.js';
import zaehlen from '../app/js/spiele/zaehlen.js';
import wuerfel from '../app/js/spiele/wuerfel.js';
import zahlenreihe from '../app/js/spiele/zahlenreihe.js';
import { BUCHSTABEN, klingenAehnlich } from '../app/js/kern/woerter.js';
import { fuerAlle } from './hilfe.js';

const nennt = (a, wort) => assert.ok(a.erklaerung.includes(wort), `"${a.erklaerung}" nennt ${wort} nicht`);

test('jede Aufgabe der sechs Kernspiele hat eine kurze Erklärung', () => {
  for (const spiel of [anlaut, reime, silben, zaehlen, wuerfel, zahlenreihe]) {
    fuerAlle(spiel, (a) => {
      assert.equal(typeof a.erklaerung, 'string', spiel.id);
      assert.ok(a.erklaerung.length >= 6 && a.erklaerung.length <= 170, `${spiel.id}: ${a.erklaerung.length} Zeichen`);
    });
  }
});

test('anlaut: die Erklärung nennt die Wörter und den Laut; die Fehler-Sätze passen zur Karte', () => {
  fuerAlle(anlaut, (a) => {
    nennt(a, a.ziel.wort);
    if (a.art === 'gleich') {
      nennt(a, a.auswahl[a.richtig].wort);
      assert.equal(a.warum.length, a.auswahl.length);
      a.auswahl.forEach((w, i) => assert.ok(a.warum[i].startsWith(w.wort)));
    } else {
      nennt(a, ` ${a.auswahl[a.richtig]} `);
      assert.deepEqual(a.lernt, { art: 'buchstaben', ding: a.auswahl[a.richtig] });
    }
  });
});

test('anlaut welcher: Stufe 4 ohne ähnlich klingende Buchstaben, Stufe 5 mit einem, wo es einen gibt', () => {
  fuerAlle(anlaut, (a, stufe) => {
    if (a.art !== 'welcher') return;
    const richtig = a.auswahl[a.richtig];
    const aehnliche = a.auswahl.filter(b => klingenAehnlich(b, richtig));
    if (stufe === 4) assert.equal(aehnliche.length, 0);
    else if (BUCHSTABEN.some(b => klingenAehnlich(b, richtig))) assert.equal(aehnliche.length, 1, a.auswahl.join());
  });
});

test('reime: die Erklärung nennt das Reimpaar bzw. das Wort, das nicht passt', () => {
  fuerAlle(reime, (a) => {
    nennt(a, a.auswahl[a.richtig].wort);
    if (a.ziel) nennt(a, a.ziel.wort);
    assert.equal(a.warum.length, a.auswahl.length);
  });
});

test('silben: die Erklärung klatscht das Wort in Silben vor', () => {
  fuerAlle(silben, (a) => {
    if (a.art === 'zaehle') { nennt(a, a.ziel.teile.join('-')); assert.equal(a.ziel.teile.length, a.silben); }
    if (a.art === 'laenger') { nennt(a, a.links.teile.join('-')); nennt(a, a.rechts.teile.join('-')); }
    if (a.art === 'alle') for (const i of a.treffer) nennt(a, a.auswahl[i].teile.join('-'));
  });
});

test('zaehlen: die Erklärung nennt das Ergebnis, bis 12 wird vorgezählt', () => {
  fuerAlle(zaehlen, (a) => {
    if (a.art === 'zaehle') {
      nennt(a, `Es sind ${zahlwort(a.anzahl)}`);
      assert.equal(a.erklaerung.startsWith('Eins'), a.anzahl <= 12);
      assert.deepEqual(a.lernt, { art: 'zahlen', ding: String(a.anzahl) });
    } else if (a.art === 'mehr') {
      nennt(a, zahlwort(a.links.anzahl)); nennt(a, zahlwort(a.rechts.anzahl)); nennt(a, 'ist mehr als');
    } else {
      nennt(a, zahlwort(a.ergebnis));
      assert.deepEqual(a.lernt, { art: 'zahlen', ding: String(a.ergebnis) });
    }
  });
});

test('wuerfel und zahlenreihe: die Erklärung nennt die gesuchte Zahl', () => {
  fuerAlle(wuerfel, (a) => { nennt(a, zahlwort(a.ergebnis)); assert.equal(a.lernt.ding, String(a.ergebnis)); });
  fuerAlle(zahlenreihe, (a) => {
    nennt(a, `Es fehlt die ${zahlwort(a.folge[a.luecke])}`);
    assert.equal(a.lernt.ding, String(a.folge[a.luecke]));
  });
});

test('zahlenreihe: rückwärts gezählt wird schon ab Stufe 2', () => {
  fuerAlle(zahlenreihe, (a, stufe) => { if (stufe === 2) assert.equal(a.schritt, -1); });
});
