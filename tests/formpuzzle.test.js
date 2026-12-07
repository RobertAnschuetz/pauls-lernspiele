import test from 'node:test';
import assert from 'node:assert/strict';
import formpuzzle, { normiere, spiegle } from '../app/js/spiele/formpuzzle.js';
import { FORMEN } from '../app/js/kern/formen.js';
import { fuerAlle, STUFEN } from './hilfe.js';

const RASTER = [3, 4, 4, 4, 4, 5, 5, 5, 5, 5];
const AUSWAHL = [3, 4, 4, 5, 5, 5, 6, 6, 6, 6];
// Kleinste und größte Lücke je Stufe (in Kästchen).
const LOCH = [[3, 4], [4, 4], [4, 4], [5, 5], [4, 5], [5, 5], [6, 6], [6, 6], [6, 7], [7, 7]];
const schluessel = (z) => z.join(',');

const zusammenhaengend = (zellen) => {
  const offen = new Set(zellen.map(z => z.join(',')));
  const stapel = [zellen[0]];
  offen.delete(zellen[0].join(','));
  while (stapel.length) {
    const [x, y] = stapel.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (offen.delete(k)) stapel.push([x + dx, y + dy]);
    }
  }
  return offen.size === 0;
};

test('normiere: gedrehte Formen sind gleich, gespiegelte L-Formen nicht', () => {
  const L = [[0, 0], [0, 1], [0, 2], [1, 2]];
  const gedreht = [[0, 0], [1, 0], [2, 0], [0, 1]];
  assert.equal(normiere(L), normiere(gedreht));
  assert.notEqual(normiere(L), normiere(spiegle(L)));
  const quadrat = [[0, 0], [1, 0], [0, 1], [1, 1]];
  assert.equal(normiere(quadrat), normiere(spiegle(quadrat)));
  assert.equal(normiere([[5, 5], [6, 5]]), normiere([[0, 0], [0, 1]]));
});

test('je Stufe kommen die vorgesehenen Arten vor', () => {
  const arten = STUFEN.map(() => new Set());
  fuerAlle(formpuzzle, (a, stufe) => {
    arten[stufe - 1].add(a.art);
    assert.doesNotMatch(a.ansage, /undefined|null|NaN/);
  });
  assert.deepEqual(arten.map(m => [...m].sort().join('+')),
    ['luecke', 'enthalten+luecke', 'enthalten+luecke', 'luecke', 'enthalten+luecke',
      'luecke', 'luecke', 'luecke', 'enthalten+luecke', 'luecke']);
});

test('luecke: genau ein Teil passt, auch gedreht', () => {
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'luecke') return;
    assert.equal(a.raster, RASTER[stufe - 1]);
    const [kleinste, groesste] = LOCH[stufe - 1];
    assert.ok(a.loch.length >= kleinste && a.loch.length <= groesste, `Lücke aus ${a.loch.length} Kästchen`);
    assert.equal(new Set(a.loch.map(schluessel)).size, a.loch.length);
    assert.ok(zusammenhaengend(a.loch));
    for (const [x, y] of a.loch) assert.ok(x >= 0 && y >= 0 && x < a.raster && y < a.raster);
    assert.equal(a.auswahl.length, AUSWAHL[stufe - 1]);
    assert.ok(a.richtig >= 0 && a.richtig < a.auswahl.length);
    const ziel = normiere(a.loch);
    const formen = a.auswahl.map(t => normiere(t.zellen));
    assert.equal(formen[a.richtig], ziel);
    assert.equal(new Set(formen).size, formen.length, 'alle Teile verschieden');
    a.auswahl.forEach((t, i) => {
      assert.ok(zusammenhaengend(t.zellen));
      assert.equal(new Set(t.zellen.map(schluessel)).size, t.zellen.length);
      assert.ok(Math.abs(t.zellen.length - a.loch.length) <= 1);
      // Ab Stufe 8 verrät die Größe nichts mehr: Jedes Teil hat so viele Kästchen wie die Lücke.
      if (stufe >= 8) assert.equal(t.zellen.length, a.loch.length);
      assert.ok([0, 90, 180, 270].includes(t.drehung));
      if (stufe < 3) assert.equal(t.drehung, 0);
      if (i !== a.richtig) assert.notEqual(formen[i], ziel);
    });
  });
});

test('ab Stufe 3 ist das richtige Teil meistens gedreht', () => {
  let gedreht = 0, alle = 0;
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'luecke' || stufe < 3) return;
    alle++;
    if (a.auswahl[a.richtig].drehung !== 0) gedreht++;
  });
  assert.ok(gedreht / alle > 0.6, `${gedreht}/${alle}`);
});

test('ab Stufe 5: das Spiegelbild der Lücke liegt als Falle dabei', () => {
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'luecke' || stufe < 5) return;
    const spiegel = normiere(spiegle(a.loch));
    assert.notEqual(spiegel, normiere(a.loch), 'die Lücke muss ein Spiegelbild haben, das anders ist');
    assert.equal(a.auswahl.filter(t => normiere(t.zellen) === spiegel).length, 1);
    assert.notEqual(normiere(a.auswahl[a.richtig].zellen), spiegel);
  });
});

test('ab Stufe 6 kommen größere Lücken vor, als die ersten fünf Stufen kennen', () => {
  const groessen = STUFEN.map(() => new Set());
  fuerAlle(formpuzzle, (a, stufe) => { if (a.art === 'luecke') groessen[stufe - 1].add(a.loch.length); });
  assert.deepEqual(groessen.map(g => [...g].sort().join('+')), ['3+4', '4', '4', '5', '4+5', '5', '6', '6', '6+7', '7']);
});

test('Stufe 10: die falschen Teile sind fast die Lücke, nur ein Kästchen sitzt woanders', () => {
  // Zwei Formen sind fast gleich, wenn sie sich (passend aufeinandergelegt) in genau einem Kästchen unterscheiden.
  const fastGleich = (zellen, loch) => {
    const im = new Set(loch.map(schluessel));
    for (let dx = -loch.length; dx <= loch.length; dx++) for (let dy = -loch.length; dy <= loch.length; dy++) {
      if (zellen.filter(([x, y]) => !im.has(`${x + dx},${y + dy}`)).length === 1) return true;
    }
    return false;
  };
  fuerAlle(formpuzzle, (a, stufe) => {
    if (stufe !== 10) return;
    const spiegel = normiere(spiegle(a.loch));
    a.auswahl.forEach((t, i) => {
      if (i === a.richtig || normiere(t.zellen) === spiegel) return;
      assert.equal(t.zellen.length, a.loch.length);
      assert.ok(fastGleich(t.zellen, a.loch), `Teil ${i} ist der Lücke nicht ähnlich`);
    });
  });
});

test('enthalten: genau die Formen des Bildes sind richtig', () => {
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'enthalten') return;
    assert.equal(a.teile.length, stufe === 2 ? 2 : stufe >= 9 ? 4 : 3);
    assert.equal(new Set(a.teile.map(t => t.form)).size, a.teile.length);
    // Auf Stufe 9 stecken vier Formen im Bild, zur Wahl stehen alle sechs.
    const anzahl = stufe >= 9 ? 6 : 5;
    assert.equal(a.auswahl.length, anzahl);
    assert.equal(new Set(a.auswahl.map(t => t.form)).size, anzahl);
    for (const t of [...a.teile, ...a.auswahl]) assert.ok(FORMEN.includes(t.form), t.form);
    assert.equal(a.enthalten.length, a.teile.length);
    const imBild = new Set(a.teile.map(t => t.form));
    a.auswahl.forEach((t, i) => assert.equal(a.enthalten.includes(i), imBild.has(t.form)));
  });
});
