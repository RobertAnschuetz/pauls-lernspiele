// Spiel 20: Nachfahren. Linien, Figuren, Ziffern und Buchstaben mit dem Finger schreiben.
import { el } from '../kern/dom.js';
import { zahlwort, WIE } from '../kern/sprechen.js';
import { LINIEN, FORMEN_SPUR, ZIFFERN, BUCHSTABEN_FORM, punkteVon, BREITE, HOEHE } from '../kern/glyphen.js';

const RAND = 10;
const SAETZE = { linie: LINIEN, form: FORMEN_SPUR, ziffer: ZIFFERN, buchstabe: BUCHSTABEN_FORM };
const ARTEN = [['linie'], ['form'], ['ziffer'], ['buchstabe'], ['ziffer', 'buchstabe'],
  ['ziffer', 'buchstabe'], ['zahl'], ['ziffer', 'buchstabe'], ['wort'], ['wort']];
// Kurze Wörter, die ein Vorschulkind kennt. Geschrieben wird in Großbuchstaben.
const WOERTER = ['Paul', 'Mama', 'Papa', 'Oma', 'Opa'];
const STRENG = [5, 6, 7]; // Absetzen mitten im Strich heißt: Der Strich beginnt von vorn.
const BLASS = [8, 10]; // Die Vorlage verschwindet nach kurzer Zeit: aus dem Kopf schreiben.
const RADIUS = [10, 10, 14, 14, 11, 9, 11, 14, 12, 14];

// Rückt in der Punktfolge vor, solange der nächste Punkt in Reichweite des Fingers liegt.
export function spurSchritt(punkte, index, finger, radius) {
  let i = index;
  while (i < punkte.length && Math.hypot(punkte[i][0] - finger[0], punkte[i][1] - finger[1]) <= radius) i++;
  return i;
}

// Bildschirmpunkt → Punkt im Feld. Das Feld sitzt mittig im Bild, egal welche Form das Bild hat.
export function punktBei(rechteck, x, y, breite = BREITE) {
  const b = breite + 2 * RAND, h = HOEHE + 2 * RAND;
  const einheit = Math.min(rechteck.width / b, rechteck.height / h);
  const links = rechteck.left + (rechteck.width - b * einheit) / 2;
  const oben = rechteck.top + (rechteck.height - h * einheit) / 2;
  return [(x - links) / einheit - RAND, (y - oben) / einheit - RAND];
}

function neueAufgabe(stufe, zufall) {
  const art = zufall.wahl(ARTEN[stufe - 1]);
  const name = art === 'zahl' ? String(zufall.ganz(10, 20)) : art === 'wort' ? zufall.wahl(WOERTER)
    : zufall.wahl(Object.keys(SAETZE[art]));
  // Zahlen und Wörter bestehen aus mehreren Zeichen nebeneinander; jedes Zeichen ist ein Feld breit.
  const zeichen = art === 'zahl' ? [...name].map(z => ZIFFERN[z]) : art === 'wort' ? [...name.toUpperCase()].map(b => BUCHSTABEN_FORM[b])
    : [SAETZE[art][name]];
  const striche = zeichen.flatMap((pfade, nr) => pfade.map(pfad =>
    punkteVon(pfad, 6).map(([x, y]) => [Math.round((x + nr * BREITE) * 10) / 10, Math.round(y * 10) / 10])));
  const streng = STRENG.includes(stufe), blass = BLASS.includes(stufe);
  let ansage = 'Fahre die Linie mit dem Finger nach. Folge dem grünen Punkt.';
  if (art === 'ziffer') ansage = `Das ist die ${zahlwort(Number(name))}. Schreibe sie mit dem Finger nach.`;
  if (art === 'buchstabe') ansage = `Das ist ein ${name} wie ${WIE[name]}. Schreibe es mit dem Finger nach.`;
  if (art === 'zahl') ansage = `Das ist die ${zahlwort(Number(name))}. Schreibe sie mit dem Finger nach.`;
  if (art === 'wort') ansage = `Das ist das Wort ${name}. Schreibe es mit dem Finger nach.`;
  if (streng) ansage += ' Setze den Finger bei jedem Strich erst am Ende ab.';
  if (blass) ansage += ' Schau gut hin: Die Linie verschwindet gleich. Dann schreibst du aus dem Kopf.';
  // In den ersten Stufen muss der Finger näher an der Linie bleiben: Abkürzen geht nicht mehr.
  return { art, name, striche, streng, blass, breite: zeichen.length * BREITE, radius: RADIUS[stufe - 1], ansage };
}

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, eigenschaften = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(eigenschaften)) e.setAttribute(k, v);
  return e;
};
const alsPunkte = (p) => p.map(q => q.join(',')).join(' ');

function zeige(aufgabe, flaeche, runde) {
  const radius = aufgabe.radius, breite = aufgabe.breite ?? BREITE;
  const bildflaeche = svg('svg', { viewBox: `${-RAND} ${-RAND} ${breite + 2 * RAND} ${HOEHE + 2 * RAND}`, class: `spurbild${aufgabe.blass ? ' blass' : ''}` });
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
    // Ohne Vorlage zeigt der grüne Punkt nur, wo der Strich beginnt. Er läuft nicht voraus.
    if (aufgabe.blass && !geschafft) punkt.setAttribute('visibility', index > 0 ? 'hidden' : 'visible');
  }

  function folge(e) {
    if (geschafft) return;
    const s = aufgabe.striche[strich];
    index = spurSchritt(s, index, punktBei(bildflaeche.getBoundingClientRect(), e.clientX, e.clientY, breite), radius);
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
      else if (aufgabe.blass && !geschafft) male();
    });
  }

  flaeche.append(el('div', 'spurfeld', bildflaeche));
  male();

  let laeuft = null;
  return {
    hilfe() {
      // Ein Punkt läuft den Strich vor, der gerade dran ist. Die verschwundene Vorlage kommt kurz zurück.
      clearInterval(laeuft);
      if (aufgabe.blass) { bildflaeche.classList.add('zeigen'); setTimeout(() => bildflaeche.classList.remove('zeigen'), 2600); }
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

export default {
  id: 'nachfahren', symbol: '✏️', farbe: '#f7c948', neueAufgabe, zeige,
  // Das Glas zeigt Form und Strichfolge; die Hand übt erst mit dem Stift richtig.
  nachRunde: 'Schreibe jetzt eines davon mit dem Stift auf Papier.',
};
