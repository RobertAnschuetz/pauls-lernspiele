// Spiel: Anlaute. Was fängt gleich an? Mit welchem Buchstaben beginnt das Wort?
import { WOERTER, BUCHSTABEN, klingenAehnlich, faengtAn, fangenGleichAn } from '../kern/woerter.js';
import { WIE } from '../kern/sprechen.js';
import { el, bild } from '../kern/dom.js';
import { wortkarte, eineRichtige, alleRichtigen, aufzaehlung, nur } from '../kern/auswahl.js';

const ANZAHL = [2, 3, 4, 0, 0, 5]; // Karten bei „Was fängt genauso an?" (Stufe 1 bis 3 und 6)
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
  let falsche = zufall.stichprobe(WOERTER.filter(w => fremd(w, ziel.anlaut)), ANZAHL[stufe - 1] - 1);
  if (stufe >= 6) {
    // Schwerer: Ein falsches Bild fängt ganz ähnlich an (Ball und Pizza).
    const aehnliche = WOERTER.filter(w => klingenAehnlich(w.anlaut, ziel.anlaut) && w.wort[0] !== ziel.wort[0]); // nie derselbe geschriebene Anfangsbuchstabe (Eis bei E)
    if (aehnliche.length) falsche = zufall.mische([zufall.wahl(aehnliche), ...falsche.slice(1)]);
  }
  const { auswahl, richtig } = mitRichtigem(falsche, partner, zufall);
  return {
    art: 'gleich', ziel: nur(ziel), auswahl: auswahl.map(nur), richtig,
    ansage: `${ziel.wort}. Was fängt genauso an wie ${ziel.wort}? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: fangenGleichAn(ziel, partner),
    // Für die Rückmeldung bei einem Fehlgriff: womit das angetippte Wort wirklich anfängt.
    warum: auswahl.map(faengtAn),
  };
}

// Zwei Bilder finden, die genauso anfangen wie das Zielwort (aus sechs).
function gleichZwei(zufall) {
  const ziel = zufall.wahl(ZIELE.filter(w => anzahlMit(w.anlaut) >= 3));
  const partner = zufall.stichprobe(WOERTER.filter(w => w.anlaut === ziel.anlaut && w !== ziel), 2);
  const aehnliche = WOERTER.filter(w => klingenAehnlich(w.anlaut, ziel.anlaut) && w.wort[0] !== ziel.wort[0]); // nie derselbe geschriebene Anfangsbuchstabe (Eis bei E)
  const fremde = zufall.stichprobe(WOERTER.filter(w => fremd(w, ziel.anlaut)), aehnliche.length ? 3 : 4);
  const auswahl = zufall.mische([...partner, ...fremde, ...(aehnliche.length ? [zufall.wahl(aehnliche)] : [])]);
  return {
    art: 'gleichzwei', ziel: nur(ziel), auswahl: auswahl.map(nur), treffer: partner.map(p => auswahl.indexOf(p)).sort((a, b) => a - b),
    ansage: `${ziel.wort}. Zwei Bilder fangen genauso an wie ${ziel.wort}. Finde beide: ${aufzaehlung(auswahl.map(w => w.wort), 'und')}.`,
    erklaerung: `${ziel.wort}, |${partner[0].wort} |und ${partner[1].wort}. ${ziel.anlaut.length === 1 ? `Alle drei fangen mit ${ziel.anlaut} an.` : 'Alle drei fangen gleich an.'}`,
    warum: auswahl.map(faengtAn),
  };
}

// anzahl: so viele Buchstaben stehen zur Wahl. aehnlich: so viele davon klingen ganz ähnlich wie der
// richtige (B und P, D und T, G und K). klein: Zur Wahl stehen Kleinbuchstaben.
function welcher(zufall, { anzahl = 4, aehnlich = 0, klein = false } = {}) {
  const ziel = zufall.wahl(WOERTER.filter(w => BUCHSTABEN.includes(w.anlaut)));
  const andere = BUCHSTABEN.filter(b => b !== ziel.anlaut);
  const aehnliche = andere.filter(b => klingenAehnlich(b, ziel.anlaut));
  const unaehnliche = andere.filter(b => !klingenAehnlich(b, ziel.anlaut));
  const k = Math.min(aehnlich, aehnliche.length);
  const fallen = k === 0 ? [] : k === 1 ? [zufall.wahl(aehnliche)] : zufall.stichprobe(aehnliche, k);
  const falsche = [...fallen, ...zufall.stichprobe(unaehnliche, anzahl - 1 - k)];
  const { auswahl, richtig } = mitRichtigem(zufall.mische(falsche), ziel.anlaut, zufall);
  return {
    art: 'welcher', ziel: nur(ziel), auswahl: klein ? auswahl.map(b => b.toLowerCase()) : auswahl, richtig, klein,
    ansage: klein ? `${ziel.wort}. Mit welchem kleinen Buchstaben fängt ${ziel.wort} an?` : `${ziel.wort}. Mit welchem Buchstaben fängt ${ziel.wort} an?`,
    erklaerung: `${ziel.wort} fängt mit ${ziel.anlaut} an.`,
    warum: auswahl.map(b => (klein ? `Das ist ein kleines ${b} .` : `Das ist ein ${b} wie ${WIE[b]}.`)),
    lernt: { art: 'buchstaben', ding: ziel.anlaut },
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 3 || stufe === 6) return gleich(stufe, zufall);
  if (stufe <= 5) return welcher(zufall, { aehnlich: stufe === 5 ? 1 : 0 });
  if (stufe === 7) return welcher(zufall, { anzahl: 5, aehnlich: 2 });
  if (stufe === 8) return welcher(zufall, { aehnlich: 1, klein: true });
  if (stufe === 9) return gleichZwei(zufall);
  return welcher(zufall, { anzahl: 6, aehnlich: 2, klein: true });
}

function zeige(aufgabe, flaeche, runde) {
  const oben = el('div', 'vorbild', bild(aufgabe.ziel.emoji));
  const knoepfe = aufgabe.art === 'welcher'
    ? aufgabe.auswahl.map((b) => { const k = el('button', `karte buchstabenkarte${aufgabe.klein ? ' schulschrift' : ''}`, b); k.type = 'button'; return k; })
    : aufgabe.auswahl.map(w => wortkarte(w));
  flaeche.append(el('div', 'spalte', [oben, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  if (aufgabe.art === 'gleichzwei') return { hilfe: alleRichtigen(knoepfe, aufgabe.treffer, runde, aufgabe.warum) };
  return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'anlaut', symbol: '👂', farbe: '#ffb86b', neueAufgabe, zeige };
