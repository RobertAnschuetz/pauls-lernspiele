// Spiel 12: Farben. Gleiche Farbe finden, Farben mischen, Mischungen erraten.
import { el } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { FARBEN } from '../kern/formen.js';

// [Farbe, Farbe, Ergebnis] – die ersten drei sind die Grundmischungen.
export const MISCHUNGEN = [
  ['rot', 'gelb', 'orange'], ['blau', 'gelb', 'gruen'], ['rot', 'blau', 'lila'],
  ['rot', 'weiss', 'rosa'], ['blau', 'weiss', 'hellblau'], ['schwarz', 'weiss', 'grau'],
];
// Schwerere Mischungen ab Stufe 9: heller mit Weiß, dunkler mit Schwarz, dazu Braun.
export const MISCHUNGEN_SCHWER = [
  ['rot', 'schwarz', 'dunkelrot'], ['blau', 'schwarz', 'dunkelblau'], ['gruen', 'schwarz', 'dunkelgruen'],
  ['gruen', 'weiss', 'hellgruen'], ['rot', 'gruen', 'braun'],
];
const ALLE_MISCHUNGEN = [...MISCHUNGEN, ...MISCHUNGEN_SCHWER];
const WORT = {
  dunkelrot: 'Dunkelrot', dunkelblau: 'Dunkelblau', dunkelgruen: 'Dunkelgrün', hellgruen: 'Hellgrün',
  rot: 'Rot', gelb: 'Gelb', blau: 'Blau', gruen: 'Grün', orange: 'Orange', lila: 'Lila',
  rosa: 'Rosa', hellblau: 'Hellblau', grau: 'Grau', weiss: 'Weiß', schwarz: 'Schwarz', braun: 'Braun',
};
const BUNT = ['rot', 'gelb', 'blau', 'gruen', 'orange', 'lila', 'rosa', 'braun'];

export function mische(a, b) {
  const m = ALLE_MISCHUNGEN.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return m ? m[2] : null;
}

function gleich(zufall) {
  const auswahl = zufall.stichprobe(BUNT, 4);
  const richtig = zufall.ganz(0, 3);
  return { art: 'gleich', farbe: auswahl[richtig], auswahl, richtig, ansage: 'Welcher Topf hat dieselbe Farbe? Tippe ihn an.' };
}

// Wie weit liegen zwei Farben auseinander? (Abstand der Farbwerte)
const werte = (farbe) => [1, 3, 5].map(i => parseInt(FARBEN[farbe].slice(i, i + 2), 16));
const abstand = (a, b) => Math.hypot(...werte(a).map((w, i) => w - werte(b)[i]));
const TOENE = Object.keys(WORT).filter(f => f !== 'weiss' && f !== 'schwarz');
// Die Farben, die einer Farbe am ähnlichsten sehen.
const aehnlichste = (farbe, anzahl) => TOENE.filter(f => f !== farbe).sort((a, b) => abstand(a, farbe) - abstand(b, farbe)).slice(0, anzahl);

// Dieselbe Farbe finden, aber unter lauter ähnlichen Tönen (Rot neben Dunkelrot, Rosa und Orange).
function gleichAehnlich(zufall) {
  const farbe = zufall.wahl(TOENE);
  const auswahl = zufall.mische([farbe, ...aehnlichste(farbe, 5)]);
  return { art: 'gleich', farbe, auswahl, richtig: auswahl.indexOf(farbe), ansage: 'Welcher Topf hat genau dieselbe Farbe? Schau genau hin.' };
}

// Alle Mischungen, auch hell und dunkel. Falsch sind die Farben, die dem Ergebnis am ähnlichsten sehen.
function mischenSchwer(zufall) {
  const [x, y, ergebnis] = zufall.wahl(ALLE_MISCHUNGEN);
  const [a, b] = zufall.zahl() < 0.5 ? [x, y] : [y, x];
  const auswahl = zufall.mische([ergebnis, ...aehnlichste(ergebnis, 6).filter(f => f !== a && f !== b).slice(0, 4)]);
  return { art: 'mischen', a, b, auswahl, richtig: auswahl.indexOf(ergebnis), ansage: `${WORT[a]} und ${WORT[b]}. Welche Farbe wird daraus?` };
}

function mischen(zufall, nurGrund) {
  const [x, y, ergebnis] = zufall.wahl(nurGrund ? MISCHUNGEN.slice(0, 3) : MISCHUNGEN);
  const [a, b] = zufall.zahl() < 0.5 ? [x, y] : [y, x];
  const andere = zufall.stichprobe(Object.keys(WORT).filter(f => f !== ergebnis && f !== 'weiss' && f !== 'schwarz'), nurGrund ? 2 : 3);
  const richtig = zufall.ganz(0, andere.length);
  andere.splice(richtig, 0, ergebnis);
  return { art: 'mischen', a, b, auswahl: andere, richtig, ansage: `${WORT[a]} und ${WORT[b]}. Welche Farbe wird daraus?` };
}

function rueckwaerts(zufall, anzahl, mischungen = MISCHUNGEN) {
  const [m, ...rest] = zufall.mische(mischungen);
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
  if (stufe === 5) return rueckwaerts(zufall, 4);
  if (stufe === 6) return rueckwaerts(zufall, 5);
  if (stufe === 7) return rueckwaerts(zufall, 6);
  if (stufe === 8) return gleichAehnlich(zufall);
  if (stufe === 9) return mischenSchwer(zufall);
  return rueckwaerts(zufall, 6, ALLE_MISCHUNGEN);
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
