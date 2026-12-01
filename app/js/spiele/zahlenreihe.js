// Spiel: Zahlenreihe. Vorwärts und rückwärts zählen: Welche Zahl fehlt?
import { el } from '../kern/dom.js';
import { zahlKnopf } from '../kern/formen.js';
import { zahlwort } from '../kern/sprechen.js';
import { eineRichtige } from '../kern/auswahl.js';

// [größte Zahl, Länge der Reihe, mögliche Schritte]. Rückwärts kommt schon auf Stufe 2.
const STUFEN = [[5, 4, [1]], [5, 4, [-1]], [10, 5, [1, -1]], [20, 5, [1, -1]], [30, 5, [2, -2, 5]]];

function neueAufgabe(stufe, zufall) {
  const [max, laenge, schritte] = STUFEN[stufe - 1];
  const schritt = zufall.wahl(schritte);
  const spanne = Math.abs(schritt) * (laenge - 1);
  // Bei Fünferschritten bei 0, 5 oder 10 beginnen, damit glatte Zahlen entstehen.
  const kleinste = schritt === 5 ? zufall.wahl([0, 5, 10]) : zufall.ganz(stufe <= 2 ? 1 : 0, max - spanne);
  const anfang = schritt > 0 ? kleinste : kleinste + spanne;
  const folge = Array.from({ length: laenge }, (_, i) => anfang + i * schritt);
  const luecke = zufall.ganz(stufe <= 2 ? 1 : 0, laenge - 1);

  const richtig = folge[luecke], nah = [];
  for (const d of [-2, -1, 1, 2]) {
    const n = richtig + d * (Math.abs(schritt) === 5 ? 5 : 1);
    if (n >= 0 && !folge.includes(n)) nah.push(n);
  }
  for (let n = richtig + 3; nah.length < 2; n++) if (!folge.includes(n)) nah.push(n);
  const auswahl = [richtig, ...zufall.stichprobe(nah, 2)].sort((a, b) => a - b);

  return {
    art: schritt === 1 ? 'vor' : schritt === -1 ? 'zurueck' : 'sprung',
    folge, luecke, schritt, auswahl,
    ansage: schritt === 1 ? 'Welche Zahl fehlt in der Reihe?' : schritt === -1
      ? 'Hier wird rückwärts gezählt. Welche Zahl fehlt?' : 'Die Zahlen machen Sprünge. Welche Zahl fehlt?',
    erklaerung: `${folge.map(zahlwort).join(', ')}. Es fehlt die ${zahlwort(richtig)}.`,
  };
}

function zeige(aufgabe, flaeche, runde) {
  const platz = el('span', 'reihenzahl luecke', '?');
  const felder = aufgabe.folge.map((n, i) => (i === aufgabe.luecke ? platz : el('span', 'reihenzahl', String(n))));
  const reihe = el('div', 'zahlenreihe', felder);
  const mitPunkten = runde.einstellungen.punkte && Math.max(...aufgabe.auswahl) <= 10;
  const knoepfe = aufgabe.auswahl.map(n => zahlKnopf(n, mitPunkten));
  flaeche.append(el('div', 'spalte', [reihe, el('div', 'zahlenzeile', knoepfe)]));
  const richtig = aufgabe.folge[aufgabe.luecke];
  return {
    hilfe: eineRichtige(knoepfe, aufgabe.auswahl.indexOf(richtig), runde, () => {
      platz.textContent = String(richtig);
      platz.classList.remove('luecke');
    }, aufgabe.auswahl.map(n => `Das ist die ${zahlwort(n)}.`)),
    // Beim Vorlesen der Reihe leuchtet jede Zahl der Reihe nach auf.
    erklaere: () => felder.forEach((f, i) => setTimeout(() => { if (f.isConnected) { f.classList.add('gelesen'); setTimeout(() => f.classList.remove('gelesen'), 520); } }, 560 * i)),
  };
}

export default { id: 'zahlenreihe', symbol: '🔟', farbe: '#a5b4fc', neueAufgabe, zeige };
