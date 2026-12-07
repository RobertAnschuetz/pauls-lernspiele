// Spiel 4: Bilder-Sudoku. Jedes Bild darf in jeder Zeile, Spalte und jedem Block nur einmal vorkommen.
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

const LUECKEN = [4, 6, 8, 10, 14, 16, 18, 20, 22, 24];
const VERSUCHE = 30; // so oft wird neu gewürfelt; klappt die volle Lückenzahl nie, gilt der beste Versuch
const BILDER = ['🐶', '🐱', '🐸', '🦁', '🐷', '🐵', '🐰', '🐼'];
const blockBreite = (n) => (n === 6 ? 3 : 2);

const speicherEinheiten = new Map();

// Alle Zeilen, Spalten und Blöcke als Listen von Feldnummern.
export function einheiten(n) {
  if (speicherEinheiten.has(n)) return speicherEinheiten.get(n);
  const liste = [];
  for (let z = 0; z < n; z++) liste.push(Array.from({ length: n }, (_, s) => z * n + s));
  for (let s = 0; s < n; s++) liste.push(Array.from({ length: n }, (_, z) => z * n + s));
  const b = blockBreite(n), h = 2;
  for (let bz = 0; bz < n; bz += h) for (let bs = 0; bs < n; bs += b) {
    const block = [];
    for (let z = bz; z < bz + h; z++) for (let s = bs; s < bs + b; s++) block.push(z * n + s);
    liste.push(block);
  }
  speicherEinheiten.set(n, liste);
  return liste;
}

const nachbarnSpeicher = new Map();
function nachbarn(n) {
  if (nachbarnSpeicher.has(n)) return nachbarnSpeicher.get(n);
  const liste = Array.from({ length: n * n }, () => new Set());
  for (const e of einheiten(n)) for (const a of e) for (const b of e) if (a !== b) liste[a].add(b);
  const fertig = liste.map(s => [...s]);
  nachbarnSpeicher.set(n, fertig);
  return fertig;
}

const passt = (feld, i, wert, nb) => nb[i].every(j => feld[j] !== wert);

// Zählt die Lösungen, hört bei grenze auf. Widersprüchliche Vorgaben ergeben 0.
export function zaehleLoesungen(vorgabe, n = 4, grenze = 2) {
  const nb = nachbarn(n), feld = [...vorgabe];
  for (let i = 0; i < feld.length; i++) {
    if (feld[i] !== null && !passt(feld, i, feld[i], nb)) return 0;
  }
  let gefunden = 0;
  const suche = () => {
    const i = feld.indexOf(null);
    if (i === -1) { gefunden++; return; }
    for (let wert = 0; wert < n && gefunden < grenze; wert++) {
      if (!passt(feld, i, wert, nb)) continue;
      feld[i] = wert;
      suche();
      feld[i] = null;
    }
  };
  suche();
  return gefunden;
}

function volleLoesung(n, zufall) {
  const nb = nachbarn(n), feld = Array(n * n).fill(null);
  const fuelle = (i) => {
    if (i === feld.length) return true;
    for (const wert of zufall.mische([...Array(n).keys()])) {
      if (!passt(feld, i, wert, nb)) continue;
      feld[i] = wert;
      if (fuelle(i + 1)) return true;
      feld[i] = null;
    }
    return false;
  };
  fuelle(0);
  return feld;
}

function neueAufgabe(stufe, zufall) {
  const n = stufe >= 5 ? 6 : 4, ziel = LUECKEN[stufe - 1];
  let beste = null;
  for (let versuch = 0; ; versuch++) {
    const loesung = volleLoesung(n, zufall);
    const vorgabe = [...loesung];
    let luecken = 0;
    for (const i of zufall.mische(loesung.map((_, k) => k))) {
      if (luecken === ziel) break;
      vorgabe[i] = null;
      if (zaehleLoesungen(vorgabe, n) === 1) luecken++; else vorgabe[i] = loesung[i];
    }
    if (!beste || luecken > beste.luecken) beste = { loesung, vorgabe, luecken };
    if (luecken === ziel || versuch + 1 >= VERSUCHE) {
      return {
        groesse: n, symbole: zufall.stichprobe(BILDER, n), loesung: beste.loesung, vorgabe: beste.vorgabe,
        ansage: 'In jeder Reihe und in jedem Kästchen darf jedes Tier nur einmal vorkommen. Fülle die leeren Felder.',
      };
    }
  }
}

function zeige(aufgabe, flaeche, runde) {
  const n = aufgabe.groesse, b = blockBreite(n);
  const offen = new Set();
  let gewaehlt = -1;
  let ruheBis = 0; // kurz nach einem Treffer zählt ein zweiter Tipp auf denselben Knopf nicht

  const zellen = aufgabe.vorgabe.map((wert, i) => {
    const z = el(wert === null ? 'button' : 'div', 'zelle');
    if ((i % n) % b === b - 1 && i % n !== n - 1) z.classList.add('blockrechts');
    if (Math.floor(i / n) % 2 === 1 && Math.floor(i / n) !== n - 1) z.classList.add('blockunten');
    if (wert === null) {
      offen.add(i);
      z.type = 'button';
      z.classList.add('leer');
      z.addEventListener('click', () => { if (offen.has(i)) waehle(i); });
    } else {
      z.append(bild(aufgabe.symbole[wert]));
    }
    return z;
  });

  function waehle(i) {
    gewaehlt = i;
    zellen.forEach((z, k) => z.classList.toggle('gewaehlt', k === i));
  }

  const knoepfe = aufgabe.symbole.map((symbol, wert) => {
    const k = el('button', 'karte symbolknopf', bild(symbol));
    k.type = 'button';
    k.addEventListener('click', () => {
      if (gewaehlt === -1 || performance.now() < ruheBis) return;
      if (aufgabe.loesung[gewaehlt] !== wert) { runde.fehler(k); return; }
      ruheBis = performance.now() + 450;
      const z = zellen[gewaehlt];
      z.append(bild(symbol));
      z.classList.remove('leer', 'gewaehlt');
      z.classList.add('gesetzt');
      offen.delete(gewaehlt);
      if (offen.size === 0) { gewaehlt = -1; runde.richtig(); return; }
      runde.teilRichtig(z);
      waehle([...offen][0]);
    });
    return k;
  });

  const gitter = el('div', `sudokugitter g${n}`, zellen);
  flaeche.append(el('div', 'sudokufeld', [gitter, el('div', `symbolleiste g${n}`, knoepfe)]));
  waehle([...offen][0]);
  runde.hand(knoepfe[aufgabe.loesung[gewaehlt]], 'tippen');

  return { hilfe: () => { if (gewaehlt !== -1) blinke(knoepfe[aufgabe.loesung[gewaehlt]]); } };
}

export default { id: 'sudoku', symbol: '🔲', farbe: '#ff8fb8', neueAufgabe, zeige };
