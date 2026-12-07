// Spiel 2: Schatten finden. Welcher Schatten gehört zu dem Bild?
import { GRUPPEN } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

const ANZAHL = [3, 4, 5, 6, 6, 7, 8, 8, 8, 8];
const VIERTEL = [0, 90, 180, 270], ACHTEL = [0, 45, 90, 135, 180, 225, 270, 315];
const UMGEKEHRT_AB = 9; // ab hier ist der Schatten gegeben und das Bild gesucht
const NAMEN = Object.keys(GRUPPEN);
const ALLE = Object.values(GRUPPEN).flatMap(g => g.emoji);

function neueAufgabe(stufe, zufall) {
  const n = ANZAHL[stufe - 1];
  let schatten;
  if (stufe === 1) schatten = zufall.stichprobe(NAMEN, n).map(name => zufall.wahl(GRUPPEN[name].emoji));
  else if (stufe === 2) schatten = zufall.stichprobe(ALLE, n);
  else schatten = zufall.stichprobe(GRUPPEN[zufall.wahl(NAMEN)].emoji, n);
  const richtig = zufall.ganz(0, n - 1);
  const gedreht = schatten.map(() => (stufe >= 8 ? zufall.wahl(ACHTEL) : stufe >= 5 ? zufall.wahl(VIERTEL) : 0));
  if (stufe < 8) {
    return {
      bild: schatten[richtig], schatten, gedreht, richtig,
      ansage: stufe >= 5
        ? 'Welcher Schatten gehört zu dem Bild? Pass auf, die Schatten sind verdreht.'
        : 'Welcher Schatten gehört zu dem Bild? Tippe ihn an.',
    };
  }
  // Ab Stufe 8 sind manche Schatten zusätzlich gespiegelt.
  const gespiegelt = schatten.map(() => zufall.zahl() < 0.5);
  if (stufe < UMGEKEHRT_AB) {
    return {
      bild: schatten[richtig], schatten, gedreht, gespiegelt, richtig,
      ansage: 'Welcher Schatten gehört zu dem Bild? Pass auf, die Schatten sind verdreht und manche gespiegelt.',
    };
  }
  // Umgekehrt: ein verdrehter Schatten, zur Wahl stehen die Bilder. Auf Stufe 10 sind auch die Bilder verdreht.
  return {
    bild: schatten[richtig], schatten, richtig, umgekehrt: true,
    gedreht: schatten.map(() => (stufe >= 10 ? zufall.wahl(VIERTEL) : 0)),
    vorbild: { gedreht: zufall.wahl(ACHTEL), gespiegelt: zufall.zahl() < 0.5 },
    ansage: 'Hier ist ein Schatten. Welches Bild gehört dazu? Tippe es an.',
  };
}

function zeige(aufgabe, flaeche, runde) {
  const um = aufgabe.umgekehrt === true;
  const vorbild = el('div', 'vorbild', bild(aufgabe.bild, um ? { schatten: true, ...aufgabe.vorbild } : {}));
  const karten = aufgabe.schatten.map((emoji, i) => {
    const k = el('button', 'karte', bild(emoji, { schatten: !um, gedreht: aufgabe.gedreht[i], gespiegelt: aufgabe.gespiegelt?.[i] }));
    k.type = 'button';
    k.addEventListener('click', () => {
      if (i !== aufgabe.richtig) { runde.fehler(k); return; }
      k.classList.add('gefunden');
      (um ? vorbild : k).firstChild.classList.remove('schatten'); // der Schatten bekommt Farbe
      runde.richtig();
    });
    return k;
  });
  flaeche.append(el('div', 'spalte', [vorbild, el('div', `kartenzeile n${karten.length}`, karten)]));
  runde.hand(karten[aufgabe.richtig], 'tippen');
  return { hilfe: () => blinke(karten[aufgabe.richtig]) };
}

export default { id: 'schatten', symbol: '👤', farbe: '#8c9eff', neueAufgabe, zeige };
