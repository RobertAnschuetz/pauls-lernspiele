// Spiel: Reime. Was reimt sich? Was reimt sich nicht?
import { WOERTER, REIMGRUPPEN, reimgruppe, fastReime } from '../kern/woerter.js';
import { el, bild } from '../kern/dom.js';
import { wortkarte, eineRichtige, aufzaehlung, nur } from '../kern/auswahl.js';

const ANZAHL = [2, 3, 3, 4];
const GROSSE_GRUPPEN = REIMGRUPPEN.filter(g => reimgruppe(g).length >= 3);

function reim(stufe, zufall) {
  const [ziel, partner] = zufall.stichprobe(reimgruppe(zufall.wahl(REIMGRUPPEN)), 2);
  const andere = WOERTER.filter(w => w.reim !== ziel.reim && !fastReime(ziel.reim).includes(w.wort));
  const n = ANZAHL[stufe - 1] - 1;
  let falsche = zufall.stichprobe(andere, n);
  if (stufe >= 3) {
    // Schwerer: ein falsches Bild fängt genauso an wie das Zielwort.
    const gleicherAnfang = andere.filter(w => w.anlaut === ziel.anlaut);
    if (gleicherAnfang.length) {
      const falle = zufall.wahl(gleicherAnfang);
      falsche = [falle, ...zufall.stichprobe(andere.filter(w => w !== falle), n - 1)];
    }
  }
  const richtig = zufall.ganz(0, n);
  const auswahl = zufall.mische(falsche);
  auswahl.splice(richtig, 0, partner);
  return {
    art: 'reim', ziel: nur(ziel), auswahl: auswahl.map(nur), richtig,
    ansage: `${ziel.wort}. Was reimt sich auf ${ziel.wort}? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: `${ziel.wort}, |${partner.wort}. Das reimt sich.`,
    warum: auswahl.map(w => `${w.wort}, |${ziel.wort}. Das reimt sich nicht.`),
  };
}

function fremd(zufall) {
  const gruppe = zufall.wahl(GROSSE_GRUPPEN);
  const reimer = zufall.stichprobe(reimgruppe(gruppe), 3);
  const anders = zufall.wahl(WOERTER.filter(w => w.reim !== gruppe && !fastReime(gruppe).includes(w.wort)));
  const richtig = zufall.ganz(0, 3);
  const auswahl = [...reimer];
  auswahl.splice(richtig, 0, anders);
  return {
    art: 'fremd', ziel: null, auswahl: auswahl.map(nur), richtig,
    ansage: `Drei Wörter reimen sich. Welches passt nicht dazu? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: `${aufzaehlung(reimer.map(w => w.wort), 'und')}. Die reimen sich. ${anders.wort} passt nicht dazu.`,
    warum: auswahl.map(w => `${w.wort} reimt sich mit den anderen.`),
  };
}

const neueAufgabe = (stufe, zufall) => (stufe === 5 ? fremd(zufall) : reim(stufe, zufall));

function zeige(aufgabe, flaeche, runde) {
  const knoepfe = aufgabe.auswahl.map(w => wortkarte(w));
  const zeile = el('div', `kartenzeile n${knoepfe.length}`, knoepfe);
  flaeche.append(el('div', 'spalte', aufgabe.ziel ? [el('div', 'vorbild', bild(aufgabe.ziel.emoji)), zeile] : [zeile]));
  return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'reime', symbol: '🎵', farbe: '#b6e36b', neueAufgabe, zeige };
