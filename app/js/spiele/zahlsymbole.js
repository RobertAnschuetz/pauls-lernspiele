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

function hoeren(von, bis, anzahl, zufall, lernstand) {
  const zahl = ziehe(lernstand, von, bis, zufall);
  // Ab 11 liegt die Zahl mit denselben Einern dabei (13 und 3), weil Kinder sie leicht verwechseln.
  const falle = zahl > 10 ? [zahl - 10] : [];
  const andere = zufall.stichprobe(bereich(von, bis).filter(n => n !== zahl && !falle.includes(n)), anzahl - 1 - falle.length);
  const { auswahl, richtig } = mitRichtigem([...falle, ...andere], zahl, zufall);
  return {
    art: 'hoeren', zahl, auswahl, richtig,
    ansage: `Wo ist die ${zahlwort(zahl)}?`,
    erklaerung: `Das ist die ${zahlwort(zahl)}.`,
    warum: auswahl.map(n => `Das ist die ${zahlwort(n)}.`),
    lernt: { art: 'zahlen', ding: String(zahl) },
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

function nachbar(zufall, lernstand) {
  const richtung = zufall.zahl() < 0.5 ? 'vor' : 'nach';
  const zahl = richtung === 'vor' ? ziehe(lernstand, 1, 20, zufall) : ziehe(lernstand, 0, 19, zufall);
  const ergebnis = zahl + (richtung === 'nach' ? 1 : -1);
  const nah = bereich(Math.max(0, zahl - 3), Math.min(20, zahl + 3)).filter(n => n !== zahl && n !== ergebnis);
  const { auswahl, richtig } = mitRichtigem(zufall.stichprobe(nah, 2), ergebnis, zufall);
  const [erste, zweite] = richtung === 'vor' ? [ergebnis, zahl] : [zahl, ergebnis];
  return {
    art: 'nachbar', zahl, richtung, ergebnis, auswahl, richtig,
    ansage: `Welche Zahl kommt ${richtung === 'vor' ? 'vor der' : 'nach der'} ${zahlwort(zahl)}?`,
    erklaerung: `${zahlwort(erste)}, ${zahlwort(zweite)}. ${richtung === 'vor' ? 'Vor' : 'Nach'} der ${zahlwort(zahl)} kommt die ${zahlwort(ergebnis)}.`,
    warum: auswahl.map(n => `Das ist die ${zahlwort(n)}.`),
    lernt: { art: 'zahlen', ding: String(zahl) },
  };
}

function neueAufgabe(stufe, zufall, einstellungen, lernstand) {
  if (stufe === 1) return hoeren(1, 5, 3, zufall, lernstand);
  if (stufe === 2) return hoeren(0, 10, 4, zufall, lernstand);
  if (stufe === 3) return menge(zufall, lernstand);
  if (stufe === 4) return hoeren(11, 20, 4, zufall, lernstand);
  return nachbar(zufall, lernstand);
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
