// Spiel: Zählen, Vergleichen und erstes Rechnen mit Bildern.
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { zahlKnopf } from '../kern/formen.js';
import { zahlwort, zahl, esSind, sind } from '../kern/sprechen.js';

const DINGE = ['🍎', '🐑', '⭐', '🐟', '🚗', '🎈', '🌼', '🐞', '⚽', '🍓'];
const LAUT_ZAEHLEN_BIS = 12; // darüber wäre das Vorzählen zu lang

// Drei aufsteigende Zahlen in der Nähe der richtigen, die richtige ist dabei.
function auswahlUm(richtig, min, max, zufall, weite = 3) {
  const nah = [];
  for (let n = richtig - weite; n <= richtig + weite; n++) if (n !== richtig && n >= min && n <= max) nah.push(n);
  return [richtig, ...zufall.stichprobe(nah, 2)].sort((a, b) => a - b);
}
const vorgezaehlt = (n) => Array.from({ length: n }, (_, i) => zahlwort(i + 1)).join(', ');

function zaehle(zufall, min, max) {
  const anzahl = zufall.ganz(min, max);
  return {
    art: 'zaehle', emoji: zufall.wahl(DINGE), anzahl, auswahl: auswahlUm(anzahl, 1, max, zufall),
    ansage: 'Wie viele sind es? Zähle und tippe die Zahl an.',
    erklaerung: anzahl <= LAUT_ZAEHLEN_BIS ? `${vorgezaehlt(anzahl)}. ${esSind(anzahl)}.` : `${esSind(anzahl)}.`,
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
    erklaerung: `Links ${sind(links)}, rechts ${sind(rechts)}. ${zahlwort(gross)} ist mehr als ${zahl(klein)}.`,
  };
}

// max: größtes Ergebnis. ueberZehn: Die Summe springt über die Zehn (8 + 5). eng: Die Antworten liegen dicht beieinander.
function plus(zufall, max = 10, { ueberZehn = false, eng = false } = {}) {
  const a = ueberZehn ? zufall.ganz(5, 9) : zufall.ganz(1, max - 1);
  const b = ueberZehn ? zufall.ganz(11 - a, 9) : zufall.ganz(1, max - a);
  return {
    art: 'plus', emoji: zufall.wahl(DINGE), a, b, ergebnis: a + b, auswahl: auswahlUm(a + b, 1, max + 2, zufall, eng ? 2 : 3),
    ansage: 'Wie viele sind es zusammen?',
    erklaerung: `${zahlwort(a)} und ${zahl(b)} sind zusammen ${zahl(a + b)}.`,
  };
}

// Drei Mengen zusammenzählen, höchstens 20. Erklärt wird in zwei Schritten.
function plusDrei(zufall) {
  const a = zufall.ganz(1, 8), b = zufall.ganz(1, 8), c = zufall.ganz(1, Math.min(8, 20 - a - b));
  return {
    art: 'plus', emoji: zufall.wahl(DINGE), a, b, c, ergebnis: a + b + c, auswahl: auswahlUm(a + b + c, 3, 22, zufall, 2),
    ansage: 'Wie viele sind es zusammen?',
    erklaerung: `${zahlwort(a)} und ${zahl(b)} sind ${zahl(a + b)}. ${zahlwort(a + b)} und ${zahl(c)} sind ${zahl(a + b + c)}.`,
  };
}

function minus(zufall, max = 10, { ueberZehn = false, eng = false } = {}) {
  const a = ueberZehn ? zufall.ganz(11, 18) : zufall.ganz(2, max);
  const b = ueberZehn ? zufall.ganz(a - 9, 9) : zufall.ganz(1, a);
  return {
    art: 'minus', emoji: zufall.wahl(DINGE), a, b, ergebnis: a - b, auswahl: auswahlUm(a - b, 0, max, zufall, eng ? 2 : 3),
    ansage: 'Einige gehen weg. Wie viele bleiben übrig?',
    erklaerung: `Es waren ${zahl(a)}. ${b === 1 ? 'Eins geht' : `${zahlwort(b)} gehen`} weg. ${a - b === 0 ? 'Es bleibt keins' : a - b === 1 ? 'Es bleibt eins' : `Es bleiben ${zahl(a - b)}`}.`,
  };
}

function neueAufgabe(stufe, zufall) {
  const w = zufall.zahl();
  if (stufe === 1) return zaehle(zufall, 1, 5);
  if (stufe === 2) return w < 0.6 ? zaehle(zufall, 3, 10) : mehr(zufall, 1, 10, 5);
  if (stufe === 3) return w < 0.5 ? zaehle(zufall, 5, 12) : mehr(zufall, 1, 12, 2);
  if (stufe === 4) return w < 0.5 ? zaehle(zufall, 8, 20) : plus(zufall);
  if (stufe === 5) return w < 0.3 ? mehr(zufall, 8, 20, 1) : w < 0.65 ? plus(zufall) : minus(zufall);
  if (stufe === 6) return w < 0.3 ? mehr(zufall, 12, 20, 1) : w < 0.65 ? plus(zufall, 12) : minus(zufall, 12);
  if (stufe === 7) return w < 0.5 ? plus(zufall, 15) : minus(zufall, 15);
  if (stufe === 8) return w < 0.5 ? plus(zufall, 20, { eng: true }) : minus(zufall, 20, { eng: true });
  const ueber = { ueberZehn: true, eng: true };
  if (stufe === 9) return w < 0.5 ? plus(zufall, 18, ueber) : minus(zufall, 18, ueber);
  return w < 0.5 ? plusDrei(zufall) : w < 0.75 ? plus(zufall, 18, ueber) : minus(zufall, 18, ueber);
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
    const mengen = [aufgabe.a, aufgabe.b, aufgabe.c].filter(Boolean).map(n => menge(aufgabe.emoji, n, { zaehler }));
    oben = el('div', `rechnung teile${mengen.length}`, mengen.flatMap((m, i) => (i ? [el('span', 'rechenzeichen', '+'), m] : [m])));
    erklaere = () => {
      zaehler.n = 0;
      mengen.forEach(m => [...m.children].forEach(d => { delete d.dataset.nr; }));
      mengen.reduce((wann, m) => m.zaehleDurch(wann, 260), 1);
    };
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
