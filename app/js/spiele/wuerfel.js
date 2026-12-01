// Spiel 16: Würfelblick. Punkte auf einen Blick erkennen, ohne einzeln zu zählen.
import { el } from '../kern/dom.js';
import { zahlKnopf } from '../kern/formen.js';
import { eineRichtige } from '../kern/auswahl.js';
import { zahlwort, zahl } from '../kern/sprechen.js';

const SICHTBAR_MS = 1600;
// Welche der neun Stellen eines Würfels tragen einen Punkt?
const AUGEN = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function auswahlUm(richtig, max, zufall) {
  const nah = [];
  for (let n = richtig - 2; n <= richtig + 2; n++) if (n !== richtig && n >= 1 && n <= max) nah.push(n);
  return [richtig, ...zufall.stichprobe(nah, 2)].sort((a, b) => a - b);
}

function neueAufgabe(stufe, zufall) {
  const zwei = stufe === 2 || stufe === 3 || stufe === 5;
  let wuerfel;
  if (!zwei) wuerfel = [zufall.ganz(1, 6)];
  else if (stufe === 2) { const a = zufall.ganz(1, 5); wuerfel = [a, zufall.ganz(1, 6 - a)]; }
  else wuerfel = [zufall.ganz(1, 6), zufall.ganz(1, 6)];
  const ergebnis = wuerfel.reduce((s, w) => s + w, 0);
  const blitz = stufe >= 4;
  return {
    wuerfel, ergebnis, blitz, auswahl: auswahlUm(ergebnis, zwei ? 12 : 6, zufall),
    ansage: (blitz ? 'Schau schnell hin! ' : '') + (zwei ? 'Wie viele Punkte sind es zusammen?' : 'Wie viele Punkte zeigt der Würfel?'),
    art: zwei ? 'zwei' : 'einer',
    erklaerung: zwei ? `${zahlwort(wuerfel[0])} und ${zahl(wuerfel[1])} sind zusammen ${zahl(ergebnis)}.` : ergebnis === 1 ? 'Das ist ein Punkt.' : `Das sind ${zahl(ergebnis)} Punkte.`,
  };
}

function wuerfelBild(augen) {
  const w = el('div', 'wuerfel');
  for (let i = 0; i < 9; i++) w.append(el('i', AUGEN[augen].includes(i) ? 'auge' : ''));
  return w;
}

function zeige(aufgabe, flaeche, runde) {
  const reihe = el('div', 'wuerfelreihe', aufgabe.wuerfel.map(wuerfelBild));
  let uhr = null;
  const zeigeKurz = (ms) => {
    reihe.classList.remove('verdeckt');
    clearTimeout(uhr);
    uhr = setTimeout(() => { if (reihe.isConnected) reihe.classList.add('verdeckt'); }, ms);
  };
  // Ohne Punkte unter den Ziffern, sonst müsste man nur Punkte vergleichen.
  const knoepfe = aufgabe.auswahl.map(n => zahlKnopf(n, false));
  flaeche.append(el('div', 'spalte', [reihe, el('div', 'zahlenzeile', knoepfe)]));
  const aufdecken = () => { clearTimeout(uhr); reihe.classList.remove('verdeckt'); };
  const blinkeRichtige = eineRichtige(knoepfe, aufgabe.auswahl.indexOf(aufgabe.ergebnis), runde, aufdecken,
    aufgabe.auswahl.map(n => `Das ist die ${zahlwort(n)}.`));
  // Wer nicht hingeschaut hat, tippt die verdeckten Würfel an und sieht sie noch einmal kurz.
  reihe.addEventListener('click', () => { if (aufgabe.blitz && reihe.classList.contains('verdeckt')) zeigeKurz(SICHTBAR_MS); });
  if (aufgabe.blitz) zeigeKurz(SICHTBAR_MS + 900); // beim ersten Mal etwas länger: die Ansage läuft noch
  return {
    hilfe() {
      if (aufgabe.blitz && !flaeche.classList.contains('geschafft')) zeigeKurz(3000);
      blinkeRichtige();
    },
    // Beim Erklären liegen die Würfel offen.
    erklaere: aufdecken,
  };
}

export default { id: 'wuerfel', symbol: '🎲', farbe: '#9ad0f5', neueAufgabe, zeige };
