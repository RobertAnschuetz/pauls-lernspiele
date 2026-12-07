import test from 'node:test';
import assert from 'node:assert/strict';
import { zahlwort, WIE, sprechdauer, esSind } from '../app/js/kern/sprechen.js';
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
  assert.ok(sprechdauer('x'.repeat(500)) <= 15000);
  // Auch lange Vormach-Ansagen (bis 140 Zeichen) dürfen nicht abgeschnitten werden: mindestens 100 ms je Zeichen.
  assert.ok(sprechdauer('x'.repeat(140)) >= 14000);
});

test('jedes Wort ist in Sprechsilben zerlegt', () => {
  for (const w of WOERTER) {
    assert.ok(Array.isArray(w.teile), w.wort);
    assert.equal(w.teile.join(''), w.wort, w.wort);
    assert.equal(w.teile.length, w.silben, `${w.wort}: ${w.teile.join(', ')}`);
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
    } else if (a.art === 'gleichzwei') {
      // Stufe 9: Beide Treffer werden genannt.
      assert.equal(a.treffer.length, 2);
      for (const i of a.treffer) nennt(a, a.auswahl[i].wort);
      assert.equal(a.warum.length, a.auswahl.length);
      a.auswahl.forEach((w, i) => assert.ok(a.warum[i].startsWith(w.wort)));
    } else {
      assert.equal(a.art, 'welcher');
      // Mit Kleinbuchstaben (Stufe 8 und 10) nennt die Erklärung den Laut wie sonst auch: als großen Buchstaben.
      const richtig = a.auswahl[a.richtig];
      if (!a.klein) assert.equal(richtig, richtig.toUpperCase());
      else assert.equal(richtig, richtig.toLowerCase());
      nennt(a, ` ${richtig.toUpperCase()} `);
      assert.deepEqual(a.lernt, { art: 'buchstaben', ding: richtig.toUpperCase() });
    }
  });
});

test('anlaut welcher: Stufe 4 ohne ähnlich klingende Buchstaben, Stufe 5 und 8 mit einem, Stufe 7 und 10 mit zweien, wo es sie gibt', () => {
  const soll = { 4: 0, 5: 1, 7: 2, 8: 1, 10: 2 };
  fuerAlle(anlaut, (a, stufe) => {
    if (a.art !== 'welcher') return;
    const richtig = a.auswahl[a.richtig].toUpperCase();
    const aehnliche = a.auswahl.filter(b => klingenAehnlich(b.toUpperCase(), richtig));
    const moeglich = BUCHSTABEN.filter(b => klingenAehnlich(b, richtig)).length;
    if (stufe === 4) assert.equal(aehnliche.length, 0);
    else if (stufe === 5) { if (moeglich > 0) assert.equal(aehnliche.length, 1, a.auswahl.join()); }
    else assert.equal(aehnliche.length, Math.min(soll[stufe], moeglich), a.auswahl.join());
  });
});

test('reime: die Erklärung nennt das Reimpaar bzw. das Wort, das nicht passt', () => {
  fuerAlle(reime, (a) => {
    // „Finde beide" (Stufe 9 und 10): Beide Reimwörter werden genannt.
    if (a.art === 'beide') { assert.equal(a.treffer.length, 2); for (const i of a.treffer) nennt(a, a.auswahl[i].wort); }
    else nennt(a, a.auswahl[a.richtig].wort);
    if (a.ziel) nennt(a, a.ziel.wort);
    assert.equal(a.warum.length, a.auswahl.length);
    a.auswahl.forEach((w, i) => assert.ok(a.warum[i].startsWith(w.wort), a.warum[i]));
  });
});

test('silben: die Erklärung klatscht das Wort in Silben vor', () => {
  fuerAlle(silben, (a) => {
    if (a.art === 'zaehle') { nennt(a, a.ziel.teile.join(', ')); assert.equal(a.ziel.teile.length, a.silben); }
    if (a.art === 'laenger') { nennt(a, a.links.teile.join(', ')); nennt(a, a.rechts.teile.join(', ')); }
    if (a.art === 'alle') for (const i of a.treffer) nennt(a, a.auswahl[i].teile.join(', '));
    if (a.art === 'laengstes') nennt(a, a.auswahl[a.richtig].teile.join(', '));
    if (a.art === 'gleichviele') { nennt(a, a.ziel.teile.join(', ')); nennt(a, a.auswahl[a.richtig].teile.join(', ')); }
    // Wo es zu jeder Karte einen Satz gibt, klatscht er genau diese Karte vor.
    if (['alle', 'laengstes', 'gleichviele'].includes(a.art)) {
      assert.equal(a.warum.length, a.auswahl.length);
      a.auswahl.forEach((w, i) => assert.ok(a.warum[i].startsWith(`${w.teile.join(', ')} hat `), a.warum[i]));
    }
  });
});

test('silben: die Erklärung nennt die richtige Silbenzahl als Wort', () => {
  const zahlwoerter = { 1: 'eine Silbe', 2: 'zwei Silben', 3: 'drei Silben', 4: 'vier Silben' };
  fuerAlle(silben, (a) => {
    if (a.art === 'zaehle') nennt(a, zahlwoerter[a.silben]);
    if (a.art === 'alle') nennt(a, zahlwoerter[a.zahl]);
    if (a.art === 'laenger') { nennt(a, zahlwoerter[a.links.teile.length]); nennt(a, zahlwoerter[a.rechts.teile.length]); }
    if (a.art === 'laengstes') nennt(a, `${a.auswahl[a.richtig].teile.join(', ')} hat ${zahlwoerter[a.auswahl[a.richtig].teile.length]}`);
    if (a.art === 'gleichviele') {
      nennt(a, `${a.ziel.teile.join(', ')} hat ${zahlwoerter[a.ziel.teile.length]}`);
      nennt(a, `${a.auswahl[a.richtig].teile.join(', ')} hat auch ${zahlwoerter[a.ziel.teile.length]}`);
    }
  });
});

test('zaehlen: die Erklärung nennt das Ergebnis, bis 12 wird vorgezählt', () => {
  fuerAlle(zaehlen, (a) => {
    if (a.art === 'zaehle') {
      nennt(a, esSind(a.anzahl));
      assert.equal(a.erklaerung.startsWith('Eins'), a.anzahl <= 12);
      assert.equal(a.lernt, undefined, 'Verzählen sagt nichts darüber, ob das Kind die Ziffer kennt');
    } else if (a.art === 'mehr') {
      nennt(a, zahlwort(a.links.anzahl).toLowerCase()); nennt(a, zahlwort(a.rechts.anzahl).toLowerCase()); nennt(a, 'ist mehr als');
    } else {
      if (a.ergebnis > 1) nennt(a, zahlwort(a.ergebnis).toLowerCase());
      assert.equal(a.lernt, undefined);
    }
  });
});

test('wuerfel und zahlenreihe: die Erklärung nennt die gesuchte Zahl', () => {
  fuerAlle(wuerfel, (a) => { if (a.ergebnis > 1) nennt(a, zahlwort(a.ergebnis).toLowerCase()); assert.equal(a.lernt, undefined); });
  fuerAlle(zahlenreihe, (a, stufe) => {
    // Stufe 10 hat zwei Lücken: Beide fehlenden Zahlen werden genannt, die linke zuerst.
    assert.equal(a.weitere !== undefined, stufe === 10);
    if (a.weitere) {
      assert.equal(a.weitere.length, 1);
      assert.ok(a.weitere[0].luecke > a.luecke + 1, 'die zweite Lücke liegt rechts und nicht direkt daneben');
      nennt(a, `Es fehlen die ${zahlwort(a.folge[a.luecke])} |und die ${zahlwort(a.folge[a.weitere[0].luecke])}.`);
      for (const { luecke, auswahl } of [a, ...a.weitere]) {
        assert.equal(new Set(auswahl).size, 3);
        assert.deepEqual(auswahl.filter(n => a.folge.includes(n)), [a.folge[luecke]]);
      }
    } else nennt(a, `Es fehlt die ${zahlwort(a.folge[a.luecke])}`);
    // Die Erklärung liest die ganze Reihe vor.
    nennt(a, a.folge.map(zahlwort).join(stufe <= 5 ? ', ' : ', |'));
    assert.equal(a.lernt, undefined);
  });
});

test('wuerfel mit drei Würfeln (ab Stufe 7): die Erklärung rechnet in zwei Schritten', () => {
  fuerAlle(wuerfel, (a, stufe) => {
    assert.equal(a.wuerfel.length, [1, 2, 2, 1, 2, 2, 3, 3, 3, 3][stufe - 1]);
    assert.equal(a.art, ['einer', 'zwei', 'drei'][a.wuerfel.length - 1]);
    assert.equal(a.ergebnis, a.wuerfel.reduce((s, w) => s + w, 0));
    if (a.art !== 'drei') return;
    const [x, y, z] = a.wuerfel;
    const klein = (n) => zahlwort(n).toLowerCase();
    assert.equal(a.erklaerung, `${zahlwort(x)} und ${klein(y)} sind ${klein(x + y)}. ${zahlwort(x + y)} und ${klein(z)} sind ${klein(a.ergebnis)}.`);
  });
});

test('zahlenreihe: rückwärts gezählt wird schon ab Stufe 2', () => {
  fuerAlle(zahlenreihe, (a, stufe) => { if (stufe === 2) assert.equal(a.schritt, -1); });
});

// ---------- Prüfung 01.12.: richtiges Deutsch bei eins und null, keine buchstabierten Lautgruppen ----------
import zahlsymbole from '../app/js/spiele/zahlsymbole.js';
import buchstaben from '../app/js/spiele/buchstaben.js';

test('esSind: eins und null haben ihre eigene Form', () => {
  assert.equal(esSind(0), 'Es ist keins');
  assert.equal(esSind(1), 'Es ist eins');
  assert.equal(esSind(3), 'Es sind drei');
  assert.equal(esSind(17), 'Es sind siebzehn');
});

test('kein Satz behandelt eins oder null wie eine Mehrzahl', () => {
  const falsch = /sind Eins|sind eins|Eins gehen|eins gehen|bleiben Eins|bleiben eins|bleiben Null|bleiben null|Eins Punkte|eins Punkte|genau Eins|sind es Eins|waren Eins|waren eins/;
  for (const spiel of [zaehlen, wuerfel, zahlenreihe, zahlsymbole]) {
    fuerAlle(spiel, (a) => {
      for (const satz of [a.ansage, a.erklaerung, ...(a.warum ?? [])]) assert.doesNotMatch(satz, falsch, spiel.id);
    }, 600);
  }
});

test('Lautgruppen wie Sch, St, Pf, Au, Ei werden nicht als Buchstabenfolge angesagt', () => {
  const buchstabiert = / mit (Sch|St|Sp|Pf|Au|Ei|Eu) an/;
  for (const spiel of [anlaut, buchstaben]) {
    fuerAlle(spiel, (a) => {
      for (const satz of [a.erklaerung, ...(a.warum ?? [])]) assert.doesNotMatch(satz, buchstabiert, satz);
    }, 600);
  }
});

test('anlaut welcher: auch hier gibt es zu jeder Karte einen Satz', () => {
  fuerAlle(anlaut, (a) => { if (a.art === 'welcher') assert.equal(a.warum.length, a.auswahl.length); });
});

test('wuerfel und zahlenreihe nennen ihre Aufgabenart, damit jede einmal vorgemacht wird', () => {
  const arten = (spiel) => { const m = new Set(); fuerAlle(spiel, a => m.add(a.art)); return [...m].sort(); };
  assert.deepEqual(arten(wuerfel), ['drei', 'einer', 'zwei']);
  assert.deepEqual(arten(zahlenreihe), ['sprung', 'vor', 'zurueck']);
});

test('silben: Silben werden mit Pausen angesagt, nicht mit Bindestrichen (die liest die Stimme als ein Wort)', () => {
  fuerAlle(silben, (a) => {
    for (const satz of [a.erklaerung, ...(a.warum ?? [])]) assert.doesNotMatch(satz, /[a-zäöüß]-[a-zäöüß]/, satz);
  });
});
