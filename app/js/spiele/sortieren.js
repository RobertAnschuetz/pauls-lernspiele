// Spiel 8: Sortieren. Dinge in den richtigen von zwei Körben ziehen.
import { SORTIER_THEMEN, SORTIER_THEMEN_DREI } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { macheZiehbar, tippZiele } from '../kern/ziehen.js';
import { sprich } from '../kern/sprache.js';

const ANZAHL = [4, 5, 6, 7, 8, 9, 10, 6, 8, 10];
const DREI_AB = 8; // ab hier gibt es drei Körbe

// Teilt n Dinge auf die Körbe auf: in jedem liegt mindestens eins, in keinem mehr als sein Vorrat.
function verteile(n, vorrat, zufall) {
  for (;;) {
    const je = vorrat.map(() => 1);
    for (let rest = n - vorrat.length; rest > 0; rest--) je[zufall.ganz(0, je.length - 1)]++;
    if (je.every((k, i) => k <= vorrat[i])) return je;
  }
}

function neueAufgabe(stufe, zufall) {
  const themen = stufe >= DREI_AB ? SORTIER_THEMEN_DREI : SORTIER_THEMEN;
  const thema = zufall.wahl(Object.keys(themen));
  const t = themen[thema];
  const n = ANZAHL[stufe - 1];
  const je = verteile(n, t.dinge.map(d => d.length), zufall);
  const dinge = zufall.mische(je.flatMap((k, korb) => zufall.stichprobe(t.dinge[korb], k).map(emoji => ({ emoji, korb }))));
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
    el('div', aufgabe.dinge.length > 8 ? 'dinge viele' : 'dinge', dinge),
    el('div', `koerbe k${korbElemente.length}`, korbElemente),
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
