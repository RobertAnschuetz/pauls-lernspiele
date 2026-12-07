// Spiel 11: Formen. Welches Teil passt in die Lücke? Welche Formen stecken im Bild?
import { el } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { formSvg, FORMEN, FARBEN } from '../kern/formen.js';

const AUSWAHL = [3, 4, 4, 5, 5, 5, 6, 6, 6, 6];
const RASTER = [3, 4, 4, 4, 4, 5, 5, 5, 5, 5];
const GLEICH_GROSS_AB = 8; // ab hier sind alle falschen Teile so groß wie die Lücke
const KNAPP_AB = 10; // ab hier unterscheiden sich falsche Teile nur um ein versetztes Kästchen
const TEILFARBEN = ['rot', 'gelb', 'gruen', 'orange', 'lila', 'rosa'];

const schiebe = (zellen) => {
  const mx = Math.min(...zellen.map(z => z[0])), my = Math.min(...zellen.map(z => z[1]));
  return zellen.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const drehe = (zellen) => zellen.map(([x, y]) => [-y, x]);
export const spiegle = (zellen) => schiebe(zellen.map(([x, y]) => [-x, y]));

// Kennung einer Form, die für alle vier Drehungen gleich ist (Spiegeln zählt nicht).
export function normiere(zellen) {
  let z = zellen, beste = null;
  for (let i = 0; i < 4; i++) {
    const text = schiebe(z).map(p => p.join(',')).join(' ');
    if (beste === null || text < beste) beste = text;
    z = drehe(z);
  }
  return beste;
}

// Zufällige zusammenhängende Form aus k Kästchen in einem Raster.
function wachse(raster, k, zufall) {
  const zellen = [[zufall.ganz(0, raster - 1), zufall.ganz(0, raster - 1)]];
  const hat = (x, y) => zellen.some(z => z[0] === x && z[1] === y);
  while (zellen.length < k) {
    const [x, y] = zufall.wahl(zellen);
    const [dx, dy] = zufall.wahl([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= raster || ny >= raster || hat(nx, ny)) continue;
    zellen.push([nx, ny]);
  }
  return zellen;
}

const haengtZusammen = (zellen) => {
  const offen = [zellen[0]], gesehen = new Set([zellen[0].join(',')]);
  while (offen.length) {
    const [x, y] = offen.pop();
    for (const z of zellen) {
      if (Math.abs(z[0] - x) + Math.abs(z[1] - y) === 1 && !gesehen.has(z.join(','))) { gesehen.add(z.join(',')); offen.push(z); }
    }
  }
  return gesehen.size === zellen.length;
};

// Fast dieselbe Form: Ein Kästchen sitzt an einer anderen Stelle.
function fastGleich(zellen, raster, zufall) {
  for (let versuch = 0; versuch < 40; versuch++) {
    const rest = zufall.mische(zellen).slice(1);
    const [x, y] = zufall.wahl(rest), [dx, dy] = zufall.wahl([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const neu = [x + dx, y + dy];
    if (neu[0] < 0 || neu[1] < 0 || neu[0] >= raster || neu[1] >= raster || zellen.some(z => z[0] === neu[0] && z[1] === neu[1])) continue;
    if (haengtZusammen([...rest, neu])) return [...rest, neu];
  }
  return wachse(raster, zellen.length, zufall);
}

function luecke(stufe, zufall) {
  const raster = RASTER[stufe - 1];
  const groesse = stufe === 1 ? zufall.ganz(3, 4) : stufe === 4 ? 5 : stufe === 5 ? zufall.ganz(4, 5)
    : stufe <= 3 ? 4 : stufe === 6 ? 5 : stufe === 9 ? zufall.ganz(6, 7) : stufe === 10 ? 7 : 6;
  let loch;
  do loch = wachse(raster, groesse, zufall);
  while (stufe >= 5 && normiere(spiegle(loch)) === normiere(loch));

  const formen = [schiebe(loch)];
  const kennungen = new Set([normiere(loch)]);
  const merke = (zellen) => {
    const k = normiere(zellen);
    if (kennungen.has(k)) return;
    kennungen.add(k);
    formen.push(schiebe(zellen));
  };
  if (stufe >= 5) merke(spiegle(loch));
  while (formen.length < AUSWAHL[stufe - 1]) {
    if (stufe >= KNAPP_AB) { merke(fastGleich(loch, raster, zufall)); continue; }
    const k = stufe >= GLEICH_GROSS_AB ? groesse : Math.min(stufe >= 6 ? 7 : 5, Math.max(3, groesse + zufall.wahl([-1, 0, 0, 0, 1])));
    merke(wachse(stufe >= 6 ? raster : 4, k, zufall));
  }

  const drehung = (richtig) => (stufe < 3 ? 0 : richtig ? zufall.wahl([90, 180, 270]) : zufall.wahl([0, 90, 180, 270]));
  const richtig = zufall.ganz(0, formen.length - 1);
  const falsche = zufall.mische(formen.slice(1)).map(zellen => ({ zellen, drehung: drehung(false) }));
  falsche.splice(richtig, 0, { zellen: formen[0], drehung: drehung(true) });

  return {
    art: 'luecke', raster, loch, auswahl: falsche, richtig,
    ansage: stufe < 3 ? 'Welches Teil passt genau in die Lücke? Tippe es an.' : 'Welches Teil passt in die Lücke? Du musst es im Kopf drehen.',
  };
}

function enthalten(stufe, zufall) {
  const anzahl = stufe === 2 ? 2 : stufe >= 9 ? 4 : 3;
  const farbe = zufall.wahl(['blau', 'rot', 'gruen', 'orange', 'lila']);
  const formen = zufall.stichprobe(FORMEN, stufe >= 9 ? 6 : 5);
  const imBild = formen.slice(0, anzahl);
  const auswahl = zufall.mische(formen).map(form => ({ form, farbe, groesse: 3 }));
  return {
    art: 'enthalten',
    teile: imBild.map(form => ({ form, farbe, groesse: 3 })),
    auswahl,
    enthalten: auswahl.map((t, i) => (imBild.includes(t.form) ? i : -1)).filter(i => i !== -1),
    ansage: 'Welche Formen stecken in dem Bild? Tippe alle an, die du findest.',
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe === 1 || stufe === 4 || (stufe >= 6 && stufe !== 9)) return luecke(stufe, zufall);
  return zufall.zahl() < (stufe === 5 ? 0.6 : 0.5) ? luecke(stufe, zufall) : enthalten(stufe, zufall);
}

const kaestchen = (zellen, farbe, breite) =>
  `<svg viewBox="-0.1 -0.1 ${breite + 0.2} ${breite + 0.2}" class="teilbild">` +
  zellen.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${farbe}" stroke="rgba(0,0,0,0.28)" stroke-width="0.07"/>`).join('') +
  `</svg>`;

function zeigeLuecke(aufgabe, flaeche, runde) {
  const n = aufgabe.raster;
  const imLoch = (x, y) => aufgabe.loch.some(z => z[0] === x && z[1] === y);
  const feld = el('div', 'lochfeld');
  const male = (fuellung) => {
    let svg = `<svg viewBox="-0.5 -0.5 ${n + 1} ${n + 1}" class="lochbild"><rect x="-0.5" y="-0.5" width="${n + 1}" height="${n + 1}" rx="0.35" fill="#3d8bfd"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (imLoch(x, y)) svg += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fuellung}" stroke="${fuellung === '#fffdf8' ? '#fffdf8' : 'rgba(0,0,0,0.28)'}" stroke-width="0.07"/>`;
    }
    feld.innerHTML = `${svg}</svg>`;
  };
  male('#fffdf8');

  const farben = aufgabe.auswahl.map((_, i) => FARBEN[TEILFARBEN[i % TEILFARBEN.length]]);
  const knoepfe = aufgabe.auswahl.map((teil, i) => {
    const k = el('button', 'karte teilkarte');
    k.type = 'button';
    const breite = Math.max(...teil.zellen.flat()) + 1;
    k.innerHTML = kaestchen(teil.zellen, farben[i], breite);
    k.firstChild.style.width = `${Math.min(94, breite * 22)}%`;
    k.firstChild.style.transform = `rotate(${teil.drehung}deg)`;
    k.addEventListener('click', () => {
      if (i !== aufgabe.richtig) { runde.fehler(k); return; }
      male(farben[i]);
      k.classList.add('gefunden');
      runde.richtig();
    });
    return k;
  });
  flaeche.append(el('div', 'formfeld', [feld, el('div', `teilauswahl n${knoepfe.length}`, knoepfe)]));
  runde.hand(knoepfe[aufgabe.richtig], 'tippen');
  return { hilfe: () => blinke(knoepfe[aufgabe.richtig]) };
}

const VERSATZ = [[-20, -12], [20, -4], [0, 20]];
const VERSATZ_VIER = [[-22, -18], [22, -10], [-12, 22], [18, 24]];

function zeigeEnthalten(aufgabe, flaeche, runde) {
  const offen = new Set(aufgabe.enthalten);
  const stapel = el('div', 'formstapel');
  const ebenen = aufgabe.teile.map((t, i) => {
    const e = el('span', 'stapelform');
    e.innerHTML = formSvg(t);
    const versatz = (aufgabe.teile.length > 3 ? VERSATZ_VIER : VERSATZ)[i];
    e.style.translate = `${versatz[0]}% ${versatz[1]}%`;
    return e;
  });
  stapel.append(...ebenen);

  const knoepfe = aufgabe.auswahl.map((t, i) => {
    const k = el('button', 'karte formkarte');
    k.type = 'button';
    k.innerHTML = formSvg({ ...t, farbe: 'grau' });
    k.addEventListener('click', () => {
      if (k.classList.contains('gefunden')) return;
      if (!offen.has(i)) { runde.fehler(k); return; }
      offen.delete(i);
      k.classList.add('gefunden');
      k.innerHTML = formSvg(t);
      const ebene = ebenen[aufgabe.teile.findIndex(teil => teil.form === t.form)];
      if (offen.size === 0) runde.richtig(); else runde.teilRichtig(ebene);
    });
    return k;
  });
  flaeche.append(el('div', 'formfeld', [stapel, el('div', `teilauswahl n${knoepfe.length}`, knoepfe)]));
  return { hilfe: () => { const i = [...offen][0]; if (i !== undefined) blinke(knoepfe[i]); } };
}

export default {
  id: 'formpuzzle',
  symbol: '🧩',
  farbe: '#5aa9f0',
  neueAufgabe,
  zeige: (aufgabe, flaeche, runde) => (aufgabe.art === 'luecke' ? zeigeLuecke : zeigeEnthalten)(aufgabe, flaeche, runde),
};
