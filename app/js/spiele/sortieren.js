// Spiel 8: Sortieren. Dinge in den richtigen von zwei Körben ziehen.
import { SORTIER_THEMEN } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { macheZiehbar, tippZiele } from '../kern/ziehen.js';

const ANZAHL = [4, 5, 6, 7, 8];

function neueAufgabe(stufe, zufall) {
  const thema = zufall.wahl(Object.keys(SORTIER_THEMEN));
  const t = SORTIER_THEMEN[thema];
  const n = ANZAHL[stufe - 1];
  const links = zufall.ganz(1, n - 1);
  const dinge = zufall.mische([
    ...zufall.stichprobe(t.dinge[0], links).map(emoji => ({ emoji, korb: 0 })),
    ...zufall.stichprobe(t.dinge[1], n - links).map(emoji => ({ emoji, korb: 1 })),
  ]);
  return { thema, koerbe: t.koerbe, dinge, ansage: t.ansage };
}

function zeige(aufgabe, flaeche, runde) {
  const koerbe = aufgabe.koerbe.map((k) => {
    const inhalt = el('div', 'korbinhalt');
    const korb = el('div', 'korb', [el('span', 'emoji korbsymbol', k.symbol), inhalt]);
    return { korb, inhalt };
  });
  const korbElemente = koerbe.map(k => k.korb);
  const offen = new Map();
  const gruppe = { gewaehlt: null }; // fürs Antippen: erst das Ding, dann den Korb

  const dinge = aufgabe.dinge.map((d) => {
    const ding = el('div', 'ding', bild(d.emoji));
    offen.set(ding, d.korb);
    macheZiehbar(ding, {
      gruppe,
      ziele: () => korbElemente,
      beiAblage(ziel) {
        if (!ziel) return false; // daneben losgelassen: kein Fehlversuch
        if (korbElemente.indexOf(ziel) !== d.korb) { runde.fehler(ding); return false; }
        offen.delete(ding);
        ding.style.translate = '';
        ding.className = 'ding abgelegt';
        koerbe[d.korb].inhalt.append(ding);
        if (offen.size === 0) runde.richtig(); else runde.teilRichtig(ziel);
        return true;
      },
    });
    return ding;
  });

  tippZiele(gruppe, korbElemente);
  flaeche.append(el('div', 'sortierfeld', [
    el('div', 'dinge', dinge),
    el('div', 'koerbe', korbElemente),
  ]));
  runde.hand(dinge[0], 'ziehen', korbElemente[aufgabe.dinge[0].korb]);

  return {
    hilfe() {
      const [ding, korb] = offen.entries().next().value ?? [];
      if (!ding) return;
      blinke(ding);
      blinke(korbElemente[korb]);
    },
  };
}

export default { id: 'sortieren', symbol: '🧺', farbe: '#5cc8a8', neueAufgabe, zeige };
