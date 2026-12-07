// Spiel 6: Labyrinth. Die Figur mit dem Finger zum Ziel führen.
import { el } from '../kern/dom.js';

export const N = 1, O = 2, S = 4, W = 8;
const RICHTUNGEN = [[0, -1, N, S], [1, 0, O, W], [0, 1, S, N], [-1, 0, W, O]];
// [lange Seite, kurze Seite]. Ab Stufe 6 ist das Feld ein Rechteck: So bleiben die Gänge breit genug
// für den Finger. Die lange Seite liegt quer, wenn das Gerät quer gehalten wird, sonst hochkant.
const SEITEN = [[6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [12, 10], [13, 10], [14, 10], [15, 11], [16, 11]];
const HINDERNISSE = [0, 2, 3, 4, 5, 6, 7, 7, 8, 9];
const VERSETZT_AB = 8; // ab hier liegen Start und Ziel nicht mehr in den Ecken
const ENTWUERFE = 12; // so viele Labyrinthe werden gegraben; das verzwickteste wird genommen
const PAARE = [['🐭', '🧀'], ['🐶', '🦴'], ['🐰', '🥕'], ['🐝', '🌸'], ['🐵', '🍌'], ['🚗', '🏠']];
const STEIN = '🪨';

// Kürzester Weg von einem Feld zum Ziel (Breitensuche), Hindernisse sind gesperrt.
export function findeWeg(aufgabe, von) {
  const { breite, hoehe, waende, ziel } = aufgabe;
  const nr = ([x, y]) => y * breite + x;
  const gesperrt = new Set(aufgabe.hindernisse.map(nr));
  const vorher = new Map([[nr(von), null]]);
  const schlange = [von];
  while (schlange.length) {
    const feld = schlange.shift();
    if (feld[0] === ziel[0] && feld[1] === ziel[1]) {
      const weg = [];
      for (let f = feld; f; f = vorher.get(nr(f))) weg.unshift(f);
      return weg;
    }
    for (const [dx, dy, wand] of RICHTUNGEN) {
      if (waende[nr(feld)] & wand) continue;
      const nach = [feld[0] + dx, feld[1] + dy];
      if (nach[0] < 0 || nach[1] < 0 || nach[0] >= breite || nach[1] >= hoehe) continue;
      if (vorher.has(nr(nach)) || gesperrt.has(nr(nach))) continue;
      vorher.set(nr(nach), feld);
      schlange.push(nach);
    }
  }
  return [];
}

function grabe(b, h, zufall) {
  const waende = Array(b * h).fill(N | O | S | W);
  const besucht = new Set([0]);
  const stapel = [[0, 0]];
  while (stapel.length) {
    // Meist geht es am Ende des Gangs weiter. Ab und zu zweigt mittendrin ein neuer Gang ab:
    // Das gibt mehr Abzweigungen und Sackgassen als ein einziger langer Schlauch.
    const stelle = zufall.zahl() < 0.3 ? zufall.ganz(0, stapel.length - 1) : stapel.length - 1;
    const [x, y] = stapel[stelle];
    const frei = RICHTUNGEN
      .map(([dx, dy, wand, gegen]) => ({ x: x + dx, y: y + dy, wand, gegen }))
      .filter(r => r.x >= 0 && r.y >= 0 && r.x < b && r.y < h && !besucht.has(r.y * b + r.x));
    if (!frei.length) { stapel.splice(stelle, 1); continue; }
    const r = zufall.wahl(frei);
    waende[y * b + x] &= ~r.wand;
    waende[r.y * b + r.x] &= ~r.gegen;
    besucht.add(r.y * b + r.x);
    stapel.push([r.x, r.y]);
  }
  return waende;
}

// Wie verzwickt ist der Weg? Lang soll er sein und an vielen Abzweigungen vorbeiführen.
export function schwierigkeit(aufgabe) {
  const weg = findeWeg(aufgabe, aufgabe.start);
  const offen = ([x, y]) => 4 - [N, O, S, W].filter(w => aufgabe.waende[y * aufgabe.breite + x] & w).length;
  const abzweigungen = weg.slice(0, -1).filter((p, i) => offen(p) >= (i === 0 ? 2 : 3)).length;
  return weg.length + 3 * abzweigungen;
}

function verzwicktes(b, h, zufall, versetzt) {
  let bestes = null, wert = -1;
  for (let i = 0; i < (versetzt ? 2 * ENTWUERFE : ENTWUERFE); i++) {
    // Versetzt: Start irgendwo in einer der vier Ecken-Gegenden, Ziel in der Gegend schräg gegenüber.
    const nah = (seite) => zufall.ganz(0, Math.min(2, seite - 1)), fern = (seite) => seite - 1 - nah(seite);
    const start = versetzt ? [nah(b), nah(h)] : [0, 0];
    const ziel = versetzt ? [fern(b), fern(h)] : [b - 1, h - 1];
    const entwurf = { breite: b, hoehe: h, waende: grabe(b, h, zufall), start, ziel, hindernisse: [] };
    const w = schwierigkeit(entwurf);
    if (w > wert) { bestes = entwurf; wert = w; }
  }
  return bestes;
}

function neueAufgabe(stufe, zufall) {
  const [lang, kurz] = SEITEN[stufe - 1], anzahl = HINDERNISSE[stufe - 1];
  const hochkant = (globalThis.innerHeight ?? 0) > (globalThis.innerWidth ?? 1);
  const [b, h] = hochkant ? [kurz, lang] : [lang, kurz];
  const [figur, zielBild] = zufall.wahl(PAARE);
  for (;;) {
    const aufgabe = verzwicktes(b, h, zufall, stufe >= VERSETZT_AB);
    const aufWeg = new Set(findeWeg(aufgabe, aufgabe.start).map(p => p.join(',')));
    const frei = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (!aufWeg.has(`${x},${y}`)) frei.push([x, y]);
    if (frei.length < anzahl) continue;
    aufgabe.hindernisse = zufall.stichprobe(frei, anzahl);
    return {
      ...aufgabe, figur, zielBild,
      ansage: anzahl
        ? 'Zieh mit dem Finger durch das Labyrinth bis zum Ziel. Pass auf die Steine auf.'
        : 'Zieh mit dem Finger durch das Labyrinth bis zum Ziel.',
    };
  }
}

const RAND = 8, FELD = 100;

// Welches Feld liegt unter dem Finger? Das Brett ist quadratisch und sitzt mittig im
// Bild, auch wenn das Bild auf dem Schirm höher oder breiter ist (Hochformat).
export function feldBei(rechteck, breite, hoehe, x, y) {
  const bildB = breite * FELD + 2 * RAND, bildH = hoehe * FELD + 2 * RAND;
  const einheit = Math.min(rechteck.width / bildB, rechteck.height / bildH);
  const links = rechteck.left + (rechteck.width - bildB * einheit) / 2;
  const oben = rechteck.top + (rechteck.height - bildH * einheit) / 2;
  return [Math.floor(((x - links) / einheit - RAND) / FELD), Math.floor(((y - oben) / einheit - RAND) / FELD)];
}

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, eigenschaften = {}, text) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(eigenschaften)) e.setAttribute(k, v);
  if (text) e.textContent = text;
  return e;
};

function zeige(aufgabe, flaeche, runde) {
  const { breite: b, hoehe: h, waende } = aufgabe;
  const Z = 100, mitte = ([x, y]) => [x * Z + Z / 2, y * Z + Z / 2];
  const bildflaeche = svg('svg', { viewBox: `-8 -8 ${b * Z + 16} ${h * Z + 16}`, class: 'labyrinth' });
  bildflaeche.append(svg('rect', { x: 0, y: 0, width: b * Z, height: h * Z, rx: 18, class: 'boden' }));

  const tipps = svg('g'), spur = svg('polyline', { class: 'spur' }), mauern = svg('g', { class: 'mauern' });
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const w = waende[y * b + x], x0 = x * Z, y0 = y * Z;
    if (w & N) mauern.append(svg('line', { x1: x0, y1: y0, x2: x0 + Z, y2: y0 }));
    if (w & W) mauern.append(svg('line', { x1: x0, y1: y0, x2: x0, y2: y0 + Z }));
    if (x === b - 1 && w & O) mauern.append(svg('line', { x1: x0 + Z, y1: y0, x2: x0 + Z, y2: y0 + Z }));
    if (y === h - 1 && w & S) mauern.append(svg('line', { x1: x0, y1: y0 + Z, x2: x0 + Z, y2: y0 + Z }));
  }
  const zeichen = (p, emoji, klasse) => {
    const [cx, cy] = mitte(p);
    return svg('text', { x: cx, y: cy, class: `labzeichen ${klasse}` }, emoji);
  };
  const figur = zeichen(aufgabe.start, aufgabe.figur, 'figur');
  bildflaeche.append(tipps, spur, mauern, zeichen(aufgabe.ziel, aufgabe.zielBild, 'ziel'),
    ...aufgabe.hindernisse.map(p => zeichen(p, STEIN, 'stein')), figur);

  let weg = [aufgabe.start];
  let finger = null;
  let fertig = false;
  const ort = () => weg[weg.length - 1];
  const istStein = (p) => aufgabe.hindernisse.some(s => s[0] === p[0] && s[1] === p[1]);

  function male() {
    const [cx, cy] = mitte(ort());
    figur.setAttribute('x', cx);
    figur.setAttribute('y', cy);
    spur.setAttribute('points', weg.map(p => mitte(p).join(',')).join(' '));
  }

  // Ein Schritt in ein Nachbarfeld, wenn keine Wand dazwischen ist.
  function schritt(dx, dy) {
    const [x, y] = ort();
    const r = RICHTUNGEN.find(k => k[0] === dx && k[1] === dy);
    if (!r || waende[y * b + x] & r[2]) return false;
    const nach = [x + dx, y + dy];
    if (istStein(nach)) { runde.fehler(bildflaeche); finger = null; return false; }
    const davor = weg[weg.length - 2];
    if (davor && davor[0] === nach[0] && davor[1] === nach[1]) weg.pop(); else weg.push(nach);
    male();
    if (nach[0] === aufgabe.ziel[0] && nach[1] === aufgabe.ziel[1]) { fertig = true; runde.richtig(); }
    return true;
  }

  function folge(e) {
    if (fertig) return;
    const [fx, fy] = feldBei(bildflaeche.getBoundingClientRect(), b, h, e.clientX, e.clientY);
    // Geradeaus in Richtung des Fingers, solange der Weg frei ist.
    for (let i = 0; i < b + h && !fertig && finger !== null; i++) {
      const [x, y] = ort();
      if (fx === x && fy === y) break;
      if (fy === y) { if (!schritt(Math.sign(fx - x), 0)) break; }
      else if (fx === x) { if (!schritt(0, Math.sign(fy - y))) break; }
      else break;
    }
  }

  bildflaeche.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    try { bildflaeche.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    folge(e);
  });
  bildflaeche.addEventListener('pointermove', (e) => { if (e.pointerId === finger) folge(e); });
  for (const ereignis of ['pointerup', 'pointercancel']) {
    bildflaeche.addEventListener(ereignis, (e) => { if (e.pointerId === finger) finger = null; });
  }

  flaeche.append(el('div', 'labyrinthfeld', bildflaeche));
  male();

  return {
    hilfe() {
      tipps.replaceChildren(...findeWeg(aufgabe, ort()).slice(1, 4).map(([x, y]) =>
        svg('rect', { x: x * Z + 12, y: y * Z + 12, width: Z - 24, height: Z - 24, rx: 16, class: 'wegtipp' })));
      setTimeout(() => tipps.replaceChildren(), 2600);
    },
  };
}

export default { id: 'labyrinth', symbol: '🌀', farbe: '#7bd88f', neueAufgabe, zeige };
