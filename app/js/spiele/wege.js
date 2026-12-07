// Spiel 7: Verschlungene Wege. Wohin führt die Linie?
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

const LINIEN = [3, 4, 5, 6, 6, 7, 7, 8, 8, 8];
const PUNKTE = [5, 5, 5, 5, 6, 6, 7, 6, 7, 7]; // mehr Stützpunkte = mehr Schlingen
const RUECKWAERTS_AB = 10; // ab hier wackelt das Ziel, und das Tier ist gesucht
const TIERE = ['🐶', '🐱', '🐭', '🐰', '🐸', '🐻', '🦊', '🐷', '🐔', '🐢'];
const ZIELE = ['🏠', '🌳', '⛺', '🏰', '🛖', '🏝️', '⛰️', '🚪'];
const ABSTAND = 0.06;
const LINIENFARBEN = ['#f2545b', '#3d8bfd', '#3fbf7f', '#ff9838', '#9b6dff', '#2e2e2e'];

function neueAufgabe(stufe, zufall) {
  const n = LINIEN[stufe - 1];
  const frage = zufall.ganz(0, n - 1);
  const reihe = [...Array(n).keys()];
  let ziel = zufall.mische(reihe);
  while (ziel[frage] === frage) ziel = zufall.mische(reihe);

  const punkte = PUNKTE[stufe - 1];
  const x = (i) => (i + 0.5) / n;
  const ziehe = () => reihe.map((i) => {
    const linie = [[x(i), 0]];
    for (let k = 1; k < punkte - 1; k++) {
      const t = k / (punkte - 1);
      const gerade = x(i) + (x(ziel[i]) - x(i)) * t;
      const schlenker = (zufall.zahl() - 0.5) * 0.5;
      linie.push([Math.min(0.94, Math.max(0.06, gerade + schlenker)), t]);
    }
    linie.push([x(ziel[i]), 1]);
    return linie;
  });
  // Zwei Linien dürfen nicht über ein ganzes Stück fast aufeinander liegen,
  // sonst kann man ihnen mit den Augen nicht folgen.
  const verklebt = (l) => l.some((p, i) => l.some((q, j) => j > i &&
    p.some((_, k) => k + 1 < p.length && Math.abs(p[k][0] - q[k][0]) < ABSTAND && Math.abs(p[k + 1][0] - q[k + 1][0]) < ABSTAND)));
  let linien = ziehe();
  for (let versuch = 0; verklebt(linien) && versuch < 300; versuch++) linien = ziehe();
  const rueckwaerts = stufe >= RUECKWAERTS_AB;

  return {
    oben: zufall.stichprobe(TIERE, n), unten: zufall.stichprobe(ZIELE, n), ziel, linien, frage,
    bunt: stufe <= 2, rueckwaerts,
    ansage: rueckwaerts
      ? 'Unten wackelt ein Bild. Welches Tier kommt dort an? Folge der Linie mit den Augen und tippe das Tier an.'
      : 'Ein Tier wackelt. Wohin führt sein Weg? Folge der Linie mit den Augen und tippe das Ziel an.',
  };
}

// Weiche Kurve durch alle Punkte (Catmull-Rom als Bézier).
function kurve(punkte, breite, hoehe) {
  const p = punkte.map(([x, y]) => [x * breite, y * hoehe]);
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c;
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return d;
}

function zeige(aufgabe, flaeche, runde) {
  const n = aufgabe.oben.length, B = 1000, H = 560;
  // Vorwärts wackelt oben das Tier und unten wird getippt. Rückwärts ist es umgekehrt.
  const rueck = aufgabe.rueckwaerts === true;
  const gefragt = rueck ? aufgabe.ziel[aufgabe.frage] : aufgabe.frage;
  const richtig = rueck ? aufgabe.frage : aufgabe.ziel[aufgabe.frage];
  const schild = (e, i) => {
    const t = el('div', 'wegtier', bild(e));
    if (i === gefragt) t.classList.add('gefragt');
    return t;
  };

  const NS = 'http://www.w3.org/2000/svg';
  const netz = document.createElementNS(NS, 'svg');
  netz.setAttribute('viewBox', `0 0 ${B} ${H}`);
  netz.setAttribute('preserveAspectRatio', 'none');
  netz.setAttribute('class', 'wegnetz');
  const pfade = aufgabe.linien.map((linie, i) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', kurve(linie, B, H));
    p.setAttribute('class', 'weglinie');
    if (aufgabe.bunt) p.style.stroke = LINIENFARBEN[i % LINIENFARBEN.length];
    return p;
  });
  // Die gefragte Linie zuletzt zeichnen, damit sie als Hilfe oben liegt.
  netz.append(...pfade.filter((_, i) => i !== aufgabe.frage), pfade[aufgabe.frage]);

  const taste = (e, i) => {
    const k = el('button', 'karte wegziel', bild(e));
    k.type = 'button';
    k.addEventListener('click', () => {
      if (i !== richtig) { runde.fehler(k); return; }
      k.classList.add('gefunden');
      pfade[aufgabe.frage].classList.add('geloest');
      runde.richtig();
    });
    return k;
  };
  const tiere = aufgabe.oben.map(rueck ? taste : schild);
  const unten = aufgabe.unten.map(rueck ? schild : taste);
  const ziele = rueck ? tiere : unten;

  const feld = el('div', n >= 7 ? 'wegfeld eng' : 'wegfeld', [el('div', 'wegzeile', tiere), netz, el('div', 'wegzeile', unten)]);
  feld.style.setProperty('--n', n);
  flaeche.append(feld);
  runde.hand(ziele[richtig], 'tippen');

  return {
    hilfe() {
      pfade[aufgabe.frage].classList.add('tipp');
      blinke(ziele[richtig]);
    },
  };
}

export default { id: 'wege', symbol: '〰️', farbe: '#c79bff', neueAufgabe, zeige };
