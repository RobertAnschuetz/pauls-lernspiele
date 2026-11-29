import test from 'node:test';
import assert from 'node:assert/strict';
import formpuzzle, { normiere, spiegle } from '../app/js/spiele/formpuzzle.js';
import { fuerAlle } from './hilfe.js';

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
  const arten = [1, 2, 3, 4, 5].map(() => new Set());
  fuerAlle(formpuzzle, (a, stufe) => arten[stufe - 1].add(a.art));
  assert.deepEqual(arten.map(m => [...m].sort().join('+')),
    ['luecke', 'enthalten+luecke', 'enthalten+luecke', 'luecke', 'enthalten+luecke']);
});

test('luecke: genau ein Teil passt, auch gedreht', () => {
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'luecke') return;
    assert.equal(a.raster, stufe === 1 ? 3 : 4);
    assert.ok(a.loch.length >= 3 && a.loch.length <= 5);
    assert.ok(zusammenhaengend(a.loch));
    for (const [x, y] of a.loch) assert.ok(x >= 0 && y >= 0 && x < a.raster && y < a.raster);
    assert.equal(a.auswahl.length, [3, 4, 4, 5, 5][stufe - 1]);
    const ziel = normiere(a.loch);
    const formen = a.auswahl.map(t => normiere(t.zellen));
    assert.equal(formen[a.richtig], ziel);
    assert.equal(new Set(formen).size, formen.length, 'alle Teile verschieden');
    a.auswahl.forEach((t, i) => {
      assert.ok(zusammenhaengend(t.zellen));
      assert.ok(Math.abs(t.zellen.length - a.loch.length) <= 1);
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

test('Stufe 5: das Spiegelbild der Lücke liegt als Falle dabei', () => {
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'luecke' || stufe !== 5) return;
    const spiegel = normiere(spiegle(a.loch));
    assert.notEqual(spiegel, normiere(a.loch), 'die Lücke muss ein Spiegelbild haben, das anders ist');
    assert.ok(a.auswahl.some(t => normiere(t.zellen) === spiegel));
  });
});

test('enthalten: genau die Formen des Bildes sind richtig', () => {
  fuerAlle(formpuzzle, (a, stufe) => {
    if (a.art !== 'enthalten') return;
    assert.equal(a.teile.length, stufe === 2 ? 2 : 3);
    assert.equal(new Set(a.teile.map(t => t.form)).size, a.teile.length);
    assert.equal(a.auswahl.length, 5);
    assert.equal(new Set(a.auswahl.map(t => t.form)).size, 5);
    assert.equal(a.enthalten.length, a.teile.length);
    const imBild = new Set(a.teile.map(t => t.form));
    a.auswahl.forEach((t, i) => assert.equal(a.enthalten.includes(i), imBild.has(t.form)));
  });
});
