// Spiel: Zahlen kennen. Zahl hören und Ziffer finden, Ziffer und Menge, Vorgänger und Nachfolger.
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { zahlKnopf } from '../kern/formen.js';
import { zahlwort } from '../kern/sprechen.js';
import { waehle } from '../kern/lernstand.js';
import { eineRichtige } from '../kern/auswahl.js';

const DINGE = ['🍎', '⭐', '🐟', '🎈', '🌼', '🐞', '⚽', '🍓'];
const bereich = (von, bis) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
const ziehe = (lernstand, von, bis, zufall) => Number(waehle(lernstand, 'zahlen', bereich(von, bis).map(String), zufall));

function mitRichtigem(falsche, richtiges, zufall, sortiert = true) {
  const auswahl = sortiert ? [...falsche, richtiges].sort((a, b) => a - b) : zufall.mische([...falsche, richtiges]);
  return { auswahl, richtig: auswahl.indexOf(richtiges) };
}

// Über 20 merkt sich der Lernstand die einzelnen Zahlen nicht mehr: Es wären zu viele.
const GEMERKT_BIS = 20;

// Zahlen, die Kinder leicht mit dieser verwechseln.
function fallen(zahl, von, bis) {
  if (zahl <= 10) return [];
  // 13 und 3: dieselben Einer.
  if (zahl <= 20) return [zahl - 10];
  // 23 und 32: Zahlendreher (man hört erst die Einer). Dazu ein Nachbar-Zehner mit denselben Einern.
  const zehner = Math.floor(zahl / 10), einer = zahl % 10;
  return [einer * 10 + zehner, zahl + 10, zahl - 10].filter(n => n !== zahl && n >= von && n <= bis).slice(0, 2);
}

function hoeren(von, bis, anzahl, zufall, lernstand) {
  const zahl = bis <= GEMERKT_BIS ? ziehe(lernstand, von, bis, zufall) : zufall.ganz(von, bis);
  const falle = fallen(zahl, von, bis);
  const andere = zufall.stichprobe(bereich(von, bis).filter(n => n !== zahl && !falle.includes(n)), anzahl - 1 - falle.length);
  const { auswahl, richtig } = mitRichtigem([...falle, ...andere], zahl, zufall);
  return {
    art: 'hoeren', zahl, auswahl, richtig,
    ansage: `Wo ist die ${zahlwort(zahl)}?`,
    erklaerung: `Das ist die ${zahlwort(zahl)}.`,
    warum: auswahl.map(n => `Das ist die ${zahlwort(n)}.`),
    ...(bis <= GEMERKT_BIS ? { lernt: { art: 'zahlen', ding: String(zahl) } } : {}),
  };
}

function menge(zufall, lernstand) {
  const zahl = ziehe(lernstand, 2, 10, zufall); // ohne die Eins: „genau eins" wäre sprachlich schief
  const nah = bereich(Math.max(1, zahl - 3), Math.min(12, zahl + 3)).filter(n => n !== zahl);
  const { auswahl, richtig } = mitRichtigem(zufall.stichprobe(nah, 2), zahl, zufall, false);
  return {
    art: 'menge', zahl, emoji: zufall.wahl(DINGE), auswahl, richtig,
    ansage: `Das ist die ${zahlwort(zahl)}. Wo sind genau ${zahlwort(zahl).toLowerCase()}?`,
    erklaerung: `Hier sind es ${zahlwort(zahl).toLowerCase()}.`,
    warum: auswahl.map(n => (n === 1 ? 'Hier ist es nur eins.' : `Hier sind es ${zahlwort(n).toLowerCase()}.`)),
    lernt: { art: 'zahlen', ding: String(zahl) },
  };
}

function nachbar(zufall, lernstand, max = 20) {
  const richtung = zufall.zahl() < 0.5 ? 'vor' : 'nach';
  const zieh = (von, bis) => (max <= GEMERKT_BIS ? ziehe(lernstand, von, bis, zufall) : zufall.ganz(Math.max(von, 20), bis));
  const zahl = richtung === 'vor' ? zieh(1, max) : zieh(0, max - 1);
  const ergebnis = zahl + (richtung === 'nach' ? 1 : -1);
  const nah = bereich(Math.max(0, zahl - 3), Math.min(max, zahl + 3)).filter(n => n !== zahl && n !== ergebnis);
  const { auswahl, richtig } = mitRichtigem(zufall.stichprobe(nah, 2), ergebnis, zufall);
  const [erste, zweite] = richtung === 'vor' ? [ergebnis, zahl] : [zahl, ergebnis];
  return {
    art: 'nachbar', zahl, richtung, ergebnis, auswahl, richtig,
    ansage: `Welche Zahl kommt ${richtung === 'vor' ? 'vor der' : 'nach der'} ${zahlwort(zahl)}?`,
    erklaerung: `${zahlwort(erste)}, ${zahlwort(zweite)}. ${richtung === 'vor' ? 'Vor' : 'Nach'} der ${zahlwort(zahl)} kommt die ${zahlwort(ergebnis)}.`,
    warum: auswahl.map(n => `Das ist die ${zahlwort(n)}.`),
    ...(max <= GEMERKT_BIS ? { lernt: { art: 'zahlen', ding: String(zahl) } } : {}),
  };
}

// Nachbar-Zehner: 30, 40, 50. Als Falle liegt die Zahl direkt daneben dabei (41 statt 50).
function zehner(zufall) {
  const richtung = zufall.zahl() < 0.5 ? 'vor' : 'nach';
  const zahl = 10 * (richtung === 'vor' ? zufall.ganz(2, 10) : zufall.ganz(1, 9));
  const schritt = richtung === 'nach' ? 10 : -10, ergebnis = zahl + schritt;
  const weiter = ergebnis + schritt >= 0 && ergebnis + schritt <= 100 ? ergebnis + schritt : zahl - schritt / 2;
  const { auswahl, richtig } = mitRichtigem([zahl + schritt / 10, weiter], ergebnis, zufall);
  return {
    art: 'nachbar', zehner: true, zahl, richtung, ergebnis, auswahl, richtig,
    ansage: `Zähle in Zehnerschritten. Welcher Zehner kommt ${richtung === 'vor' ? 'vor der' : 'nach der'} ${zahlwort(zahl)}?`,
    erklaerung: `In Zehnerschritten kommt ${richtung === 'vor' ? 'vor' : 'nach'} der ${zahlwort(zahl)} die ${zahlwort(ergebnis)}.`,
    warum: auswahl.map(n => `Das ist die ${zahlwort(n)}.`),
  };
}

function neueAufgabe(stufe, zufall, einstellungen, lernstand) {
  if (stufe === 1) return hoeren(1, 5, 3, zufall, lernstand);
  if (stufe === 2) return hoeren(0, 10, 4, zufall, lernstand);
  if (stufe === 3) return menge(zufall, lernstand);
  if (stufe === 4) return hoeren(11, 20, 4, zufall, lernstand);
  if (stufe === 5) return nachbar(zufall, lernstand);
  if (stufe === 6) return hoeren(21, 50, 4, zufall, lernstand);
  if (stufe === 7) return hoeren(21, 100, 5, zufall, lernstand);
  if (stufe === 8) return nachbar(zufall, lernstand, 50);
  if (stufe === 9) return nachbar(zufall, lernstand, 100);
  const w = zufall.zahl();
  return w < 0.4 ? zehner(zufall) : w < 0.7 ? nachbar(zufall, lernstand, 100) : hoeren(21, 100, 6, zufall, lernstand);
}

function zeige(aufgabe, flaeche, runde) {
  if (aufgabe.art === 'menge') {
    const gruppen = aufgabe.auswahl.map((n) => {
      const g = el('button', 'karte mengenkarte', Array.from({ length: n }, () => bild(aufgabe.emoji)));
      g.type = 'button';
      return g;
    });
    const ziffer = el('div', 'vorbild buchstabe', String(aufgabe.zahl));
    flaeche.append(el('div', 'spalte', [ziffer, el('div', 'kartenzeile n3', gruppen)]));
    return {
      hilfe: eineRichtige(gruppen, aufgabe.richtig, runde, null, aufgabe.warum),
      // Die richtige Gruppe wird sichtbar durchgezählt.
      erklaere: () => [...gruppen[aufgabe.richtig].children].forEach((d, i) => setTimeout(() => { if (d.isConnected) d.classList.add('mitgezaehlt'); }, 200 * i)),
    };
  }

  // Ziffernknöpfe ohne Punkte: Hier geht es um das Zeichen, nicht ums Abzählen.
  const knoepfe = aufgabe.auswahl.map(n => zahlKnopf(n, false));
  let oben;
  if (aufgabe.art === 'nachbar') {
    const bekannt = el('span', 'reihenzahl', String(aufgabe.zahl)), platz = el('span', 'reihenzahl luecke', '?');
    oben = el('div', 'zahlenreihe', aufgabe.richtung === 'vor' ? [platz, bekannt] : [bekannt, platz]);
    flaeche.append(el('div', 'spalte', [oben, el('div', 'zahlenzeile', knoepfe)]));
    return {
      hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, () => { platz.textContent = String(aufgabe.ergebnis); platz.classList.remove('luecke'); }, aufgabe.warum),
    };
  }
  oben = el('div', 'vorbild ohr', '👂');
  flaeche.append(el('div', 'spalte', [oben, el('div', 'zahlenzeile', knoepfe)]));
  const hilfe = eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum);
  return { hilfe: () => { hilfe(); blinke(oben); } };
}

export default { id: 'zahlsymbole', symbol: '🔢', farbe: '#8ec5ff', neueAufgabe, zeige };
