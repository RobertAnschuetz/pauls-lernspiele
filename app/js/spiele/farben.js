// Spiel 12: Farben. Gleiche Farbe finden, Farben mischen, Mischungen erraten.
import { el } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { FARBEN } from '../kern/formen.js';

// [Farbe, Farbe, Ergebnis] – die ersten drei sind die Grundmischungen.
export const MISCHUNGEN = [
  ['rot', 'gelb', 'orange'], ['blau', 'gelb', 'gruen'], ['rot', 'blau', 'lila'],
  ['rot', 'weiss', 'rosa'], ['blau', 'weiss', 'hellblau'], ['schwarz', 'weiss', 'grau'],
];
const WORT = {
  rot: 'Rot', gelb: 'Gelb', blau: 'Blau', gruen: 'Grün', orange: 'Orange', lila: 'Lila',
  rosa: 'Rosa', hellblau: 'Hellblau', grau: 'Grau', weiss: 'Weiß', schwarz: 'Schwarz', braun: 'Braun',
};
const BUNT = ['rot', 'gelb', 'blau', 'gruen', 'orange', 'lila', 'rosa', 'braun'];

export function mische(a, b) {
  const m = MISCHUNGEN.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return m ? m[2] : null;
}

function gleich(zufall) {
  const auswahl = zufall.stichprobe(BUNT, 4);
  const richtig = zufall.ganz(0, 3);
  return { art: 'gleich', farbe: auswahl[richtig], auswahl, richtig, ansage: 'Welcher Topf hat dieselbe Farbe? Tippe ihn an.' };
}

function mischen(zufall, nurGrund) {
  const [x, y, ergebnis] = zufall.wahl(nurGrund ? MISCHUNGEN.slice(0, 3) : MISCHUNGEN);
  const [a, b] = zufall.zahl() < 0.5 ? [x, y] : [y, x];
  const andere = zufall.stichprobe(Object.keys(WORT).filter(f => f !== ergebnis && f !== 'weiss' && f !== 'schwarz'), nurGrund ? 2 : 3);
  const richtig = zufall.ganz(0, andere.length);
  andere.splice(richtig, 0, ergebnis);
  return { art: 'mischen', a, b, auswahl: andere, richtig, ansage: `${WORT[a]} und ${WORT[b]}. Welche Farbe wird daraus?` };
}

function rueckwaerts(zufall, anzahl) {
  const [m, ...rest] = zufall.mische(MISCHUNGEN);
  const paare = rest.slice(0, anzahl - 1).map(([x, y]) => [x, y]);
  const richtig = zufall.ganz(0, paare.length);
  paare.splice(richtig, 0, [m[0], m[1]]);
  return { art: 'rueckwaerts', ziel: m[2], auswahl: paare, richtig, ansage: `Welche zwei Farben ergeben zusammen ${WORT[m[2]]}?` };
}

function neueAufgabe(stufe, zufall) {
  if (stufe === 1) return gleich(zufall);
  if (stufe === 2) return mischen(zufall, true);
  if (stufe === 3) return mischen(zufall, false);
  if (stufe === 4) return zufall.zahl() < 0.5 ? mischen(zufall, false) : rueckwaerts(zufall, 3);
  return rueckwaerts(zufall, 4);
}

const topf = (farbe, klasse = '') => {
  const t = el('span', `topf ${klasse}`);
  if (farbe) t.style.setProperty('--farbe', FARBEN[farbe]); else t.classList.add('leer');
  return t;
};
const zeichen = (text) => el('span', 'rechenzeichen', text);

function zeige(aufgabe, flaeche, runde) {
  let oben, knoepfe;
  const pruefe = (k, i, danach) => k.addEventListener('click', () => {
    if (i !== aufgabe.richtig) { runde.fehler(k); return; }
    k.classList.add('gefunden');
    danach?.();
    runde.richtig();
  });

  if (aufgabe.art === 'rueckwaerts') {
    oben = el('div', 'rechnung', [topf(null, 'klein'), zeichen('+'), topf(null, 'klein'), zeichen('='), topf(aufgabe.ziel, 'gross')]);
    knoepfe = aufgabe.auswahl.map(([a, b], i) => {
      const k = el('button', 'karte paartopf', [topf(a, 'klein'), zeichen('+'), topf(b, 'klein')]);
      k.type = 'button';
      pruefe(k, i, () => {
        oben.children[0].replaceWith(topf(a, 'klein'));
        oben.children[2].replaceWith(topf(b, 'klein'));
      });
      return k;
    });
  } else {
    const ergebnis = topf(null, 'gross');
    oben = aufgabe.art === 'gleich'
      ? topf(aufgabe.farbe, 'gross')
      : el('div', 'rechnung', [topf(aufgabe.a), zeichen('+'), topf(aufgabe.b), zeichen('='), ergebnis]);
    knoepfe = aufgabe.auswahl.map((farbe, i) => {
      const k = el('button', 'karte topfkarte', topf(farbe));
      k.type = 'button';
      pruefe(k, i, () => { ergebnis.style.setProperty('--farbe', FARBEN[farbe]); ergebnis.classList.remove('leer'); });
      return k;
    });
  }

  flaeche.append(el('div', 'spalte', [oben, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  runde.hand(knoepfe[aufgabe.richtig], 'tippen');
  return { hilfe: () => blinke(knoepfe[aufgabe.richtig]) };
}

export default { id: 'farben', symbol: '🎨', farbe: '#f58fd0', neueAufgabe, zeige };
