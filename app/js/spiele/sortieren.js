// Spiel 8: Sortieren. Dinge in den richtigen von zwei Körben ziehen.
import { SORTIER_THEMEN } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { macheZiehbar, tippZiele } from '../kern/ziehen.js';
import { sprich } from '../kern/sprache.js';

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
  // warum[i]: wohin Ding i gehört – gesprochen bei einem Fehlgriff und bei der Hilfe.
  return { thema, koerbe: t.koerbe, dinge, ansage: t.ansage, warum: dinge.map(d => t.koerbe[d.korb].satz) };
}

function zeige(aufgabe, flaeche, runde) {
  const koerbe = aufgabe.koerbe.map((k) => {
    const inhalt = el('div', 'korbinhalt');
    // Mit Szene: ein kleines Wasserbecken, in dem das Zeichen oben schwimmt oder am Grund liegt.
    const zeichen = k.szene
      ? el('span', `korbszene ${k.szene}`, el('span', 'emoji', k.symbol))
      : el('span', 'emoji korbsymbol', k.symbol);
    const korb = el('div', 'korb', [zeichen, inhalt]);
    return { korb, inhalt };
  });
  const korbElemente = koerbe.map(k => k.korb);
  const offen = new Map();
  const gruppe = { gewaehlt: null }; // fürs Antippen: erst das Ding, dann den Korb

  // Ein Tipp auf einen Korb, ohne dass ein Ding gewählt ist: Die App sagt, was hineingehört.
  koerbe.forEach(({ korb }, i) => korb.addEventListener('click', () => {
    if (!gruppe.gewaehlt && offen.size) sprich(aufgabe.koerbe[i].hier);
  }));

  const dinge = aufgabe.dinge.map((d, nr) => {
    const ding = el('div', 'ding', bild(d.emoji));
    offen.set(ding, { korb: d.korb, nr });
    macheZiehbar(ding, {
      gruppe,
      ziele: () => korbElemente,
      beiAblage(ziel) {
        if (!ziel) return false; // daneben losgelassen: kein Fehlversuch
        if (korbElemente.indexOf(ziel) !== d.korb) { runde.fehler(ding, aufgabe.warum[nr]); return false; }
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
      const [ding, ort] = offen.entries().next().value ?? [];
      if (!ding) return;
      blinke(ding);
      blinke(korbElemente[ort.korb]);
      sprich(aufgabe.warum[ort.nr]);
    },
  };
}

export default { id: 'sortieren', symbol: '🧺', farbe: '#5cc8a8', neueAufgabe, zeige };
