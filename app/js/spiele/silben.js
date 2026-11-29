// Spiel 15: Silben. Wörter klatschen und Silben zählen.
import { WOERTER as ALLE, SILBEN_UNKLAR } from '../kern/woerter.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { zahlKnopf } from '../kern/formen.js';
import { wortkarte, eineRichtige, alleRichtigen, aufzaehlung, nur } from '../kern/auswahl.js';

const WOERTER = ALLE.filter(w => !SILBEN_UNKLAR.includes(w.wort));
const mitSilben = (n) => WOERTER.filter(w => w.silben === n);
const ZAHLWORT = { 1: 'eine Silbe', 2: 'zwei Silben', 3: 'drei Silben' };

function zaehle(stufe, zufall) {
  const auswahl = [[1, 2], [1, 2, 3], [1, 2, 3, 4]][stufe - 1];
  const ziel = zufall.wahl(mitSilben(zufall.wahl(auswahl)));
  return {
    art: 'zaehle', ziel: nur(ziel), silben: ziel.silben, auswahl,
    ansage: `${ziel.wort}. Wie viele Silben hat ${ziel.wort}? Klatsche mit.`,
  };
}

function laenger(zufall) {
  const [a, b] = zufall.stichprobe([1, 2, 3, 4], 2);
  const links = zufall.wahl(mitSilben(a)), rechts = zufall.wahl(mitSilben(b));
  return {
    art: 'laenger', links: nur(links), rechts: nur(rechts), richtig: a > b ? 'links' : 'rechts',
    ansage: `${links.wort} oder ${rechts.wort}. Welches Wort hat mehr Silben? Klatsche beide.`,
  };
}

function alle(zufall) {
  const zahl = zufall.ganz(1, 3), anzahl = zufall.ganz(2, 3);
  const auswahl = zufall.mische([
    ...zufall.stichprobe(mitSilben(zahl), anzahl),
    ...zufall.stichprobe(WOERTER.filter(w => w.silben !== zahl), 5 - anzahl),
  ]);
  return {
    art: 'alle', zahl, auswahl: auswahl.map(nur),
    treffer: auswahl.map((w, i) => (w.silben === zahl ? i : -1)).filter(i => i >= 0),
    ansage: `Tippe alle Bilder an, die ${ZAHLWORT[zahl]} haben: ${aufzaehlung(auswahl.map(w => w.wort), 'und')}.`,
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 3) return zaehle(stufe, zufall);
  return stufe === 4 ? laenger(zufall) : alle(zufall);
}

function zeige(aufgabe, flaeche, runde) {
  if (aufgabe.art === 'zaehle') {
    const knoepfe = aufgabe.auswahl.map(n => zahlKnopf(n, true));
    flaeche.append(el('div', 'spalte', [el('div', 'vorbild', bild(aufgabe.ziel.emoji)), el('div', 'zahlenzeile', knoepfe)]));
    return { hilfe: eineRichtige(knoepfe, aufgabe.auswahl.indexOf(aufgabe.silben), runde) };
  }
  if (aufgabe.art === 'laenger') {
    const knoepfe = [aufgabe.links, aufgabe.rechts].map(w => wortkarte(w, 'grosskarte'));
    flaeche.append(el('div', 'kartenzeile n2', knoepfe));
    return { hilfe: eineRichtige(knoepfe, aufgabe.richtig === 'links' ? 0 : 1, runde) };
  }
  const marke = zahlKnopf(aufgabe.zahl, true);
  marke.disabled = true;
  marke.classList.add('marke');
  const knoepfe = aufgabe.auswahl.map(w => wortkarte(w));
  flaeche.append(el('div', 'spalte', [marke, el('div', 'kartenzeile n5', knoepfe)]));
  const hilfe = alleRichtigen(knoepfe, aufgabe.treffer, runde);
  return { hilfe: () => { blinke(marke); hilfe(); } };
}

export default { id: 'silben', symbol: '👏', farbe: '#ff9eb0', neueAufgabe, zeige };
