// Spiel 13: Anlaute. Was fängt gleich an? Welcher Buchstabe steht am Anfang?
import { WOERTER, BUCHSTABEN, klingenAehnlich } from '../kern/woerter.js';
import { el, bild } from '../kern/dom.js';
import { wortkarte, eineRichtige, aufzaehlung, nur } from '../kern/auswahl.js';

const ANZAHL = [2, 3, 4];
const anzahlMit = (anlaut) => WOERTER.filter(w => w.anlaut === anlaut).length;
const ZIELE = WOERTER.filter(w => w.anlaut !== 'V' && anzahlMit(w.anlaut) >= 2);
const fremd = (w, anlaut) => w.anlaut !== anlaut && !klingenAehnlich(w.anlaut, anlaut) && !w.wort.startsWith(anlaut[0]);

function mitRichtigem(falsche, richtiges, zufall) {
  const richtig = zufall.ganz(0, falsche.length);
  const auswahl = [...falsche];
  auswahl.splice(richtig, 0, richtiges);
  return { auswahl, richtig };
}

function gleich(stufe, zufall) {
  const ziel = zufall.wahl(ZIELE);
  const partner = zufall.wahl(WOERTER.filter(w => w.anlaut === ziel.anlaut && w !== ziel));
  const falsche = zufall.stichprobe(WOERTER.filter(w => fremd(w, ziel.anlaut)), ANZAHL[stufe - 1] - 1);
  const { auswahl, richtig } = mitRichtigem(falsche, partner, zufall);
  return {
    art: 'gleich', ziel: nur(ziel), auswahl: auswahl.map(nur), richtig,
    ansage: `${ziel.wort}. Was fängt genauso an wie ${ziel.wort}? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
  };
}

function buchstabe(zufall) {
  const b = zufall.wahl(BUCHSTABEN);
  const passend = zufall.wahl(WOERTER.filter(w => w.anlaut === b));
  const falsche = zufall.stichprobe(WOERTER.filter(w => fremd(w, b)), 3);
  const { auswahl, richtig } = mitRichtigem(falsche, passend, zufall);
  return {
    art: 'buchstabe', ziel: null, buchstabe: b, auswahl: auswahl.map(nur), richtig,
    ansage: `Das ist ein ${b} . Welches Bild fängt mit ${b} an? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
  };
}

function welcher(zufall) {
  const ziel = zufall.wahl(WOERTER.filter(w => BUCHSTABEN.includes(w.anlaut)));
  const falsche = zufall.stichprobe(BUCHSTABEN.filter(b => b !== ziel.anlaut && !klingenAehnlich(b, ziel.anlaut)), 3);
  const { auswahl, richtig } = mitRichtigem(falsche, ziel.anlaut, zufall);
  return { art: 'welcher', ziel: nur(ziel), auswahl, richtig, ansage: `${ziel.wort}. Mit welchem Buchstaben fängt ${ziel.wort} an?` };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 3) return gleich(stufe, zufall);
  return stufe === 4 ? buchstabe(zufall) : welcher(zufall);
}

function zeige(aufgabe, flaeche, runde) {
  const oben = aufgabe.art === 'buchstabe'
    ? el('div', 'vorbild buchstabe', aufgabe.buchstabe)
    : el('div', 'vorbild', bild(aufgabe.ziel.emoji));
  const knoepfe = aufgabe.art === 'welcher'
    ? aufgabe.auswahl.map((b) => { const k = el('button', 'karte buchstabenkarte', b); k.type = 'button'; return k; })
    : aufgabe.auswahl.map(w => wortkarte(w));
  flaeche.append(el('div', 'spalte', [oben, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde) };
}

export default { id: 'anlaut', symbol: '🔤', farbe: '#ffb86b', neueAufgabe, zeige };
