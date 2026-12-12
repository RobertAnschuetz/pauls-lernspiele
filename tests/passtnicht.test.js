import test from 'node:test';
import assert from 'node:assert/strict';
import passtnicht, { RUND } from '../app/js/spiele/passtnicht.js';
import { GRUPPEN, gruppeVon } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const hatMerkmal = (b) => Boolean(b.gespiegelt) || Boolean(b.gedreht) || Boolean(b.klein);
// Unterschiede-Bilder: Seitenlänge der Tafel und Zahl der Unterschiede je Stufe.
const SEITE = [3, 3, 3, 4, 4, 4, 5, 5, 5, 5];
const UNTERSCHIEDE = [3, 3, 3, 4, 5, 6, 5, 7, 6, 8];

test('jede Aufgabe hat genau eine eindeutige Lösung', () => {
  fuerAlle(passtnicht, (a, stufe) => {
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
    if (a.art === 'unterschiede') {
      const felder = a.seite * a.seite;
      assert.equal(a.seite, SEITE[stufe - 1]);
      assert.equal(a.links.length, felder);
      assert.equal(new Set(a.links).size, felder);
      assert.equal(a.rechts.length, felder);
      assert.equal(a.merkmale.length, felder);
      assert.equal(a.abweichend.length, UNTERSCHIEDE[stufe - 1]);
      assert.equal(new Set(a.abweichend).size, a.abweichend.length);
      for (const i of a.abweichend) assert.ok(Number.isInteger(i) && i >= 0 && i < felder);
      // Bis Stufe 9 ist jedes abweichende Feld ein anderes Bild, sonst ist alles gleich.
      if (stufe < 10) {
        assert.ok(a.merkmale.every(m => m === null));
        a.links.forEach((e, i) => assert.equal(e !== a.rechts[i], a.abweichend.includes(i)));
      }
      // Auf Stufe 10 zählt auch ein nur verändertes Bild. Genau die abweichenden Felder sehen anders aus.
      a.links.forEach((e, i) => assert.equal(e !== a.rechts[i] || a.merkmale[i] !== null, a.abweichend.includes(i), `Feld ${i}`));
      return;
    }
    assert.ok(stufe <= 4);
    assert.equal(a.bilder.length, 4);
    assert.ok(a.falsch >= 0 && a.falsch < 4);
    const andere = a.bilder.filter((_, i) => i !== a.falsch);
    if (a.art === 'gruppe') {
      const gruppe = gruppeVon(andere[0].emoji);
      assert.ok(gruppe);
      for (const b of andere) assert.equal(gruppeVon(b.emoji), gruppe);
      assert.notEqual(gruppeVon(a.bilder[a.falsch].emoji), gruppe);
      assert.equal(new Set(a.bilder.map(b => b.emoji)).size, 4);
      assert.ok(!a.bilder.some(hatMerkmal));
    } else {
      assert.equal(a.art, 'merkmal');
      assert.equal(new Set(a.bilder.map(b => b.emoji)).size, 1);
      assert.ok(hatMerkmal(a.bilder[a.falsch]));
      assert.ok(!andere.some(hatMerkmal));
    }
  });
});

test('Stufe 1 liefert nur Gruppen-Aufgaben mit fremder Gruppe', () => {
  fuerAlle(passtnicht, (a, stufe) => {
    if (stufe !== 1) return;
    assert.equal(a.art, 'gruppe');
    const mehrheit = gruppeVon(a.bilder[(a.falsch + 1) % 4].emoji);
    const fremd = gruppeVon(a.bilder[a.falsch].emoji);
    assert.ok(!GRUPPEN[mehrheit].nah.includes(fremd), `${mehrheit} ~ ${fremd}`);
    assert.ok(!GRUPPEN[fremd].nah.includes(mehrheit), `${fremd} ~ ${mehrheit}`);
  });
});

test('Stufe 2 nutzt nahe Gruppen oder Merkmale, keine Unterschiede-Bilder', () => {
  const arten = new Set();
  fuerAlle(passtnicht, (a, stufe) => {
    if (stufe !== 2) return;
    arten.add(a.art);
    if (a.art === 'gruppe') {
      const mehrheit = gruppeVon(a.bilder[(a.falsch + 1) % 4].emoji);
      assert.ok(GRUPPEN[mehrheit].nah.includes(gruppeVon(a.bilder[a.falsch].emoji)));
    }
  });
  assert.deepEqual([...arten].sort(), ['gruppe', 'merkmal']);
});

test('Stufe 3 und 4 liefern Merkmale und Unterschiede, ab Stufe 5 nur Unterschiede', () => {
  for (const s of [3, 4]) {
    const arten = new Set();
    fuerAlle(passtnicht, (a, stufe) => { if (stufe === s) arten.add(a.art); });
    assert.deepEqual([...arten].sort(), ['merkmal', 'unterschiede']);
  }
  fuerAlle(passtnicht, (a, stufe) => { if (stufe >= 5) assert.equal(a.art, 'unterschiede'); });
});

test('die falsche Stelle ist über viele Aufgaben verteilt', () => {
  const stellen = new Set();
  fuerAlle(passtnicht, (a) => { if (a.art !== 'unterschiede') stellen.add(a.falsch); });
  assert.equal(stellen.size, 4);
});

test('bis Stufe 8 ist der Ersatz ein Bild, das sonst nirgends auf der Tafel liegt', () => {
  fuerAlle(passtnicht, (a, stufe) => {
    if (a.art !== 'unterschiede' || stufe > 8) return;
    for (const i of a.abweichend) assert.ok(!a.links.includes(a.rechts[i]), `Feld ${i}: ${a.rechts[i]}`);
    assert.equal(new Set(a.rechts).size, a.rechts.length);
  });
});

test('Stufe 7 bis 10: die Tafel hat 5×5 Felder', () => {
  fuerAlle(passtnicht, (a, stufe) => {
    if (stufe < 7) return;
    assert.equal(a.seite, 5);
    assert.equal(a.links.length, 25);
    assert.equal(a.rechts.length, 25);
  });
});

// Ist die Gruppe ausgeschöpft (alle Verwandten liegen schon auf der Tafel), kommt ausnahmsweise ein fremdes Bild.
test('Stufe 9 und 10: ein ausgetauschtes Bild kommt fast immer aus derselben Gruppe', () => {
  let gleich = 0, alle = 0;
  fuerAlle(passtnicht, (a, stufe) => {
    if (stufe < 9) return;
    for (const i of a.abweichend) {
      if (a.rechts[i] === a.links[i]) continue;
      alle++;
      if (gruppeVon(a.rechts[i]) === gruppeVon(a.links[i])) gleich++;
    }
  });
  assert.ok(alle > 100 && gleich / alle > 0.97, `${gleich} von ${alle}`);
});

test('Stufe 10: manche Bilder sind nur gedreht, klein oder gespiegelt, andere ausgetauscht', () => {
  let nurMerkmal = 0, getauscht = 0;
  const arten = new Set();
  fuerAlle(passtnicht, (a, stufe) => {
    if (stufe !== 10) return;
    a.merkmale.forEach((m, i) => {
      if (m === null) return;
      // Ein Merkmal steht nur an einer abweichenden Stelle, und das Bild selbst bleibt dasselbe.
      assert.ok(a.abweichend.includes(i));
      assert.equal(a.rechts[i], a.links[i]);
      assert.equal(Object.keys(m).length, 1);
      assert.ok(m.gespiegelt === true || m.gedreht === 180 || m.klein === true, JSON.stringify(m));
      arten.add(Object.keys(m)[0]);
      nurMerkmal++;
    });
    getauscht += a.abweichend.filter(i => a.rechts[i] !== a.links[i]).length;
  });
  assert.deepEqual([...arten].sort(), ['gedreht', 'gespiegelt', 'klein']);
  assert.ok(nurMerkmal > 400 && getauscht > 400, `${nurMerkmal} verändert, ${getauscht} getauscht`);
});

// Ein ähnlicher Ersatz darf kein Bild sein, das schon woanders auf der Tafel liegt:
// Sonst liegt rechts dasselbe Bild zweimal, und das Kind hält das falsche für den Unterschied.
test('Stufe 9 und 10: im rechten Bild liegt kein Bild doppelt', () => {
  fuerAlle(passtnicht, (a, stufe) => {
    if (stufe < 9) return;
    const doppelt = a.rechts.filter((e, i) => a.rechts.indexOf(e) !== i);
    assert.deepEqual(doppelt, []);
  });
});

// Ein Ball auf dem Kopf sieht aus wie ein Ball: So ein Unterschied wäre nicht zu finden.
test('runde Bilder werden nie gedreht', () => {
  let gedreht = 0;
  fuerAlle(passtnicht, (a) => {
    if (a.art === 'merkmal') for (const b of a.bilder) if (b.gedreht) { gedreht++; assert.ok(!RUND.includes(b.emoji), b.emoji); }
    if (a.art === 'unterschiede') a.merkmale?.forEach((m, i) => { if (m?.gedreht) { gedreht++; assert.ok(!RUND.includes(a.links[i]), a.links[i]); } });
  }, 600);
  assert.ok(gedreht > 50, 'gedrehte Bilder gibt es weiterhin');
});
