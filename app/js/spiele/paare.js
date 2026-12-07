// Spiel 9: Was gehört zusammen? Paare mit einer Linie verbinden.
import { PAAR_THEMEN } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

const ANZAHL = [3, 4, 5, 6, 6, 7, 8, 6, 6, 7];
const OHNE_PARTNER = [0, 0, 0, 0, 0, 0, 0, 1, 2, 2]; // so viele Bilder rechts gehören zu niemandem
const ALLE_PAARE = Object.values(PAAR_THEMEN).flatMap(t => t.paare);

function neueAufgabe(stufe, zufall) {
  const n = ANZAHL[stufe - 1];
  const thema = stufe >= 5 ? 'gemischt' : zufall.wahl(Object.keys(PAAR_THEMEN));
  const gezogen = zufall.stichprobe(thema === 'gemischt' ? ALLE_PAARE : PAAR_THEMEN[thema].paare, n + OHNE_PARTNER[stufe - 1]);
  const paare = gezogen.slice(0, n);
  // Rechts stehen alle Partner und dazu die Bilder ohne Partner (Nummern ab n).
  const reihe = [...Array(gezogen.length).keys()];
  let ordnung = zufall.mische(reihe); // ordnung[k] = welches Bild rechts an Stelle k steht
  while (ordnung.every((p, i) => p === i)) ordnung = zufall.mische(reihe);
  return {
    thema,
    links: paare.map(p => p[0]),
    rechts: ordnung.map(i => gezogen[i][1]),
    partner: paare.map((_, i) => ordnung.indexOf(i)),
    ansage: thema === 'gemischt' ? 'Was gehört zusammen? Verbinde.' : PAAR_THEMEN[thema].ansage,
  };
}

function zeige(aufgabe, flaeche, runde) {
  const NS = 'http://www.w3.org/2000/svg';
  const linien = document.createElementNS(NS, 'svg');
  linien.setAttribute('class', 'paarlinien');
  const feld = el('div', 'paarfeld');
  const offen = new Set(aufgabe.links.map((_, i) => i));
  const fertig = []; // [links, rechts]
  let gewaehlt = -1;
  let zug = null; // { finger, x, y }

  const karte = (emoji) => { const k = el('button', 'karte paarkarte', bild(emoji)); k.type = 'button'; return k; };
  const links = aufgabe.links.map(karte), rechts = aufgabe.rechts.map(karte);

  const rand = (k, seite) => {
    const r = k.getBoundingClientRect(), f = feld.getBoundingClientRect();
    return [(seite === 'rechts' ? r.right : r.left) - f.left, r.top + r.height / 2 - f.top];
  };
  const strich = (x1, y1, x2, y2, klasse) => {
    const l = document.createElementNS(NS, 'line');
    for (const [k, v] of Object.entries({ x1, y1, x2, y2, class: klasse })) l.setAttribute(k, v);
    return l;
  };
  function male() {
    const teile = fertig.map(([l, r]) => strich(...rand(links[l], 'rechts'), ...rand(rechts[r], 'links'), 'paarlinie fest'));
    if (zug && gewaehlt !== -1) {
      const f = feld.getBoundingClientRect();
      teile.push(strich(...rand(links[gewaehlt], 'rechts'), zug.x - f.left, zug.y - f.top, 'paarlinie'));
    }
    linien.replaceChildren(...teile);
  }

  function waehle(i) {
    gewaehlt = i;
    links.forEach((k, n) => k.classList.toggle('gewaehlt', n === i));
  }

  function pruefe(r) {
    if (gewaehlt === -1 || fertig.some(p => p[1] === r)) return;
    const l = gewaehlt;
    waehle(-1);
    if (aufgabe.partner[l] !== r) { runde.fehler(rechts[r]); return; }
    offen.delete(l);
    fertig.push([l, r]);
    links[l].classList.add('gefunden');
    rechts[r].classList.add('gefunden');
    male();
    if (offen.size === 0) runde.richtig(); else runde.teilRichtig(rechts[r]);
  }

  links.forEach((k, i) => {
    k.addEventListener('pointerdown', (e) => {
      if (!offen.has(i) || zug) return;
      waehle(i);
      zug = { finger: e.pointerId, x: e.clientX, y: e.clientY };
      try { k.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    });
    k.addEventListener('pointermove', (e) => {
      if (!zug || e.pointerId !== zug.finger) return;
      zug.x = e.clientX; zug.y = e.clientY;
      male();
    });
    k.addEventListener('pointerup', (e) => {
      if (!zug || e.pointerId !== zug.finger) return;
      zug = null;
      const r = rechts.findIndex((ziel) => {
        const b = ziel.getBoundingClientRect();
        return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
      });
      if (r !== -1) pruefe(r); // sonst bleibt die Karte gewählt: danach rechts antippen geht auch
      male();
    });
    k.addEventListener('pointercancel', () => { zug = null; waehle(-1); male(); });
  });
  rechts.forEach((k, r) => k.addEventListener('click', () => pruefe(r)));

  feld.style.setProperty('--n', rechts.length);
  feld.append(el('div', 'paarspalte', links), el('div', 'paarspalte', rechts), linien);
  flaeche.append(feld);

  // Nach dem Drehen des Geräts die Linien neu einmessen.
  const neuMessen = () => { if (feld.isConnected) male(); else removeEventListener('resize', neuMessen); };
  addEventListener('resize', neuMessen);

  const erstes = () => offen.values().next().value;
  runde.hand(links[0], 'ziehen', rechts[aufgabe.partner[0]]);

  return {
    hilfe() {
      const l = erstes();
      if (l === undefined) return;
      blinke(links[l]);
      blinke(rechts[aufgabe.partner[l]]);
    },
  };
}

export default { id: 'paare', symbol: '🤝', farbe: '#ffa26b', neueAufgabe, zeige };
