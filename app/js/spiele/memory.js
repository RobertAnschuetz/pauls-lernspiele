// Spiel 18: Memory. Zwei gleiche Bilder finden.
import { STICKER, GRUPPEN } from '../kern/daten.js';
import { el } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

const PAARE = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10];
const ZURUECK_MS = 1000;

// Ein echter Merkfehler: Der Partner der ersten Karte lag schon einmal offen,
// trotzdem wurde eine andere Karte umgedreht. Reines Raten zählt nicht als Fehler.
export function istMerkfehler(karten, gesehen, erste, zweite) {
  if (karten[erste] === karten[zweite]) return false;
  const partner = karten.findIndex((k, i) => i !== erste && k === karten[erste]);
  return gesehen.has(partner);
}

function neueAufgabe(stufe, zufall) {
  // Stufe 10: Bilder aus zwei verwandten Gruppen (etwa Obst und Gemüse) sehen sich ähnlich.
  const name = zufall.wahl(Object.keys(GRUPPEN));
  const vorrat = stufe >= 10 ? [...GRUPPEN[name].emoji, ...GRUPPEN[zufall.wahl(GRUPPEN[name].nah)].emoji] : STICKER;
  const bilder = zufall.stichprobe(vorrat, PAARE[stufe - 1]);
  return { karten: zufall.mische([...bilder, ...bilder]), ansage: 'Finde immer zwei gleiche Bilder. Merke dir gut, wo sie liegen.' };
}

function zeige(aufgabe, flaeche, runde) {
  const { karten } = aufgabe;
  const gesehen = new Set(), gefunden = new Set();
  let offen = [], gesperrt = false;

  const knoepfe = karten.map((emoji, i) => {
    const k = el('button', 'memkarte', [el('span', 'memhinten', '❔'), el('span', 'memvorn emoji', emoji)]);
    k.type = 'button';
    k.addEventListener('click', () => {
      if (gesperrt || gefunden.has(i) || offen.includes(i)) return;
      k.classList.add('offen');
      offen.push(i);
      if (offen.length < 2) return;

      const [a, b] = offen;
      if (karten[a] === karten[b]) {
        gefunden.add(a); gefunden.add(b);
        knoepfe[a].classList.add('gefunden'); knoepfe[b].classList.add('gefunden');
        offen = [];
        if (gefunden.size === karten.length) runde.richtig(); else runde.teilRichtig(k);
        return;
      }
      if (istMerkfehler(karten, gesehen, a, b)) runde.fehler(k);
      gesehen.add(a); gesehen.add(b);
      gesperrt = true;
      setTimeout(() => {
        knoepfe[a].classList.remove('offen'); knoepfe[b].classList.remove('offen');
        offen = []; gesperrt = false;
      }, ZURUECK_MS);
    });
    return k;
  });

  flaeche.append(el('div', `memfeld n${karten.length}`, knoepfe));
  return {
    hilfe() {
      // Zeigt ein Paar, das noch fehlt. Liegt schon eine Karte offen, dann deren Partner.
      const erste = offen[0] ?? karten.findIndex((_, i) => !gefunden.has(i));
      if (erste === -1) return;
      const partner = karten.findIndex((k, i) => i !== erste && k === karten[erste]);
      blinke(knoepfe[erste]);
      blinke(knoepfe[partner]);
    },
  };
}

export default { id: 'memory', symbol: '🃏', farbe: '#7ee0c3', neueAufgabe, zeige };
