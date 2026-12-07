import test from 'node:test';
import assert from 'node:assert/strict';
import anlaut from '../app/js/spiele/anlaut.js';
import reime from '../app/js/spiele/reime.js';
import silben from '../app/js/spiele/silben.js';
import { WOERTER, BUCHSTABEN, klingenAehnlich } from '../app/js/kern/woerter.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const wort = (eintrag) => {
  const w = WOERTER.find(x => x.wort === eintrag.wort);
  assert.ok(w, `unbekanntes Wort ${eintrag.wort}`);
  assert.equal(w.emoji, eintrag.emoji);
  return w;
};
const verschieden = (liste) => assert.equal(new Set(liste.map(e => e.wort ?? e)).size, liste.length);

// ---------- Anlaut ----------

test('anlaut: Arten je Stufe', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(anlaut, (a, stufe) => arten[stufe - 1].add(a.art));
  assert.deepEqual(arten.map(m => [...m].join('+')),
    ['gleich', 'gleich', 'gleich', 'welcher', 'welcher', 'gleich', 'welcher', 'welcher', 'gleichzwei', 'welcher']);
});

test('anlaut gleich: genau ein Bild beginnt wie das Zielwort', () => {
  fuerAlle(anlaut, (a, stufe) => {
    if (a.art !== 'gleich') return;
    const ziel = wort(a.ziel), auswahl = a.auswahl.map(wort);
    assert.equal(auswahl.length, [2, 3, 4, 0, 0, 5][stufe - 1]);
    verschieden([a.ziel, ...a.auswahl]);
    assert.deepEqual(auswahl.map((w, i) => (w.anlaut === ziel.anlaut ? i : -1)).filter(i => i >= 0), [a.richtig]);
    // Bis Stufe 3 klingen die falschen am Anfang nicht zum Verwechseln ähnlich.
    if (stufe <= 3) auswahl.forEach((w, i) => { if (i !== a.richtig) assert.ok(!klingenAehnlich(w.anlaut, ziel.anlaut), `${w.wort} ~ ${ziel.wort}`); });
  });
});

test('anlaut gleich Stufe 6: fünf Karten, genau ein falsches Bild fängt ganz ähnlich an (wo es so eines gibt)', () => {
  let mitFalle = 0;
  fuerAlle(anlaut, (a, stufe) => {
    if (stufe !== 6) return;
    assert.equal(a.art, 'gleich');
    const ziel = wort(a.ziel), auswahl = a.auswahl.map(wort);
    assert.equal(auswahl.length, 5);
    const falsche = auswahl.filter((w, i) => i !== a.richtig);
    for (const w of falsche) assert.notEqual(w.anlaut, ziel.anlaut, w.wort);
    const gibtEs = WOERTER.some(w => klingenAehnlich(w.anlaut, ziel.anlaut) && w.wort[0] !== ziel.wort[0]);
    const aehnliche = falsche.filter(w => klingenAehnlich(w.anlaut, ziel.anlaut));
    assert.equal(aehnliche.length, gibtEs ? 1 : 0, aehnliche.map(w => w.wort).join());
    mitFalle += aehnliche.length;
    // Kein falsches Bild beginnt geschrieben wie das Zielwort (kein „Eis“ bei „Elefant“).
    for (const w of falsche) assert.notEqual(w.wort[0], ziel.wort[0], w.wort);
    assert.equal(a.warum.length, 5);
  });
  assert.ok(mitFalle >= 100, `nur ${mitFalle} Aufgaben mit ähnlich klingendem Bild`);
});

test('anlaut gleichzwei (Stufe 9): sechs Karten, genau die zwei Treffer fangen wie das Zielwort an', () => {
  fuerAlle(anlaut, (a, stufe) => {
    assert.equal(a.art === 'gleichzwei', stufe === 9);
    if (a.art !== 'gleichzwei') return;
    const ziel = wort(a.ziel), auswahl = a.auswahl.map(wort);
    assert.equal(auswahl.length, 6);
    verschieden([a.ziel, ...a.auswahl]);
    const treffer = auswahl.map((w, i) => (w.anlaut === ziel.anlaut ? i : -1)).filter(i => i >= 0);
    assert.equal(treffer.length, 2);
    assert.deepEqual(a.treffer, treffer);
    assert.equal(a.richtig, undefined);
    // Höchstens ein falsches Bild klingt am Anfang ganz ähnlich; genau eines, wo es so eines gibt.
    const gibtEs = WOERTER.some(w => klingenAehnlich(w.anlaut, ziel.anlaut) && w.wort[0] !== ziel.wort[0]);
    const aehnliche = auswahl.filter(w => klingenAehnlich(w.anlaut, ziel.anlaut));
    assert.equal(aehnliche.length, gibtEs ? 1 : 0);
    auswahl.forEach((w, i) => {
      if (!treffer.includes(i) && !aehnliche.includes(w)) assert.ok(!w.wort.startsWith(ziel.anlaut[0]), w.wort);
    });
    assert.equal(a.warum.length, 6);
    assert.match(a.ansage, /Zwei Bilder/);
  });
});

test('anlaut buchstabe: genau ein Bild beginnt mit dem gezeigten Buchstaben', () => {
  fuerAlle(anlaut, (a) => {
    if (a.art !== 'buchstabe') return;
    assert.ok(BUCHSTABEN.includes(a.buchstabe));
    const auswahl = a.auswahl.map(wort);
    assert.equal(auswahl.length, 4);
    verschieden(a.auswahl);
    assert.deepEqual(auswahl.map((w, i) => (w.anlaut === a.buchstabe ? i : -1)).filter(i => i >= 0), [a.richtig]);
    // Kein falsches Bild beginnt geschrieben mit demselben Buchstaben (Stern bei S, Pferd bei P).
    auswahl.forEach((w, i) => { if (i !== a.richtig) assert.ok(!w.wort.startsWith(a.buchstabe), w.wort); });
  });
});

test('anlaut welcher: vier Buchstaben (Stufe 7 fünf, Stufe 10 sechs), der richtige ist der Anlaut des Wortes', () => {
  fuerAlle(anlaut, (a, stufe) => {
    if (a.art !== 'welcher') return;
    const ziel = wort(a.ziel);
    assert.equal(a.auswahl.length, { 4: 4, 5: 4, 7: 5, 8: 4, 10: 6 }[stufe]);
    verschieden(a.auswahl);
    assert.equal(a.klein, stufe === 8 || stufe === 10);
    if (!a.klein) {
      for (const b of a.auswahl) assert.ok(BUCHSTABEN.includes(b));
      assert.equal(a.auswahl[a.richtig], ziel.anlaut);
    }
  });
});

test('anlaut welcher klein (Stufe 8 und 10): zur Wahl stehen Kleinbuchstaben, richtig ist der kleine Anlaut', () => {
  fuerAlle(anlaut, (a) => {
    if (a.art !== 'welcher' || !a.klein) return;
    const ziel = wort(a.ziel);
    for (const b of a.auswahl) {
      assert.match(b, /^[a-zäöü]$/);
      assert.ok(BUCHSTABEN.includes(b.toUpperCase()), b);
    }
    verschieden(a.auswahl.map(b => b.toUpperCase()));
    assert.equal(a.auswahl[a.richtig], ziel.anlaut.toLowerCase());
    assert.deepEqual(a.auswahl.map((b, i) => (b.toUpperCase() === ziel.anlaut ? i : -1)).filter(i => i >= 0), [a.richtig]);
    assert.match(a.ansage, /kleinen Buchstaben/);
  });
});

test('anlaut welcher: ähnlich klingende Buchstaben je Stufe (0, 1, 2, 1, 2), soweit es sie gibt', () => {
  const soll = { 4: 0, 5: 1, 7: 2, 8: 1, 10: 2 };
  const gesehen = {};
  fuerAlle(anlaut, (a, stufe) => {
    if (a.art !== 'welcher') return;
    const ziel = wort(a.ziel);
    const moeglich = BUCHSTABEN.filter(b => klingenAehnlich(b, ziel.anlaut)).length;
    const aehnliche = a.auswahl.filter(b => klingenAehnlich(b.toUpperCase(), ziel.anlaut));
    assert.equal(aehnliche.length, Math.min(soll[stufe], moeglich), a.auswahl.join());
    gesehen[stufe] = Math.max(gesehen[stufe] ?? 0, aehnliche.length);
  });
  assert.deepEqual(gesehen, soll);
});

test('anlaut: die Ansage nennt das Zielwort und jedes Bild der Auswahl', () => {
  fuerAlle(anlaut, (a) => {
    if (a.ziel) assert.ok(a.ansage.includes(a.ziel.wort));
    if (a.art !== 'welcher') for (const e of a.auswahl) assert.ok(a.ansage.includes(e.wort), e.wort);
  });
});

// ---------- Reime ----------

test('reime: Arten und Anzahl je Stufe', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(reime, (a, stufe) => {
    arten[stufe - 1].add(a.art);
    if (stufe <= 8) assert.equal(a.art, stufe === 5 ? 'fremd' : 'reim');
    if (stufe === 9) assert.equal(a.art, 'beide');
    if (stufe === 10) assert.ok(['fremd', 'beide'].includes(a.art), a.art);
    assert.equal(a.auswahl.length, a.art === 'beide' ? 6 : [2, 3, 3, 4, 4, 5, 6, 5, 0, 4][stufe - 1]);
    verschieden(a.ziel ? [a.ziel, ...a.auswahl] : a.auswahl);
  });
  assert.deepEqual([...arten[9]].sort(), ['beide', 'fremd'], 'auf Stufe 10 kommt beides vor');
});

test('reim: genau ein Bild reimt sich auf das Zielwort', () => {
  fuerAlle(reime, (a) => {
    if (a.art !== 'reim') return;
    const ziel = wort(a.ziel);
    assert.ok(ziel.reim);
    assert.deepEqual(a.auswahl.map(wort).map((w, i) => (w.reim === ziel.reim ? i : -1)).filter(i => i >= 0), [a.richtig]);
  });
});

test('reim Stufe 6 bis 8: Fallen mit gleichem Anfang; ab Stufe 8 reimen sich zwei falsche aufeinander, nicht auf das Zielwort', () => {
  fuerAlle(reime, (a, stufe) => {
    if (stufe < 6 || stufe > 8) return;
    const ziel = wort(a.ziel), w = a.auswahl.map(wort);
    const falsche = w.filter((x, i) => i !== a.richtig);
    assert.equal(w[a.richtig].reim, ziel.reim);
    for (const x of falsche) assert.notEqual(x.reim, ziel.reim, x.wort);
    // Zwei falsche Bilder fangen an wie das Zielwort (wenn die Wortliste so viele hergibt).
    const moeglich = WOERTER.filter(x => x.reim !== ziel.reim && x.anlaut === ziel.anlaut && !fastReime(ziel.reim).includes(x.wort)).length;
    const gleicherAnfang = falsche.filter(x => x.anlaut === ziel.anlaut).length;
    assert.ok(gleicherAnfang >= Math.min(2, moeglich), `${gleicherAnfang} von ${moeglich}`);
    if (stufe === 8) {
      const gruppen = falsche.map(x => x.reim).filter(Boolean);
      assert.ok(new Set(gruppen).size < gruppen.length, 'kein falsches Reimpaar');
    }
  });
});

test('beide (Stufe 9 und 10): die Treffer sind genau die Karten aus der Reimgruppe des Zielworts', () => {
  fuerAlle(reime, (a) => {
    if (a.art !== 'beide') return;
    const ziel = wort(a.ziel), w = a.auswahl.map(wort);
    assert.ok(ziel.reim);
    assert.equal(w.length, 6);
    const treffer = w.map((x, i) => (x.reim === ziel.reim ? i : -1)).filter(i => i >= 0);
    assert.equal(treffer.length, 2);
    assert.deepEqual(a.treffer, treffer);
    assert.equal(a.richtig, undefined);
    // Unter den falschen reimen sich zwei aufeinander.
    const gruppen = w.filter((x, i) => !treffer.includes(i)).map(x => x.reim).filter(Boolean);
    assert.ok(new Set(gruppen).size < gruppen.length, 'kein falsches Reimpaar');
    assert.equal(a.warum.length, 6);
    assert.match(a.ansage, /Zwei Bilder/);
  });
});

test('fremd: drei reimen sich, das vierte nicht', () => {
  fuerAlle(reime, (a) => {
    if (a.art !== 'fremd') return;
    assert.equal(a.ziel, null);
    const w = a.auswahl.map(wort);
    assert.equal(w.length, 4);
    const gruppe = w[(a.richtig + 1) % 4].reim;
    assert.ok(gruppe);
    w.forEach((x, i) => assert.equal(x.reim === gruppe, i !== a.richtig, x.wort));
  });
});

test('reime: die Ansage nennt alle Wörter', () => {
  fuerAlle(reime, (a) => {
    for (const e of a.auswahl) assert.ok(a.ansage.includes(e.wort));
    if (a.ziel) assert.ok(a.ansage.includes(a.ziel.wort));
  });
});

// ---------- Silben ----------

test('silben: Arten je Stufe', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(silben, (a, stufe) => arten[stufe - 1].add(a.art));
  assert.deepEqual(arten.map(m => [...m].join('+')),
    ['zaehle', 'zaehle', 'zaehle', 'laenger', 'alle', 'laenger', 'alle', 'laengstes', 'gleichviele', 'gleichviele']);
});

test('silben zaehle: die Silbenzahl stimmt und steht zur Auswahl', () => {
  fuerAlle(silben, (a, stufe) => {
    if (a.art !== 'zaehle') return;
    const w = wort(a.ziel);
    assert.equal(a.silben, w.silben);
    assert.deepEqual(a.auswahl, [[1, 2], [1, 2, 3], [1, 2, 3, 4]][stufe - 1]);
    assert.ok(a.auswahl.includes(a.silben));
    assert.ok(a.ansage.includes(w.wort));
  });
});

test('silben laenger: zwei Wörter mit verschieden vielen Silben, richtig ist das längere', () => {
  const unterschiede = { 4: new Set(), 6: new Set() };
  fuerAlle(silben, (a, stufe) => {
    if (a.art !== 'laenger') return;
    const l = wort(a.links), r = wort(a.rechts);
    assert.notEqual(l.silben, r.silben);
    assert.equal(a.richtig, l.silben > r.silben ? 'links' : 'rechts');
    assert.ok(a.ansage.includes(l.wort) && a.ansage.includes(r.wort));
    unterschiede[stufe].add(Math.abs(l.silben - r.silben));
  });
  // Stufe 6: Die beiden Wörter unterscheiden sich nur um eine Silbe. Stufe 4: auch um mehr.
  assert.deepEqual([...unterschiede[6]], [1]);
  assert.deepEqual([...unterschiede[4]].sort(), [1, 2, 3]);
});

test('silben alle: zwei oder drei von fünf Bildern (Stufe 7: von sechs) haben die gesuchte Silbenzahl', () => {
  fuerAlle(silben, (a, stufe) => {
    if (a.art !== 'alle') return;
    assert.equal(a.auswahl.length, stufe === 5 ? 5 : 6);
    verschieden(a.auswahl);
    const treffer = a.auswahl.map(wort).map((w, i) => (w.silben === a.zahl ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(a.treffer, treffer);
    assert.ok(treffer.length >= 2 && treffer.length <= 3);
  });
});

test('silben laengstes (Stufe 8): drei Wörter, genau eines hat die meisten Silben', () => {
  fuerAlle(silben, (a, stufe) => {
    assert.equal(a.art === 'laengstes', stufe === 8);
    if (a.art !== 'laengstes') return;
    const w = a.auswahl.map(wort);
    assert.equal(w.length, 3);
    verschieden(a.auswahl);
    const meiste = Math.max(...w.map(x => x.silben));
    assert.deepEqual(w.map((x, i) => (x.silben === meiste ? i : -1)).filter(i => i >= 0), [a.richtig]);
    assert.equal(new Set(w.map(x => x.silben)).size, 3, 'alle drei sind verschieden lang');
    a.auswahl.forEach((e, i) => {
      assert.deepEqual(e.teile, w[i].teile);
      assert.ok(a.ansage.includes(e.wort), e.wort);
    });
    assert.equal(a.warum.length, 3);
  });
});

test('silben gleichviele (Stufe 9 und 10): genau eine Karte hat so viele Silben wie das Zielwort', () => {
  fuerAlle(silben, (a, stufe) => {
    assert.equal(a.art === 'gleichviele', stufe >= 9);
    if (a.art !== 'gleichviele') return;
    const ziel = wort(a.ziel), w = a.auswahl.map(wort);
    assert.equal(w.length, stufe === 9 ? 4 : 6);
    verschieden([a.ziel, ...a.auswahl]); // das Zielwort selbst liegt nicht dabei
    assert.deepEqual(w.map((x, i) => (x.silben === ziel.silben ? i : -1)).filter(i => i >= 0), [a.richtig]);
    assert.deepEqual(a.ziel.teile, ziel.teile);
    assert.ok(a.ansage.includes(ziel.wort));
    a.auswahl.forEach((e, i) => {
      assert.deepEqual(e.teile, w[i].teile);
      assert.ok(a.ansage.includes(e.wort), e.wort);
    });
    assert.equal(a.warum.length, w.length);
  });
});

// Prüfung 30.11.
import { fastReime } from '../app/js/kern/woerter.js';

test('reime: kein falsches Bild reimt sich fast auf die richtige Gruppe', () => {
  fuerAlle(reime, (a) => {
    const w = a.auswahl.map(wort);
    const gruppe = a.art === 'fremd' ? w[(a.richtig + 1) % 4].reim : wort(a.ziel).reim;
    const falsch = (i) => (a.art === 'reim' ? i !== a.richtig : a.art === 'beide' ? !a.treffer.includes(i) : i === a.richtig);
    w.forEach((x, i) => {
      if (falsch(i)) assert.ok(!fastReime(gruppe).includes(x.wort), `${x.wort} klingt fast wie ${gruppe}`);
    });
  }, 600);
});

test('silben: Wörter, die Kinder oft kürzer klatschen, kommen nicht vor', () => {
  fuerAlle(silben, (a) => {
    const alle = [a.ziel, a.links, a.rechts, ...(Array.isArray(a.auswahl) ? a.auswahl : [])].filter(e => e && e.wort);
    for (const e of alle) assert.ok(!['Orange', 'Pinguin'].includes(e.wort), e.wort);
  }, 600);
});

