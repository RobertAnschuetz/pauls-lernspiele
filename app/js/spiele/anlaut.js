// Spiel: Anlaute. Was fängt gleich an? Mit welchem Buchstaben beginnt das Wort?
import { WOERTER, BUCHSTABEN, klingenAehnlich, faengtAn, fangenGleichAn } from '../kern/woerter.js';
import { WIE } from '../kern/sprechen.js';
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
    erklaerung: fangenGleichAn(ziel, partner),
    // Für die Rückmeldung bei einem Fehlgriff: womit das angetippte Wort wirklich anfängt.
    warum: auswahl.map(faengtAn),
  };
}

// Stufe 5: Unter den falschen Buchstaben ist einer, der ganz ähnlich klingt (B und P, D und T, G und K).
function welcher(schwer, zufall) {
  const ziel = zufall.wahl(WOERTER.filter(w => BUCHSTABEN.includes(w.anlaut)));
  const andere = BUCHSTABEN.filter(b => b !== ziel.anlaut);
  const aehnliche = andere.filter(b => klingenAehnlich(b, ziel.anlaut));
  const unaehnliche = andere.filter(b => !klingenAehnlich(b, ziel.anlaut));
  const falsche = schwer && aehnliche.length
    ? [zufall.wahl(aehnliche), ...zufall.stichprobe(unaehnliche, 2)]
    : zufall.stichprobe(unaehnliche, 3);
  const { auswahl, richtig } = mitRichtigem(zufall.mische(falsche), ziel.anlaut, zufall);
  return {
    art: 'welcher', ziel: nur(ziel), auswahl, richtig,
    ansage: `${ziel.wort}. Mit welchem Buchstaben fängt ${ziel.wort} an?`,
    erklaerung: `${ziel.wort} fängt mit ${ziel.anlaut} an.`,
    warum: auswahl.map(b => `Das ist ein ${b} wie ${WIE[b]}.`),
    lernt: { art: 'buchstaben', ding: ziel.anlaut },
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 3) return gleich(stufe, zufall);
  return welcher(stufe === 5, zufall);
}

function zeige(aufgabe, flaeche, runde) {
  const oben = el('div', 'vorbild', bild(aufgabe.ziel.emoji));
  const knoepfe = aufgabe.art === 'welcher'
    ? aufgabe.auswahl.map((b) => { const k = el('button', 'karte buchstabenkarte', b); k.type = 'button'; return k; })
    : aufgabe.auswahl.map(w => wortkarte(w));
  flaeche.append(el('div', 'spalte', [oben, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'anlaut', symbol: '👂', farbe: '#ffb86b', neueAufgabe, zeige };
