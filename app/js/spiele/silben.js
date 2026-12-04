// Spiel: Silben. Wörter klatschen und Silben zählen.
import { WOERTER as ALLE, SILBEN_UNKLAR } from '../kern/woerter.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { zahlKnopf } from '../kern/formen.js';
import { aufzaehlung } from '../kern/sprechen.js';
import { wortkarte, eineRichtige, alleRichtigen, nur } from '../kern/auswahl.js';

const WOERTER = ALLE.filter(w => !SILBEN_UNKLAR.includes(w.wort));
const mitSilben = (n) => WOERTER.filter(w => w.silben === n);
const ZAHLWORT = { 1: 'eine Silbe', 2: 'zwei Silben', 3: 'drei Silben', 4: 'vier Silben' };
// „Ba, na, ne": Mit Kommas macht die Stimme zwischen den Silben eine Pause. Bindestriche liest sie als ein Wort.
const geklatscht = (w) => w.teile.join(', ');
const mitTeilen = (w) => ({ ...nur(w), teile: w.teile });

function zaehle(stufe, zufall) {
  const auswahl = [[1, 2], [1, 2, 3], [1, 2, 3, 4]][stufe - 1];
  const ziel = zufall.wahl(mitSilben(zufall.wahl(auswahl)));
  return {
    art: 'zaehle', ziel: mitTeilen(ziel), silben: ziel.silben, auswahl,
    ansage: `${ziel.wort}. Wie viele Silben hat ${ziel.wort}? Klatsche mit.`,
    erklaerung: `${geklatscht(ziel)}. Das ${ziel.silben === 1 ? 'ist' : 'sind'} ${ZAHLWORT[ziel.silben]}.`,
  };
}

function laenger(zufall) {
  const [a, b] = zufall.stichprobe([1, 2, 3, 4], 2);
  const links = zufall.wahl(mitSilben(a)), rechts = zufall.wahl(mitSilben(b));
  const [mehr, weniger] = a > b ? [links, rechts] : [rechts, links];
  return {
    art: 'laenger', links: mitTeilen(links), rechts: mitTeilen(rechts), richtig: a > b ? 'links' : 'rechts',
    ansage: `${links.wort} |oder ${rechts.wort}? Welches Wort hat mehr Silben? Klatsche beide.`,
    erklaerung: `${geklatscht(mehr)} hat ${ZAHLWORT[mehr.silben]}. ${geklatscht(weniger)} hat nur ${ZAHLWORT[weniger.silben]}.`,
  };
}

function alle(zufall) {
  const zahl = zufall.ganz(1, 3), anzahl = zufall.ganz(2, 3);
  const auswahl = zufall.mische([
    ...zufall.stichprobe(mitSilben(zahl), anzahl),
    ...zufall.stichprobe(WOERTER.filter(w => w.silben !== zahl), 5 - anzahl),
  ]);
  const treffer = auswahl.map((w, i) => (w.silben === zahl ? i : -1)).filter(i => i >= 0);
  return {
    art: 'alle', zahl, auswahl: auswahl.map(mitTeilen), treffer,
    ansage: `Tippe alle Bilder an, die ${ZAHLWORT[zahl]} haben: ${aufzaehlung(auswahl.map(w => w.wort), 'und')}.`,
    erklaerung: `${aufzaehlung(treffer.map(i => geklatscht(auswahl[i])), 'und')}. Jedes hat ${ZAHLWORT[zahl]}.`,
    warum: auswahl.map(w => `${geklatscht(w)} hat ${ZAHLWORT[w.silben]}.`),
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 3) return zaehle(stufe, zufall);
  return stufe === 4 ? laenger(zufall) : alle(zufall);
}

// Für jede Silbe ein Bogen mit klatschenden Händen: So sieht man, wie viele es sind.
function boegen(teile) {
  return el('div', 'silbenboegen', teile.map(() => el('span', 'silbenbogen', '👏')));
}
function zeigeBoegen(platz, teile) {
  const reihe = boegen(teile);
  platz.replaceChildren(reihe);
  [...reihe.children].forEach((b, i) => setTimeout(() => b.classList.add('da'), 380 * i));
}

function zeige(aufgabe, flaeche, runde) {
  if (aufgabe.art === 'zaehle') {
    const platz = el('div', 'bogenplatz');
    const knoepfe = aufgabe.auswahl.map(n => zahlKnopf(n, true));
    flaeche.append(el('div', 'spalte', [el('div', 'vorbild', bild(aufgabe.ziel.emoji)), platz, el('div', 'zahlenzeile', knoepfe)]));
    return {
      hilfe: eineRichtige(knoepfe, aufgabe.auswahl.indexOf(aufgabe.silben), runde, null,
        aufgabe.auswahl.map(n => `Klatsche noch einmal mit: ${aufgabe.ziel.teile.join(', ')}.`)),
      erklaere: () => zeigeBoegen(platz, aufgabe.ziel.teile),
    };
  }
  if (aufgabe.art === 'laenger') {
    const plaetze = [el('div', 'bogenplatz'), el('div', 'bogenplatz')];
    const knoepfe = [aufgabe.links, aufgabe.rechts].map(w => wortkarte(w, 'grosskarte'));
    flaeche.append(el('div', 'kartenzeile n2', knoepfe.map((k, i) => el('div', 'kartemitbogen', [k, plaetze[i]]))));
    return {
      hilfe: eineRichtige(knoepfe, aufgabe.richtig === 'links' ? 0 : 1, runde),
      erklaere: () => { zeigeBoegen(plaetze[0], aufgabe.links.teile); zeigeBoegen(plaetze[1], aufgabe.rechts.teile); },
    };
  }
  const marke = zahlKnopf(aufgabe.zahl, true);
  marke.disabled = true;
  marke.classList.add('marke');
  const knoepfe = aufgabe.auswahl.map(w => wortkarte(w));
  flaeche.append(el('div', 'spalte', [marke, el('div', 'kartenzeile n5', knoepfe)]));
  const hilfe = alleRichtigen(knoepfe, aufgabe.treffer, runde, aufgabe.warum);
  return { hilfe: () => { blinke(marke); hilfe(); } };
}

export default { id: 'silben', symbol: '👏', farbe: '#ff9eb0', neueAufgabe, zeige };
