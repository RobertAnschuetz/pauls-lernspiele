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

// knapp: Die beiden Wörter unterscheiden sich nur um eine Silbe.
function laenger(zufall, knapp = false) {
  const kurz = knapp ? zufall.ganz(1, 3) : 0;
  const [a, b] = knapp ? zufall.mische([kurz, kurz + 1]) : zufall.stichprobe([1, 2, 3, 4], 2);
  const links = zufall.wahl(mitSilben(a)), rechts = zufall.wahl(mitSilben(b));
  const [mehr, weniger] = a > b ? [links, rechts] : [rechts, links];
  return {
    art: 'laenger', links: mitTeilen(links), rechts: mitTeilen(rechts), richtig: a > b ? 'links' : 'rechts',
    ansage: `${links.wort} |oder ${rechts.wort}? Welches Wort hat mehr Silben? Klatsche beide.`,
    erklaerung: `${geklatscht(mehr)} hat ${ZAHLWORT[mehr.silben]}. ${geklatscht(weniger)} hat nur ${ZAHLWORT[weniger.silben]}.`,
  };
}

function alle(zufall, karten = 5) {
  const zahl = zufall.ganz(1, 3), anzahl = zufall.ganz(2, 3);
  const auswahl = zufall.mische([
    ...zufall.stichprobe(mitSilben(zahl), anzahl),
    ...zufall.stichprobe(WOERTER.filter(w => w.silben !== zahl), karten - anzahl),
  ]);
  const treffer = auswahl.map((w, i) => (w.silben === zahl ? i : -1)).filter(i => i >= 0);
  return {
    art: 'alle', zahl, auswahl: auswahl.map(mitTeilen), treffer,
    ansage: `Tippe alle Bilder an, die ${ZAHLWORT[zahl]} haben: ${aufzaehlung(auswahl.map(w => w.wort), 'und')}.`,
    erklaerung: `${aufzaehlung(treffer.map(i => geklatscht(auswahl[i])), 'und')}. Jedes hat ${ZAHLWORT[zahl]}.`,
    warum: auswahl.map(w => `${geklatscht(w)} hat ${ZAHLWORT[w.silben]}.`),
  };
}

// Drei Wörter mit verschieden vielen Silben: Welches ist das längste?
function laengstes(zufall) {
  const woerter = zufall.stichprobe([1, 2, 3, 4], 3).map(n => zufall.wahl(mitSilben(n)));
  const meiste = woerter.reduce((a, b) => (b.silben > a.silben ? b : a));
  return {
    art: 'laengstes', auswahl: woerter.map(mitTeilen), richtig: woerter.indexOf(meiste),
    ansage: `${aufzaehlung(woerter.map(w => w.wort))}? Welches Wort hat die meisten Silben? Klatsche alle drei.`,
    erklaerung: `${geklatscht(meiste)} hat ${ZAHLWORT[meiste.silben]}. Das sind die meisten.`,
    warum: woerter.map(w => `${geklatscht(w)} hat ${ZAHLWORT[w.silben]}.`),
  };
}

// Welches Wort hat genauso viele Silben wie das Zielwort?
function gleichViele(zufall, karten) {
  const ziel = zufall.wahl(WOERTER);
  const partner = zufall.wahl(mitSilben(ziel.silben).filter(w => w !== ziel));
  const andere = zufall.stichprobe(WOERTER.filter(w => w.silben !== ziel.silben), karten - 1);
  const richtig = zufall.ganz(0, karten - 1);
  const auswahl = [...andere];
  auswahl.splice(richtig, 0, partner);
  return {
    art: 'gleichviele', ziel: mitTeilen(ziel), auswahl: auswahl.map(mitTeilen), richtig,
    ansage: `${ziel.wort}. Welches Wort hat genauso viele Silben wie ${ziel.wort}? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: `${geklatscht(ziel)} hat ${ZAHLWORT[ziel.silben]}. ${geklatscht(partner)} hat auch ${ZAHLWORT[partner.silben]}.`,
    warum: auswahl.map(w => `${geklatscht(w)} hat ${ZAHLWORT[w.silben]}.`),
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 3) return zaehle(stufe, zufall);
  if (stufe === 4) return laenger(zufall);
  if (stufe === 5) return alle(zufall);
  if (stufe === 6) return laenger(zufall, true);
  if (stufe === 7) return alle(zufall, 6);
  if (stufe === 8) return laengstes(zufall);
  return gleichViele(zufall, stufe === 9 ? 4 : 6);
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
  if (aufgabe.art === 'laengstes' || aufgabe.art === 'gleichviele') {
    // Unter jeder Karte ist Platz für die Klatschbögen; sie erscheinen beim Erklären.
    const plaetze = aufgabe.auswahl.map(() => el('div', 'bogenplatz'));
    const knoepfe = aufgabe.auswahl.map(w => wortkarte(w));
    const zeile = el('div', `kartenzeile n${knoepfe.length}`, knoepfe.map((k, i) => el('div', 'kartemitbogen', [k, plaetze[i]])));
    const obenPlatz = el('div', 'bogenplatz');
    flaeche.append(el('div', 'spalte', aufgabe.ziel ? [el('div', 'vorbild', bild(aufgabe.ziel.emoji)), obenPlatz, zeile] : [zeile]));
    return {
      hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum),
      erklaere: () => {
        if (aufgabe.ziel) zeigeBoegen(obenPlatz, aufgabe.ziel.teile);
        zeigeBoegen(plaetze[aufgabe.richtig], aufgabe.auswahl[aufgabe.richtig].teile);
      },
    };
  }
  const marke = zahlKnopf(aufgabe.zahl, true);
  marke.disabled = true;
  marke.classList.add('marke');
  const knoepfe = aufgabe.auswahl.map(w => wortkarte(w));
  flaeche.append(el('div', 'spalte', [marke, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  const hilfe = alleRichtigen(knoepfe, aufgabe.treffer, runde, aufgabe.warum);
  return { hilfe: () => { blinke(marke); hilfe(); } };
}

export default { id: 'silben', symbol: '👏', farbe: '#ff9eb0', neueAufgabe, zeige };
