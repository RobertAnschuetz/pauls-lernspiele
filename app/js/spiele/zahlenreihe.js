// Spiel: Zahlenreihe. Vorwärts und rückwärts zählen: Welche Zahl fehlt?
import { el } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { zahlKnopf } from '../kern/formen.js';
import { zahlwort } from '../kern/sprechen.js';

// [größte Zahl, Länge der Reihe, mögliche Schritte, Lücken]. Rückwärts kommt schon auf Stufe 2.
const STUFEN = [
  [5, 4, [1]], [5, 4, [-1]], [10, 5, [1, -1]], [20, 5, [1, -1]], [30, 5, [2, -2, 5]],
  [30, 6, [2, -2, 5, -5]], [50, 5, [10, 5, -5]], [50, 5, [3, -3, 2, -2]],
  [100, 5, [10, -10, 5, -5, 2, -2]], [100, 6, [10, -10, 5, -5, 3, -3, 2, -2], 2],
];

// Drei aufsteigende Zahlen: die fehlende und zwei, die nah dran liegen, aber nicht in der Reihe stehen.
function auswahlFuer(richtig, folge, schritt, zufall, glatt = 0) {
  // Ab Stufe 6 sind bei Fünfer- und Zehnerschritten auch die falschen Zahlen glatt (…0 oder …5):
  // Sonst verrät schon die Form der Zahl die Lösung.
  if (glatt && Math.abs(schritt) >= 5) {
    const glatte = [];
    for (let n = 0; n <= glatt + 10; n += 5) if (!folge.includes(n)) glatte.push(n);
    glatte.sort((a, b) => Math.abs(a - richtig) - Math.abs(b - richtig) || a - b);
    return [richtig, ...zufall.stichprobe(glatte.slice(0, 3), 2)].sort((a, b) => a - b);
  }
  const nah = [];
  for (const d of [-2, -1, 1, 2]) {
    const n = richtig + d * (Math.abs(schritt) >= 5 ? 5 : 1);
    if (n >= 0 && !folge.includes(n)) nah.push(n);
  }
  for (let n = richtig + 3; nah.length < 2; n++) if (!folge.includes(n)) nah.push(n);
  return [richtig, ...zufall.stichprobe(nah, 2)].sort((a, b) => a - b);
}

function neueAufgabe(stufe, zufall) {
  const [max, laenge, schritte, anzahlLuecken = 1] = STUFEN[stufe - 1];
  const schritt = zufall.wahl(schritte);
  const weite = Math.abs(schritt), spanne = weite * (laenge - 1);
  // Bei Fünfer- und Zehnerschritten auf einer glatten Zahl beginnen (0, 5, 10 …).
  const kleinste = weite >= 5 ? zufall.ganz(0, Math.floor((max - spanne) / weite)) * weite : zufall.ganz(stufe <= 2 ? 1 : 0, max - spanne);
  const anfang = schritt > 0 ? kleinste : kleinste + spanne;
  const folge = Array.from({ length: laenge }, (_, i) => anfang + i * schritt);
  const luecke = zufall.ganz(stufe <= 2 ? 1 : 0, laenge - 1);
  const richtig = folge[luecke];
  const glatt = stufe >= 6 ? max : 0; // ab Stufe 6: glatte Falschantworten, höchstens zehn über dem Zahlenraum
  const auswahl = auswahlFuer(richtig, folge, schritt, zufall, glatt);

  const art = schritt === 1 ? 'vor' : schritt === -1 ? 'zurueck' : 'sprung';
  const frage = schritt === 1 ? 'Welche Zahl fehlt in der Reihe?' : schritt === -1
    ? 'Hier wird rückwärts gezählt. Welche Zahl fehlt?' : 'Die Zahlen machen Sprünge. Welche Zahl fehlt?';
  // Bis Stufe 5 wird die Reihe in einem Zug vorgelesen. Darüber gibt es zu viele verschiedene Reihen:
  // Dort wird sie aus einzelnen Zahlen zusammengesetzt (Naht nach jedem Komma).
  const gelesen = folge.map(zahlwort).join(stufe <= 5 ? ', ' : ', |');
  if (anzahlLuecken === 1) {
    return { art, folge, luecke, schritt, auswahl, ansage: frage, erklaerung: `${gelesen}. Es fehlt die ${zahlwort(richtig)}.` };
  }

  // Zwei Lücken: Die zweite liegt nicht direkt neben der ersten. Gelöst wird von links nach rechts.
  const andere = zufall.wahl(folge.map((_, i) => i).filter(i => Math.abs(i - luecke) > 1));
  const [erste, zweite] = [luecke, andere].sort((a, b) => a - b);
  return {
    art, folge, schritt,
    luecke: erste, auswahl: auswahlFuer(folge[erste], folge, schritt, zufall, glatt),
    weitere: [{ luecke: zweite, auswahl: auswahlFuer(folge[zweite], folge, schritt, zufall, glatt) }],
    ansage: 'Die Zahlen machen Sprünge. Zwei Zahlen fehlen. Finde erst die linke, dann die rechte.',
    erklaerung: `${gelesen}. Es fehlen die ${zahlwort(folge[erste])} |und die ${zahlwort(folge[zweite])}.`,
  };
}

function zeige(aufgabe, flaeche, runde) {
  // Jede Lücke ist ein Schritt: erst die linke, dann die rechte.
  const schritte = [{ luecke: aufgabe.luecke, auswahl: aufgabe.auswahl }, ...(aufgabe.weitere ?? [])];
  const plaetze = new Map(schritte.map(s => [s.luecke, el('span', 'reihenzahl luecke', '?')]));
  const felder = aufgabe.folge.map((n, i) => plaetze.get(i) ?? el('span', 'reihenzahl', String(n)));
  const reihe = el('div', 'zahlenreihe', felder);
  const zeile = el('div', 'zahlenzeile');
  let nr = 0, ziel = null;

  function stelle() {
    const { luecke, auswahl } = schritte[nr];
    const richtig = aufgabe.folge[luecke], platz = plaetze.get(luecke);
    plaetze.forEach(p => p.classList.toggle('dran', p === platz && schritte.length > 1));
    const mitPunkten = runde.einstellungen.punkte && Math.max(...auswahl) <= 10;
    const knoepfe = auswahl.map((n) => {
      const k = zahlKnopf(n, mitPunkten);
      k.addEventListener('click', () => {
        if (n !== richtig) { runde.fehler(k, `Das ist die ${zahlwort(n)}.`); return; }
        platz.textContent = String(richtig);
        platz.classList.remove('luecke', 'dran');
        if (++nr === schritte.length) { k.classList.add('gefunden'); runde.richtig(); return; }
        runde.teilRichtig(platz);
        stelle();
      });
      return k;
    });
    ziel = knoepfe[auswahl.indexOf(richtig)];
    zeile.replaceChildren(...knoepfe);
  }

  stelle();
  flaeche.append(el('div', 'spalte', [reihe, zeile]));
  runde.hand(ziel, 'tippen');
  return {
    hilfe: () => blinke(ziel),
    // Beim Vorlesen der Reihe leuchtet jede Zahl der Reihe nach auf.
    erklaere: () => felder.forEach((f, i) => setTimeout(() => { if (f.isConnected) { f.classList.add('gelesen'); setTimeout(() => f.classList.remove('gelesen'), 520); } }, 560 * i)),
  };
}

export default { id: 'zahlenreihe', symbol: '🔟', farbe: '#a5b4fc', neueAufgabe, zeige };
