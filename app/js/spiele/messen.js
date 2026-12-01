// Spiel: Messen und Uhr. Länger und kürzer, mehr und weniger, schwerer und leichter, volle Stunden.
import { el, bild } from '../kern/dom.js';
import { FARBEN } from '../kern/formen.js';
import { zahlwort } from '../kern/sprechen.js';
import { eineRichtige } from '../kern/auswahl.js';

const STIFTFARBEN = ['rot', 'blau', 'gruen', 'orange', 'lila'];
// Von leicht nach schwer; die Waage vergleicht nur Dinge, die weit genug auseinanderliegen.
const GEWICHTE = [['🪶', 1], ['🍓', 2], ['🍎', 3], ['🧸', 4], ['🐱', 5], ['🐶', 6], ['🚲', 7], ['🚗', 8], ['🐘', 9]];

// n Werte zwischen min und max, je mindestens abstand auseinander, in zufälliger Reihenfolge.
function werteMitAbstand(n, min, max, abstand, zufall) {
  const frei = max - min - abstand * (n - 1);
  const schnitte = Array.from({ length: n }, () => zufall.ganz(0, frei)).sort((a, b) => a - b);
  return zufall.mische(schnitte.map((s, i) => min + s + abstand * i));
}

function laenge(stufe, zufall) {
  const n = stufe === 1 ? 3 : 4;
  const laengen = werteMitAbstand(n, 20, 100, stufe === 1 ? 25 : 12, zufall);
  const frage = stufe === 1 || zufall.zahl() < 0.5 ? 'laengsten' : 'kuerzesten';
  const ziel = frage === 'laengsten' ? Math.max(...laengen) : Math.min(...laengen);
  return {
    art: 'laenge', laengen, farben: zufall.stichprobe(STIFTFARBEN, n), frage, richtig: laengen.indexOf(ziel),
    ansage: frage === 'laengsten' ? 'Welcher Stift ist am längsten?' : 'Welcher Stift ist am kürzesten?',
    erklaerung: frage === 'laengsten'
      ? 'Dieser Stift ist am längsten. Alle fangen links an, und er reicht am weitesten.'
      : 'Dieser Stift ist am kürzesten. Alle fangen links an, und er hört am frühesten auf.',
  };
}

function voll(zufall) {
  const fuellung = werteMitAbstand(3, 15, 95, 15, zufall);
  const frage = zufall.zahl() < 0.5 ? 'meisten' : 'wenigsten';
  const ziel = frage === 'meisten' ? Math.max(...fuellung) : Math.min(...fuellung);
  return {
    art: 'voll', fuellung, frage, richtig: fuellung.indexOf(ziel),
    ansage: frage === 'meisten' ? 'In welchem Glas ist am meisten Saft?' : 'In welchem Glas ist am wenigsten Saft?',
    erklaerung: frage === 'meisten'
      ? 'In diesem Glas ist am meisten. Der Saft steht hier am höchsten.'
      : 'In diesem Glas ist am wenigsten. Der Saft steht hier am niedrigsten.',
  };
}

function waage(zufall) {
  const i = zufall.ganz(0, GEWICHTE.length - 3), j = zufall.ganz(i + 2, GEWICHTE.length - 1);
  const [leicht, schwer] = [GEWICHTE[i], GEWICHTE[j]];
  const schwerLinks = zufall.zahl() < 0.5;
  const seite = ([emoji, gewicht]) => ({ emoji, gewicht });
  return {
    art: 'waage', links: seite(schwerLinks ? schwer : leicht), rechts: seite(schwerLinks ? leicht : schwer),
    schwerer: schwerLinks ? 'links' : 'rechts',
    ansage: 'Schau auf die Waage. Was ist schwerer? Tippe es an.',
    erklaerung: 'Diese Seite geht nach unten. Was unten ist, ist schwerer.',
  };
}

function uhr(zufall, uhrenZurWahl) {
  const stunde = zufall.ganz(1, 12);
  const andere = zufall.stichprobe(Array.from({ length: 12 }, (_, i) => i + 1).filter(h => h !== stunde), 2);
  const auswahl = uhrenZurWahl ? zufall.mische([stunde, ...andere]) : [stunde, ...andere].sort((a, b) => a - b);
  return {
    art: uhrenZurWahl ? 'uhrwahl' : 'uhr', stunde, auswahl, richtig: auswahl.indexOf(stunde),
    ansage: uhrenZurWahl ? `Welche Uhr zeigt ${stunde} Uhr?` : 'Wie spät ist es? Schau auf den kleinen Zeiger.',
    erklaerung: `Der große Zeiger steht oben, der kleine zeigt auf die ${zahlwort(stunde)}. Es ist ${stunde} Uhr.`,
    warum: auswahl.map(h => (uhrenZurWahl ? `Diese Uhr zeigt ${h} Uhr.` : `Das ist die ${zahlwort(h)}.`)),
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 2) return laenge(stufe, zufall);
  if (stufe === 3) return zufall.zahl() < 0.5 ? voll(zufall) : waage(zufall);
  return uhr(zufall, stufe === 5);
}

const knopf = (klasse, inhalt) => { const k = el('button', `karte ${klasse}`, inhalt); k.type = 'button'; return k; };

// Zifferblatt für eine volle Stunde.
function uhrBild(stunde) {
  const zahlen = Array.from({ length: 12 }, (_, i) => {
    const w = ((i + 1) * 30 - 90) * Math.PI / 180;
    return `<text x="${50 + 37 * Math.cos(w)}" y="${50 + 37 * Math.sin(w)}" class="uhrzahl">${i + 1}</text>`;
  }).join('');
  const w = (stunde * 30 - 90) * Math.PI / 180;
  const b = el('span', 'uhrbild');
  b.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" class="uhrrand"/>${zahlen}`
    + `<line x1="50" y1="50" x2="50" y2="14" class="uhrgross"/>`
    + `<line x1="50" y1="50" x2="${50 + 24 * Math.cos(w)}" y2="${50 + 24 * Math.sin(w)}" class="uhrklein"/>`
    + `<circle cx="50" cy="50" r="3.5" class="uhrmitte"/></svg>`;
  return b;
}

function zeige(aufgabe, flaeche, runde) {
  if (aufgabe.art === 'laenge') {
    const stifte = aufgabe.laengen.map((l, i) => {
      const s = knopf('stift', el('span', 'stiftkoerper'));
      s.style.setProperty('--lang', `${l}%`);
      s.style.setProperty('--farbe', FARBEN[aufgabe.farben[i]]);
      return s;
    });
    flaeche.append(el('div', 'stiftfeld', stifte));
    return { hilfe: eineRichtige(stifte, aufgabe.richtig, runde) };
  }
  if (aufgabe.art === 'voll') {
    const glaeser = aufgabe.fuellung.map((f) => {
      const g = knopf('glas', el('span', 'saft'));
      g.style.setProperty('--voll', `${f}%`);
      return g;
    });
    flaeche.append(el('div', 'kartenzeile n3 glaeser', glaeser));
    return { hilfe: eineRichtige(glaeser, aufgabe.richtig, runde) };
  }
  if (aufgabe.art === 'waage') {
    const seiten = [aufgabe.links, aufgabe.rechts].map(s => knopf('waagschale', bild(s.emoji)));
    const balken = el('div', `waagebalken ${aufgabe.schwerer}`, seiten);
    flaeche.append(el('div', 'waage', [balken, el('div', 'waagefuss')]));
    return { hilfe: eineRichtige(seiten, aufgabe.schwerer === 'links' ? 0 : 1, runde) };
  }
  if (aufgabe.art === 'uhr') {
    const knoepfe = aufgabe.auswahl.map((h) => { const k = knopf('buchstabenkarte', String(h)); return k; });
    flaeche.append(el('div', 'spalte', [el('div', 'grosseuhr', uhrBild(aufgabe.stunde)), el('div', 'kartenzeile n3', knoepfe)]));
    return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
  }
  const uhren = aufgabe.auswahl.map(h => knopf('uhrkarte', uhrBild(h)));
  flaeche.append(el('div', 'spalte', [el('div', 'vorbild buchstabe', String(aufgabe.stunde)), el('div', 'kartenzeile n3', uhren)]));
  return { hilfe: eineRichtige(uhren, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'messen', symbol: '📏', farbe: '#9be0c6', neueAufgabe, zeige };
