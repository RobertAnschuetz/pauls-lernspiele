// Spiel 2: Schatten finden. Welcher Schatten gehört zu dem Bild?
import { GRUPPEN } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

const ANZAHL = [3, 4, 5, 6, 6];
const NAMEN = Object.keys(GRUPPEN);
const ALLE = Object.values(GRUPPEN).flatMap(g => g.emoji);

function neueAufgabe(stufe, zufall) {
  const n = ANZAHL[stufe - 1];
  let schatten;
  if (stufe === 1) schatten = zufall.stichprobe(NAMEN, n).map(name => zufall.wahl(GRUPPEN[name].emoji));
  else if (stufe === 2) schatten = zufall.stichprobe(ALLE, n);
  else schatten = zufall.stichprobe(GRUPPEN[zufall.wahl(NAMEN)].emoji, n);
  const richtig = zufall.ganz(0, n - 1);
  const gedreht = schatten.map(() => (stufe === 5 ? zufall.wahl([0, 90, 180, 270]) : 0));
  return {
    bild: schatten[richtig], schatten, gedreht, richtig,
    ansage: stufe === 5
      ? 'Welcher Schatten gehört zu dem Bild? Pass auf, die Schatten sind verdreht.'
      : 'Welcher Schatten gehört zu dem Bild? Tippe ihn an.',
  };
}

function zeige(aufgabe, flaeche, runde) {
  const vorbild = el('div', 'vorbild', bild(aufgabe.bild));
  const karten = aufgabe.schatten.map((emoji, i) => {
    const k = el('button', 'karte', bild(emoji, { schatten: true, gedreht: aufgabe.gedreht[i] }));
    k.type = 'button';
    k.addEventListener('click', () => {
      if (i !== aufgabe.richtig) { runde.fehler(k); return; }
      k.classList.add('gefunden');
      k.firstChild.classList.remove('schatten'); // der Schatten bekommt Farbe
      runde.richtig();
    });
    return k;
  });
  flaeche.append(el('div', 'spalte', [vorbild, el('div', `kartenzeile n${karten.length}`, karten)]));
  runde.hand(karten[aufgabe.richtig], 'tippen');
  return { hilfe: () => blinke(karten[aufgabe.richtig]) };
}

export default { id: 'schatten', symbol: '👤', farbe: '#8c9eff', neueAufgabe, zeige };
