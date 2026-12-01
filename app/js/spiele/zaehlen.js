// Spiel: Zählen, Vergleichen und erstes Rechnen mit Bildern.
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { zahlKnopf } from '../kern/formen.js';
import { zahlwort } from '../kern/sprechen.js';

const DINGE = ['🍎', '🐑', '⭐', '🐟', '🚗', '🎈', '🌼', '🐞', '⚽', '🍓'];
const LAUT_ZAEHLEN_BIS = 12; // darüber wäre das Vorzählen zu lang

// Drei aufsteigende Zahlen in der Nähe der richtigen, die richtige ist dabei.
function auswahlUm(richtig, min, max, zufall) {
  const nah = [];
  for (let n = richtig - 3; n <= richtig + 3; n++) if (n !== richtig && n >= min && n <= max) nah.push(n);
  return [richtig, ...zufall.stichprobe(nah, 2)].sort((a, b) => a - b);
}
const vorgezaehlt = (n) => Array.from({ length: n }, (_, i) => zahlwort(i + 1)).join(', ');

function zaehle(zufall, min, max) {
  const anzahl = zufall.ganz(min, max);
  return {
    art: 'zaehle', emoji: zufall.wahl(DINGE), anzahl, auswahl: auswahlUm(anzahl, 1, max, zufall),
    ansage: 'Wie viele sind es? Zähle und tippe die Zahl an.',
    erklaerung: anzahl <= LAUT_ZAEHLEN_BIS ? `${vorgezaehlt(anzahl)}. Es sind ${zahlwort(anzahl)}.` : `Es sind ${zahlwort(anzahl)}.`,
    lernt: { art: 'zahlen', ding: String(anzahl) },
  };
}

function mehr(zufall, min, max, hoechsterUnterschied) {
  const unterschied = zufall.ganz(1, Math.min(hoechsterUnterschied, max - min));
  const klein = zufall.ganz(min, max - unterschied), gross = klein + unterschied;
  const [a, b] = zufall.stichprobe(DINGE, 2);
  const grossLinks = zufall.zahl() < 0.5;
  const links = grossLinks ? gross : klein, rechts = grossLinks ? klein : gross;
  return {
    art: 'mehr',
    links: { emoji: a, anzahl: links },
    rechts: { emoji: b, anzahl: rechts },
    richtig: grossLinks ? 'links' : 'rechts',
    ansage: 'Wo sind mehr? Tippe die Seite an, auf der mehr sind.',
    erklaerung: `Links sind ${zahlwort(links)}, rechts sind ${zahlwort(rechts)}. ${zahlwort(gross)} ist mehr als ${zahlwort(klein)}.`,
  };
}

function plus(zufall) {
  const a = zufall.ganz(1, 9), b = zufall.ganz(1, 10 - a);
  return {
    art: 'plus', emoji: zufall.wahl(DINGE), a, b, ergebnis: a + b, auswahl: auswahlUm(a + b, 1, 12, zufall),
    ansage: 'Wie viele sind es zusammen?',
    erklaerung: `${zahlwort(a)} und ${zahlwort(b)} sind zusammen ${zahlwort(a + b)}.`,
    lernt: { art: 'zahlen', ding: String(a + b) },
  };
}

function minus(zufall) {
  const a = zufall.ganz(2, 10), b = zufall.ganz(1, a);
  return {
    art: 'minus', emoji: zufall.wahl(DINGE), a, b, ergebnis: a - b, auswahl: auswahlUm(a - b, 0, 10, zufall),
    ansage: 'Einige gehen weg. Wie viele bleiben übrig?',
    erklaerung: `Es waren ${zahlwort(a)}. ${zahlwort(b)} gehen weg. Es bleiben ${zahlwort(a - b)}.`,
    lernt: { art: 'zahlen', ding: String(a - b) },
  };
}

function neueAufgabe(stufe, zufall) {
  const w = zufall.zahl();
  if (stufe === 1) return zaehle(zufall, 1, 5);
  if (stufe === 2) return w < 0.6 ? zaehle(zufall, 3, 10) : mehr(zufall, 1, 10, 5);
  if (stufe === 3) return w < 0.5 ? zaehle(zufall, 5, 12) : mehr(zufall, 1, 12, 2);
  if (stufe === 4) return w < 0.5 ? zaehle(zufall, 8, 20) : plus(zufall);
  return w < 0.3 ? mehr(zufall, 8, 20, 1) : w < 0.65 ? plus(zufall) : minus(zufall);
}

// Eine Menge von Dingen. Antippen zählt mit: Das Ding bekommt seine Nummer.
// zaehler wird geteilt, wenn zwei Mengen zusammengezählt werden sollen.
function menge(emoji, anzahl, { durchgestrichen = 0, zaehlbar = true, zaehler = { n: 0 } } = {}) {
  const m = el('div', 'menge');
  const nummeriere = (d) => {
    if (d.dataset.nr) return;
    d.dataset.nr = String(++zaehler.n);
    d.classList.add('gezaehlt');
  };
  for (let i = 0; i < anzahl; i++) {
    const d = el('span', 'zaehlding', bild(emoji));
    if (i >= anzahl - durchgestrichen) d.classList.add('weg');
    else if (zaehlbar) d.addEventListener('pointerdown', () => nummeriere(d));
    m.append(d);
  }
  // Zum Erklären: zählt alle Dinge der Reihe nach sichtbar durch.
  m.zaehleDurch = (verzoegerung = 0, takt = 420) => {
    const dinge = [...m.children].filter(d => !d.classList.contains('weg'));
    dinge.forEach((d, i) => setTimeout(() => {
      if (!d.isConnected) return;
      delete d.dataset.nr;
      if (i === 0 && verzoegerung === 0) zaehler.n = 0;
      nummeriere(d);
    }, verzoegerung + takt * i));
    return verzoegerung + takt * dinge.length;
  };
  return m;
}

function zeige(aufgabe, flaeche, runde) {
  if (aufgabe.art === 'mehr') {
    const mengen = ['links', 'rechts'].map(name => menge(aufgabe[name].emoji, aufgabe[name].anzahl, { zaehlbar: false }));
    const seiten = ['links', 'rechts'].map((name, i) => {
      const s = el('button', 'mehrseite', mengen[i]);
      s.type = 'button';
      s.addEventListener('click', () => {
        if (name !== aufgabe.richtig) { runde.fehler(s, 'Zähle beide Seiten.'); return; }
        s.classList.add('gefunden');
        runde.richtig();
      });
      return s;
    });
    flaeche.append(el('div', 'mehrfeld', seiten));
    const ziel = seiten[aufgabe.richtig === 'links' ? 0 : 1];
    return { hilfe: () => blinke(ziel), erklaere: () => mengen.forEach(m => m.zaehleDurch(0, 180)) };
  }

  let oben, erklaere;
  if (aufgabe.art === 'zaehle') {
    oben = menge(aufgabe.emoji, aufgabe.anzahl);
    erklaere = () => oben.zaehleDurch(0, aufgabe.anzahl <= LAUT_ZAEHLEN_BIS ? 420 : 120);
  } else if (aufgabe.art === 'plus') {
    const zaehler = { n: 0 };
    const [a, b] = [menge(aufgabe.emoji, aufgabe.a, { zaehler }), menge(aufgabe.emoji, aufgabe.b, { zaehler })];
    oben = el('div', 'rechnung', [a, el('span', 'rechenzeichen', '+'), b]);
    erklaere = () => { zaehler.n = 0; [...a.children, ...b.children].forEach(d => { delete d.dataset.nr; }); b.zaehleDurch(a.zaehleDurch(1, 260), 260); };
  } else {
    oben = menge(aufgabe.emoji, aufgabe.a, { durchgestrichen: aufgabe.b });
    erklaere = () => oben.zaehleDurch(0, 300);
  }

  const richtig = aufgabe.art === 'zaehle' ? aufgabe.anzahl : aufgabe.ergebnis;
  const knoepfe = aufgabe.auswahl.map((n) => {
    const k = zahlKnopf(n, runde.einstellungen.punkte);
    k.addEventListener('click', () => {
      if (n !== richtig) { runde.fehler(k, `Das ist die ${zahlwort(n)}. Zähle noch einmal.`); return; }
      k.classList.add('gefunden');
      runde.richtig();
    });
    return k;
  });
  flaeche.append(el('div', 'spalte', [oben, el('div', 'zahlenzeile', knoepfe)]));
  const ziel = knoepfe[aufgabe.auswahl.indexOf(richtig)];
  return { hilfe: () => blinke(ziel), erklaere };
}

export default { id: 'zaehlen', symbol: '🍎', farbe: '#7fd1ff', neueAufgabe, zeige };
