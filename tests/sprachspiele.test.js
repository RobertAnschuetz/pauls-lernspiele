import test from 'node:test';
import assert from 'node:assert/strict';
import anlaut from '../app/js/spiele/anlaut.js';
import reime from '../app/js/spiele/reime.js';
import silben from '../app/js/spiele/silben.js';
import { WOERTER, BUCHSTABEN, klingenAehnlich } from '../app/js/kern/woerter.js';
import { fuerAlle } from './hilfe.js';

const wort = (eintrag) => {
  const w = WOERTER.find(x => x.wort === eintrag.wort);
  assert.ok(w, `unbekanntes Wort ${eintrag.wort}`);
  assert.equal(w.emoji, eintrag.emoji);
  return w;
};
const verschieden = (liste) => assert.equal(new Set(liste.map(e => e.wort ?? e)).size, liste.length);

// ---------- Anlaut ----------

test('anlaut: Arten je Stufe', () => {
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(anlaut, (a, stufe) => arten[stufe - 1].add(a.art));
  assert.deepEqual(arten.map(m => [...m].join('+')), ['gleich', 'gleich', 'gleich', 'buchstabe', 'welcher']);
});

test('anlaut gleich: genau ein Bild beginnt wie das Zielwort', () => {
  fuerAlle(anlaut, (a, stufe) => {
    if (a.art !== 'gleich') return;
    const ziel = wort(a.ziel), auswahl = a.auswahl.map(wort);
    assert.equal(auswahl.length, [2, 3, 4][stufe - 1]);
    verschieden([a.ziel, ...a.auswahl]);
    assert.deepEqual(auswahl.map((w, i) => (w.anlaut === ziel.anlaut ? i : -1)).filter(i => i >= 0), [a.richtig]);
    // Die falschen klingen am Anfang nicht zum Verwechseln ähnlich.
    auswahl.forEach((w, i) => { if (i !== a.richtig) assert.ok(!klingenAehnlich(w.anlaut, ziel.anlaut), `${w.wort} ~ ${ziel.wort}`); });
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

test('anlaut welcher: vier Buchstaben, der richtige ist der Anlaut des Wortes', () => {
  fuerAlle(anlaut, (a) => {
    if (a.art !== 'welcher') return;
    const ziel = wort(a.ziel);
    assert.equal(a.auswahl.length, 4);
    verschieden(a.auswahl);
    for (const b of a.auswahl) assert.ok(BUCHSTABEN.includes(b));
    assert.equal(a.auswahl[a.richtig], ziel.anlaut);
  });
});

test('anlaut: die Ansage nennt das Zielwort und jedes Bild der Auswahl', () => {
  fuerAlle(anlaut, (a) => {
    if (a.ziel) assert.ok(a.ansage.includes(a.ziel.wort));
    if (a.art !== 'welcher') for (const e of a.auswahl) assert.ok(a.ansage.includes(e.wort), e.wort);
  });
});

// ---------- Reime ----------

test('reime: Arten und Anzahl je Stufe', () => {
  fuerAlle(reime, (a, stufe) => {
    assert.equal(a.art, stufe === 5 ? 'fremd' : 'reim');
    assert.equal(a.auswahl.length, [2, 3, 3, 4, 4][stufe - 1]);
    verschieden(a.ziel ? [a.ziel, ...a.auswahl] : a.auswahl);
  });
});

test('reim: genau ein Bild reimt sich auf das Zielwort', () => {
  fuerAlle(reime, (a) => {
    if (a.art !== 'reim') return;
    const ziel = wort(a.ziel);
    assert.ok(ziel.reim);
    assert.deepEqual(a.auswahl.map(wort).map((w, i) => (w.reim === ziel.reim ? i : -1)).filter(i => i >= 0), [a.richtig]);
  });
});

test('fremd: drei reimen sich, das vierte nicht', () => {
  fuerAlle(reime, (a) => {
    if (a.art !== 'fremd') return;
    const w = a.auswahl.map(wort);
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
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(silben, (a, stufe) => arten[stufe - 1].add(a.art));
  assert.deepEqual(arten.map(m => [...m].join('+')), ['zaehle', 'zaehle', 'zaehle', 'laenger', 'alle']);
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
  fuerAlle(silben, (a) => {
    if (a.art !== 'laenger') return;
    const l = wort(a.links), r = wort(a.rechts);
    assert.notEqual(l.silben, r.silben);
    assert.equal(a.richtig, l.silben > r.silben ? 'links' : 'rechts');
    assert.ok(a.ansage.includes(l.wort) && a.ansage.includes(r.wort));
  });
});

test('silben alle: zwei oder drei von fünf Bildern haben die gesuchte Silbenzahl', () => {
  fuerAlle(silben, (a) => {
    if (a.art !== 'alle') return;
    assert.equal(a.auswahl.length, 5);
    verschieden(a.auswahl);
    const treffer = a.auswahl.map(wort).map((w, i) => (w.silben === a.zahl ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(a.treffer, treffer);
    assert.ok(treffer.length >= 2 && treffer.length <= 3);
  });
});

// Prüfung 30.11.
import { fastReime } from '../app/js/kern/woerter.js';

test('reime: kein falsches Bild reimt sich fast auf die richtige Gruppe', () => {
  fuerAlle(reime, (a) => {
    const w = a.auswahl.map(wort);
    const gruppe = a.art === 'reim' ? wort(a.ziel).reim : w[(a.richtig + 1) % 4].reim;
    w.forEach((x, i) => {
      if (a.art === 'reim' ? i !== a.richtig : i === a.richtig) assert.ok(!fastReime(gruppe).includes(x.wort), `${x.wort} klingt fast wie ${gruppe}`);
    });
  }, 600);
});

test('silben: Wörter, die Kinder oft kürzer klatschen, kommen nicht vor', () => {
  fuerAlle(silben, (a) => {
    const alle = [a.ziel, a.links, a.rechts, ...(Array.isArray(a.auswahl) ? a.auswahl : [])].filter(e => e && e.wort);
    for (const e of alle) assert.ok(!['Orange', 'Pinguin'].includes(e.wort), e.wort);
  }, 600);
});

test('anlaut buchstabe: die Ansage nennt den Buchstaben', () => {
  fuerAlle(anlaut, (a) => { if (a.art === 'buchstabe') assert.ok(a.ansage.includes(` ${a.buchstabe} `), a.ansage); });
});
