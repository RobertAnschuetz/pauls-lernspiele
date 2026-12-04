// Spiel 10: Reihenfolge. Karten nach Größe, Zahl oder Ablauf ordnen.
import { ABLAEUFE } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { macheZiehbar, tippZiele } from '../kern/ziehen.js';
import { sprich } from '../kern/sprache.js';

const ANZAHL = [3, 4, 5, 6, 7];
const ARTEN = [['groesse', 'ablauf'], ['groesse', 'ablauf', 'zahlen'], ['groesse', 'zahlen'], ['groesse', 'zahlen'], ['groesse', 'zahlen']];
const HOECHSTENS_GROESSEN = 5; // mehr Größen desselben Bildes lassen sich kaum noch unterscheiden
const DINGE = ['🐘', '🌳', '🏠', '🐟', '⭐', '🎈', '🚗', '🐻'];
const ANSAGEN = {
  groesse: 'Ordne von klein nach groß. Zieh das Kleinste auf das erste Feld.',
  zahlen: 'Ordne die Zahlen. Fang mit der kleinsten an.',
  ablauf: 'Was passiert zuerst? Das kommt auf die Eins. Was danach passiert, kommt daneben.',
};
// Kurzer Merksatz, gesprochen bei einem Fehlgriff und bei der Hilfe.
const MERKSAETZE = {
  groesse: 'Das Kleinste kommt nach vorn, das Größte nach hinten.',
  zahlen: 'Die kleinste Zahl kommt nach vorn. Dann zähle weiter.',
  ablauf: 'Was zuerst passiert, kommt auf die Eins.',
};

function karten(art, n, stufe, zufall) {
  if (art === 'groesse') {
    const emoji = zufall.wahl(DINGE);
    return Array.from({ length: n }, (_, i) => ({ bild: emoji, rang: i, groesse: Math.round((0.3 + (0.7 * i) / (n - 1)) * 100) / 100 }));
  }
  if (art === 'zahlen') {
    const max = stufe <= 3 ? 10 : 20;
    if (stufe === 5) {
      // Zahlen mit Sprüngen: n verschiedene aus 1 bis 20, nicht lückenlos.
      for (;;) {
        const z = zufall.stichprobe(Array.from({ length: max }, (_, i) => i + 1), n).sort((a, b) => a - b);
        if (z.some((x, i) => i > 0 && x !== z[i - 1] + 1)) return z.map((x, i) => ({ bild: String(x), rang: i }));
      }
    }
    const start = zufall.ganz(1, max - n + 1);
    return Array.from({ length: n }, (_, i) => ({ bild: String(start + i), rang: i }));
  }
  const geschichte = zufall.wahl(ABLAEUFE.filter(g => g.length >= n));
  const ab = zufall.ganz(0, geschichte.length - n);
  return geschichte.slice(ab, ab + n).map((b, i) => ({ bild: b, rang: i }));
}

function neueAufgabe(stufe, zufall) {
  const art = zufall.wahl(ARTEN[stufe - 1]);
  const n = art === 'groesse' ? Math.min(ANZAHL[stufe - 1], HOECHSTENS_GROESSEN) : ANZAHL[stufe - 1];
  const sortiert = karten(art, n, stufe, zufall);
  let gemischt = zufall.mische(sortiert);
  while (gemischt.every((k, i) => k.rang === i)) gemischt = zufall.mische(sortiert);
  return { art, karten: gemischt, ansage: ANSAGEN[art], warum: [MERKSAETZE[art]] };
}

function zeige(aufgabe, flaeche, runde) {
  const n = aufgabe.karten.length;
  const plaetze = Array.from({ length: n }, (_, i) => {
    // Bei einem Ablauf zählen die Felder durch: 1, 2, 3. Sonst wächst eine Stufe von klein nach groß.
    if (aufgabe.art === 'ablauf') return el('div', 'platz', el('span', 'platzzahl', String(i + 1)));
    const stufe = el('span', 'platzstufe');
    stufe.style.setProperty('--stufe', 0.2 + (0.8 * i) / (n - 1));
    return el('div', 'platz', stufe);
  });
  const offen = new Map();
  const gruppe = { gewaehlt: null }; // fürs Antippen: erst die Karte, dann den Platz

  const elemente = aufgabe.karten.map((k) => {
    const inhalt = aufgabe.art === 'zahlen' ? el('span', 'kartenzahl', k.bild) : bild(k.bild);
    if (k.groesse) inhalt.style.fontSize = `${k.groesse}em`;
    const karte = el('div', 'ding ordnekarte', inhalt);
    offen.set(karte, k.rang);
    macheZiehbar(karte, {
      gruppe,
      ziele: () => plaetze.filter(p => !p.classList.contains('belegt')),
      beiAblage(ziel) {
        if (!ziel || ziel.classList.contains('belegt')) return false;
        if (plaetze.indexOf(ziel) !== k.rang) { runde.fehler(karte, aufgabe.warum[0]); return false; }
        offen.delete(karte);
        karte.style.translate = '';
        karte.className = 'ding ordnekarte liegt';
        ziel.classList.add('belegt');
        ziel.replaceChildren(karte);
        if (offen.size === 0) runde.richtig(); else runde.teilRichtig(ziel);
        return true;
      },
    });
    return karte;
  });

  tippZiele(gruppe, plaetze);
  const feld = el('div', `sortierfeld ordnen n${n}`, [el('div', 'dinge', elemente), el('div', 'plaetze', plaetze)]);
  flaeche.append(feld);
  const erste = elemente[aufgabe.karten.findIndex(k => k.rang === 0)];
  runde.hand(erste, 'ziehen', plaetze[0]);

  return {
    hilfe() {
      // Das Teil für den vordersten freien Platz zeigen.
      const [karte, rang] = [...offen.entries()].sort((a, b) => a[1] - b[1])[0] ?? [];
      if (!karte) return;
      blinke(karte);
      blinke(plaetze[rang]);
      sprich(aufgabe.warum[0]);
    },
  };
}

export default { id: 'reihenfolge', symbol: '🪜', farbe: '#6fc3df', neueAufgabe, zeige };
