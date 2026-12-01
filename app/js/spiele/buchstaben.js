// Spiel: Buchstaben. Buchstaben hören und finden, Bild zum Buchstaben, groß und klein.
import { WOERTER, BUCHSTABEN, klingenAehnlich, faengtAn } from '../kern/woerter.js';
import { WIE, aufzaehlung } from '../kern/sprechen.js';
import { waehle } from '../kern/lernstand.js';
import { el } from '../kern/dom.js';
import { wortkarte, eineRichtige, nur } from '../kern/auswahl.js';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const ANZAHL = [3, 4, 4, 4, 4];

// Kleinbuchstaben, die Kinder leicht verwechseln (ähnliche Form).
export const VERWECHSLER = {
  a: ['o', 'e'], b: ['d', 'p', 'q'], c: ['e', 'o'], d: ['b', 'p', 'q'], e: ['c', 'a'], f: ['t', 'l'], g: ['q', 'y'],
  h: ['n', 'k'], i: ['l', 'j'], j: ['i', 'g'], k: ['h', 'x'], l: ['i', 't'], m: ['n', 'w'], n: ['m', 'u', 'h'],
  o: ['a', 'c'], p: ['q', 'b', 'd'], q: ['p', 'b', 'd'], r: ['n', 'v'], s: ['z', 'c'], t: ['f', 'l'], u: ['n', 'v'],
  v: ['w', 'u'], w: ['v', 'm'], x: ['k', 'z'], y: ['g', 'v'], z: ['s', 'x'],
};

function mitRichtigem(falsche, richtiges, zufall) {
  const richtig = zufall.ganz(0, falsche.length);
  const auswahl = [...falsche];
  auswahl.splice(richtig, 0, richtiges);
  return { auswahl, richtig };
}
const artikel = (b) => `das ${b}`;

function hoeren(stufe, zufall, lernstand) {
  const b = waehle(lernstand, 'buchstaben', ABC, zufall);
  const falsche = zufall.stichprobe(ABC.filter(x => x !== b), ANZAHL[stufe - 1] - 1);
  const { auswahl, richtig } = mitRichtigem(falsche, b, zufall);
  return {
    art: 'hoeren', buchstabe: b, auswahl, richtig,
    ansage: `Wo ist ${artikel(b)} ? ${b} wie ${WIE[b]}.`,
    erklaerung: `Das ist ${artikel(b)} wie ${WIE[b]}.`,
    warum: auswahl.map(x => `Das ist ein ${x} wie ${WIE[x]}.`),
    lernt: { art: 'buchstaben', ding: b },
  };
}

function bild(zufall, lernstand) {
  const b = waehle(lernstand, 'buchstaben', BUCHSTABEN, zufall);
  const passend = zufall.wahl(WOERTER.filter(w => w.anlaut === b));
  const fremd = (w) => w.anlaut !== b && !klingenAehnlich(w.anlaut, b) && !w.wort.startsWith(b);
  const { auswahl, richtig } = mitRichtigem(zufall.stichprobe(WOERTER.filter(fremd), 3), passend, zufall);
  return {
    art: 'bild', buchstabe: b, auswahl: auswahl.map(nur), richtig,
    ansage: `Das ist ein ${b} . Welches Bild fängt mit ${b} an? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: `${passend.wort} fängt mit ${b} an.`,
    warum: auswahl.map(faengtAn),
    lernt: { art: 'buchstaben', ding: b },
  };
}

// Vier Kleinbuchstaben, darunter der gesuchte und mindestens einer, der ihm ähnlich sieht.
function kleine(b, zufall) {
  const klein = b.toLowerCase();
  const falle = zufall.wahl(VERWECHSLER[klein]);
  const rest = zufall.stichprobe(ABC.map(x => x.toLowerCase()).filter(x => x !== klein && x !== falle), 2);
  return mitRichtigem(zufall.mische([falle, ...rest]), klein, zufall);
}

function klein(zufall, lernstand, nurHoeren) {
  const b = waehle(lernstand, 'buchstaben', ABC, zufall);
  const { auswahl, richtig } = kleine(b, zufall);
  return {
    art: nurHoeren ? 'hoerenklein' : 'klein', buchstabe: b, auswahl, richtig,
    ansage: nurHoeren ? `Wo ist das kleine ${b} ? ${b} wie ${WIE[b]}.` : `Das ist das große ${b} wie ${WIE[b]}. Wo ist das kleine ${b} ?`,
    erklaerung: `Das ist das kleine ${b} . Das große ${b} und das kleine ${b} gehören zusammen.`,
    warum: auswahl.map(x => `Das ist ein kleines ${x.toUpperCase()} .`),
    // Groß und Klein nur der Form nach zuzuordnen (C und c) zeigt nicht, ob das Kind den Buchstaben kennt.
    ...(nurHoeren ? { lernt: { art: 'buchstaben', ding: b } } : {}),
  };
}

function neueAufgabe(stufe, zufall, einstellungen, lernstand) {
  if (stufe <= 2) return hoeren(stufe, zufall, lernstand);
  if (stufe === 3) return bild(zufall, lernstand);
  return klein(zufall, lernstand, stufe === 5);
}

function zeige(aufgabe, flaeche, runde) {
  const hoert = aufgabe.art === 'hoeren' || aufgabe.art === 'hoerenklein';
  const oben = hoert ? el('div', 'vorbild ohr', '👂') : el('div', 'vorbild buchstabe', aufgabe.buchstabe);
  const knoepfe = aufgabe.art === 'bild'
    ? aufgabe.auswahl.map(w => wortkarte(w))
    : aufgabe.auswahl.map((b) => { const k = el('button', 'karte buchstabenkarte schulschrift', b); k.type = 'button'; return k; });
  flaeche.append(el('div', 'spalte', [oben, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'buchstaben', symbol: '🔤', farbe: '#ffd166', neueAufgabe, zeige };
