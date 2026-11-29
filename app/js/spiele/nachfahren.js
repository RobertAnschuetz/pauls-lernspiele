// Spiel 20: Nachfahren. Linien, Figuren, Ziffern und Buchstaben mit dem Finger schreiben.
import { el } from '../kern/dom.js';
import { LINIEN, FORMEN_SPUR, ZIFFERN, BUCHSTABEN_FORM, punkteVon, BREITE, HOEHE } from '../kern/glyphen.js';

const RAND = 10;
const ZAHLWORT = ['Null', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun'];
const WIE = {
  A: 'Apfel', B: 'Ball', C: 'Clown', D: 'Dino', E: 'Ente', F: 'Fisch', G: 'Giraffe', H: 'Haus', I: 'Igel', J: 'Jacke',
  K: 'Katze', L: 'Löwe', M: 'Maus', N: 'Nase', O: 'Ohr', P: 'Pizza', Q: 'Quark', R: 'Rakete', S: 'Sonne', T: 'Tiger',
  U: 'Uhr', V: 'Vogel', W: 'Wal', X: 'Xylofon', Y: 'Yak', Z: 'Zebra',
};
const SAETZE = { linie: LINIEN, form: FORMEN_SPUR, ziffer: ZIFFERN, buchstabe: BUCHSTABEN_FORM };
const ARTEN = [['linie'], ['form'], ['ziffer'], ['buchstabe'], ['ziffer', 'buchstabe']];

// Rückt in der Punktfolge vor, solange der nächste Punkt in Reichweite des Fingers liegt.
export function spurSchritt(punkte, index, finger, radius) {
  let i = index;
  while (i < punkte.length && Math.hypot(punkte[i][0] - finger[0], punkte[i][1] - finger[1]) <= radius) i++;
  return i;
}

// Bildschirmpunkt → Punkt im Feld. Das Feld sitzt mittig im Bild, egal welche Form das Bild hat.
export function punktBei(rechteck, x, y) {
  const b = BREITE + 2 * RAND, h = HOEHE + 2 * RAND;
  const einheit = Math.min(rechteck.width / b, rechteck.height / h);
  const links = rechteck.left + (rechteck.width - b * einheit) / 2;
  const oben = rechteck.top + (rechteck.height - h * einheit) / 2;
  return [(x - links) / einheit - RAND, (y - oben) / einheit - RAND];
}

function neueAufgabe(stufe, zufall) {
  const art = zufall.wahl(ARTEN[stufe - 1]);
  const name = zufall.wahl(Object.keys(SAETZE[art]));
  const striche = SAETZE[art][name].map(pfad => punkteVon(pfad, 6).map(p => p.map(z => Math.round(z * 10) / 10)));
  const streng = stufe === 5;
  let ansage = 'Fahre die Linie mit dem Finger nach. Folge dem grünen Punkt.';
  if (art === 'ziffer') ansage = `Das ist die ${ZAHLWORT[Number(name)]}. Schreibe sie mit dem Finger nach.`;
  if (art === 'buchstabe') ansage = `Das ist ein ${name} wie ${WIE[name]}. Schreibe es mit dem Finger nach.`;
  if (streng) ansage += ' Setze den Finger bei jedem Strich erst am Ende ab.';
  return { art, name, striche, streng, ansage };
}

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, eigenschaften = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(eigenschaften)) e.setAttribute(k, v);
  return e;
};
const alsPunkte = (p) => p.map(q => q.join(',')).join(' ');

function zeige(aufgabe, flaeche, runde) {
  const radius = aufgabe.streng ? 11 : 14;
  const bildflaeche = svg('svg', { viewBox: `${-RAND} ${-RAND} ${BREITE + 2 * RAND} ${HOEHE + 2 * RAND}`, class: 'spurbild' });
  const vorlage = aufgabe.striche.map(s => svg('polyline', { points: alsPunkte(s), class: 'spurvorlage' }));
  const fertig = aufgabe.striche.map(() => svg('polyline', { class: 'spurfarbe' }));
  const punkt = svg('circle', { r: 6, class: 'spurpunkt' });
  const helfer = svg('circle', { r: 5, class: 'spurhelfer', visibility: 'hidden' });
  bildflaeche.append(...vorlage, ...fertig, punkt, helfer);

  let strich = 0, index = 0, finger = null, geschafft = false;

  function male() {
    const s = aufgabe.striche[strich];
    fertig[strich]?.setAttribute('points', alsPunkte(s.slice(0, Math.max(index, 1))));
    vorlage.forEach((v, i) => v.classList.toggle('dran', i === strich));
    const ziel = s[Math.min(index, s.length - 1)];
    punkt.setAttribute('cx', ziel[0]);
    punkt.setAttribute('cy', ziel[1]);
  }

  function folge(e) {
    if (geschafft) return;
    const s = aufgabe.striche[strich];
    index = spurSchritt(s, index, punktBei(bildflaeche.getBoundingClientRect(), e.clientX, e.clientY), radius);
    if (index >= s.length) {
      fertig[strich].setAttribute('points', alsPunkte(s));
      if (strich === aufgabe.striche.length - 1) {
        geschafft = true;
        punkt.setAttribute('visibility', 'hidden');
        runde.richtig();
        return;
      }
      strich++; index = 0; finger = null;
      runde.teilRichtig(bildflaeche);
    }
    male();
  }

  bildflaeche.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    try { bildflaeche.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    folge(e);
  });
  bildflaeche.addEventListener('pointermove', (e) => { if (e.pointerId === finger) folge(e); });
  for (const ereignis of ['pointerup', 'pointercancel']) {
    bildflaeche.addEventListener(ereignis, (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      // Im strengen Modus beginnt ein abgebrochener Strich von vorn.
      if (aufgabe.streng && !geschafft && index > 0) { index = 0; male(); }
    });
  }

  flaeche.append(el('div', 'spurfeld', bildflaeche));
  male();

  let laeuft = null;
  return {
    hilfe() {
      // Ein Punkt läuft den Strich vor, der gerade dran ist.
      clearInterval(laeuft);
      const s = aufgabe.striche[strich];
      let i = index;
      const erster = s[Math.min(i, s.length - 1)];
      helfer.setAttribute('cx', erster[0]);
      helfer.setAttribute('cy', erster[1]);
      helfer.setAttribute('visibility', 'visible');
      laeuft = setInterval(() => {
        if (!bildflaeche.isConnected || i >= s.length) { clearInterval(laeuft); helfer.setAttribute('visibility', 'hidden'); return; }
        helfer.setAttribute('cx', s[i][0]);
        helfer.setAttribute('cy', s[i][1]);
        i++;
      }, 55);
    },
  };
}

export default { id: 'nachfahren', symbol: '✏️', farbe: '#f7c948', neueAufgabe, zeige };
