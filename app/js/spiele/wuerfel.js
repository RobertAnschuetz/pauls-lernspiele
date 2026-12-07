// Spiel 16: Würfelblick. Punkte auf einen Blick erkennen, ohne einzeln zu zählen.
import { el } from '../kern/dom.js';
import { zahlKnopf } from '../kern/formen.js';
import { eineRichtige } from '../kern/auswahl.js';
import { zahlwort, zahl } from '../kern/sprechen.js';

// Welche der neun Stellen eines Würfels tragen einen Punkt?
const AUGEN = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

// [Würfel, sichtbar in ms (0 = bleibt offen), Antworten eng beieinander]
const STUFEN = [[1, 0], [2, 0], [2, 0], [1, 1600], [2, 1600], [2, 1200], [3, 0], [3, 1600], [3, 1200, true], [3, 900, true]];

function auswahlUm(richtig, min, max, zufall, eng) {
  const nah = [];
  for (let n = richtig - 2; n <= richtig + 2; n++) if (n !== richtig && n >= min && n <= max) nah.push(n);
  // Eng: die beiden nächsten Zahlen (meist eins darunter und eins darüber).
  const andere = eng ? nah.sort((a, b) => Math.abs(a - richtig) - Math.abs(b - richtig)).slice(0, 2) : zufall.stichprobe(nah, 2);
  return [richtig, ...andere].sort((a, b) => a - b);
}

function neueAufgabe(stufe, zufall) {
  const [anzahl, sichtbar, eng = false] = STUFEN[stufe - 1];
  const zwei = anzahl > 1;
  let wuerfel;
  if (stufe === 2) { const a = zufall.ganz(1, 5); wuerfel = [a, zufall.ganz(1, 6 - a)]; }
  else wuerfel = Array.from({ length: anzahl }, () => zufall.ganz(1, 6));
  const ergebnis = wuerfel.reduce((s, w) => s + w, 0);
  const blitz = sichtbar > 0;
  return {
    wuerfel, ergebnis, blitz, sichtbar, auswahl: auswahlUm(ergebnis, anzahl, 6 * anzahl, zufall, eng),
    ansage: (blitz ? 'Schau schnell hin! ' : '') + (zwei ? 'Wie viele Punkte sind es zusammen?' : 'Wie viele Punkte zeigt der Würfel?'),
    art: ['einer', 'zwei', 'drei'][anzahl - 1],
    // Drei Würfel werden in zwei Schritten zusammengezählt.
    erklaerung: anzahl === 3
      ? `${zahlwort(wuerfel[0])} und ${zahl(wuerfel[1])} sind ${zahl(wuerfel[0] + wuerfel[1])}. ${zahlwort(wuerfel[0] + wuerfel[1])} und ${zahl(wuerfel[2])} sind ${zahl(ergebnis)}.`
      : zwei ? `${zahlwort(wuerfel[0])} und ${zahl(wuerfel[1])} sind zusammen ${zahl(ergebnis)}.`
      : ergebnis === 1 ? 'Das ist ein Punkt.' : `Das sind ${zahl(ergebnis)} Punkte.`,
  };
}

function wuerfelBild(augen) {
  const w = el('div', 'wuerfel');
  for (let i = 0; i < 9; i++) w.append(el('i', AUGEN[augen].includes(i) ? 'auge' : ''));
  return w;
}

function zeige(aufgabe, flaeche, runde) {
  const reihe = el('div', `wuerfelreihe n${aufgabe.wuerfel.length}`, aufgabe.wuerfel.map(wuerfelBild));
  const SICHTBAR_MS = aufgabe.sichtbar || 1600;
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
