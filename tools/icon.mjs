// Erzeugt die App-Symbole als PNG ohne fremde Pakete (gleiches Motiv wie icon.svg).
import zlib from 'node:zlib';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ziel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'icons');
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

const stern = (cx, cy, aussen, innen) => {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? innen : aussen, w = -Math.PI / 2 + i * Math.PI / 5;
    p.push([cx + r * Math.cos(w), cy + r * Math.sin(w)]);
  }
  return p;
};
const imVieleck = (p, x, y) => {
  let drin = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
};
const kreis = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const sternAussen = stern(256, 262, 178, 84), sternInnen = stern(256, 262, 158, 72);

// Ebenen von unten nach oben, Koordinaten im 512er-Raster.
const ebenen = [
  [() => true, '#ffd45c'],
  [kreis(110, 120, 46), '#ff7a59'],
  [(x, y) => x >= 362 && x <= 450 && y >= 74 && y <= 162, '#4aa8ff'],
  [(x, y) => imVieleck([[96, 440], [150, 346], [204, 440]], x, y), '#57c785'],
  [kreis(410, 400, 40), '#b07cf7'],
  [(x, y) => imVieleck(sternAussen, x, y), '#f2a100'],
  [(x, y) => imVieleck(sternInnen, x, y), '#ffffff'],
  [kreis(226, 250, 13), '#3b3b3b'],
  [kreis(286, 250, 13), '#3b3b3b'],
  [(x, y) => { const d = Math.hypot(x - 256, y - 272); return d >= 34 && d <= 44 && y > 290; }, '#3b3b3b'],
].map(([test, farbe]) => [test, hex(farbe)]);

function farbeBei(x, y) {
  let f = [0, 0, 0];
  for (const [test, farbe] of ebenen) if (test(x, y)) f = farbe;
  return f;
}

function png(groesse) {
  const s = 3, roh = Buffer.alloc((groesse * 3 + 1) * groesse);
  for (let y = 0; y < groesse; y++) {
    roh[y * (groesse * 3 + 1)] = 0;
    for (let x = 0; x < groesse; x++) {
      const summe = [0, 0, 0];
      for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) {
        const f = farbeBei((x + (a + 0.5) / s) * 512 / groesse, (y + (b + 0.5) / s) * 512 / groesse);
        summe[0] += f[0]; summe[1] += f[1]; summe[2] += f[2];
      }
      const o = y * (groesse * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) roh[o + k] = Math.round(summe[k] / (s * s));
    }
  }
  const stueck = (typ, daten) => {
    const kopf = Buffer.alloc(4); kopf.writeUInt32BE(daten.length);
    const rumpf = Buffer.concat([Buffer.from(typ), daten]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(rumpf) >>> 0);
    return Buffer.concat([kopf, rumpf, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(groesse, 0); ihdr.writeUInt32BE(groesse, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    stueck('IHDR', ihdr), stueck('IDAT', zlib.deflateSync(roh)), stueck('IEND', Buffer.alloc(0)),
  ]);
}

for (const g of [180, 512]) {
  writeFileSync(path.join(ziel, `icon-${g}.png`), png(g));
  console.log(`icon-${g}.png`);
}
