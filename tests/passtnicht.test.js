import test from 'node:test';
import assert from 'node:assert/strict';
import passtnicht from '../app/js/spiele/passtnicht.js';
import { GRUPPEN, gruppeVon } from '../app/js/kern/daten.js';
import { fuerAlle } from './hilfe.js';

const hatMerkmal = (b) => Boolean(b.gespiegelt) || Boolean(b.gedreht) || Boolean(b.klein);

test('jede Aufgabe hat genau eine eindeutige Lösung', () => {
  fuerAlle(passtnicht, (a, stufe) => {
    if (a.art === 'unterschiede') {
      const felder = a.seite * a.seite;
      assert.equal(a.seite, stufe >= 4 ? 4 : 3);
      assert.equal(a.links.length, felder);
      assert.equal(new Set(a.links).size, felder);
      assert.equal(a.rechts.length, felder);
      assert.equal(a.abweichend.length, [3, 3, 3, 4, 5][stufe - 1]);
      assert.equal(new Set(a.abweichend).size, a.abweichend.length);
      a.links.forEach((e, i) => assert.equal(e !== a.rechts[i], a.abweichend.includes(i)));
      return;
    }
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

test('Stufe 3 und 4 liefern Merkmale und Unterschiede, Stufe 5 nur Unterschiede', () => {
  for (const s of [3, 4]) {
    const arten = new Set();
    fuerAlle(passtnicht, (a, stufe) => { if (stufe === s) arten.add(a.art); });
    assert.deepEqual([...arten].sort(), ['merkmal', 'unterschiede']);
  }
  fuerAlle(passtnicht, (a, stufe) => { if (stufe === 5) assert.equal(a.art, 'unterschiede'); });
});

test('die falsche Stelle ist über viele Aufgaben verteilt', () => {
  const stellen = new Set();
  fuerAlle(passtnicht, (a) => { if (a.art !== 'unterschiede') stellen.add(a.falsch); });
  assert.equal(stellen.size, 4);
});
