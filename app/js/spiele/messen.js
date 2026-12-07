// Spiel: Messen und Uhr. Länger und kürzer, mehr und weniger, schwerer und leichter, volle Stunden.
import { el, bild } from '../kern/dom.js';
import { FARBEN } from '../kern/formen.js';
import { zahlwort, zahl } from '../kern/sprechen.js';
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
  const n = stufe === 1 ? 3 : stufe >= 6 ? 5 : 4;
  const laengen = werteMitAbstand(n, 20, 100, stufe === 1 ? 25 : stufe >= 6 ? 8 : 12, zufall);
  const frage = stufe === 1 || zufall.zahl() < 0.5 ? 'laengsten' : 'kuerzesten';
  const ziel = frage === 'laengsten' ? Math.max(...laengen) : Math.min(...laengen);
  return {
    art: 'laenge', laengen, farben: zufall.stichprobe(STIFTFARBEN, n), frage, richtig: laengen.indexOf(ziel),
    ansage: frage === 'laengsten' ? 'Welcher Stift ist am längsten?' : 'Welcher Stift ist am kürzesten?',
    erklaerung: frage === 'laengsten'
      ? 'Er reicht am weitesten.'
      : 'Er hört am frühesten auf.',
  };
}

function voll(zufall, eng = false) {
  const fuellung = eng ? werteMitAbstand(4, 15, 95, 10, zufall) : werteMitAbstand(3, 15, 95, 15, zufall);
  const frage = zufall.zahl() < 0.5 ? 'meisten' : 'wenigsten';
  const ziel = frage === 'meisten' ? Math.max(...fuellung) : Math.min(...fuellung);
  return {
    art: 'voll', fuellung, frage, richtig: fuellung.indexOf(ziel),
    ansage: frage === 'meisten' ? 'In welchem Glas ist am meisten Saft?' : 'In welchem Glas ist am wenigsten Saft?',
    erklaerung: frage === 'meisten'
      ? 'Hier steht der Saft am höchsten.'
      : 'Hier steht der Saft am niedrigsten.',
  };
}

function waage(zufall, eng = false) {
  // Eng: zwei Dinge, die fast gleich schwer sind. Die Waage neigt sich dann nur wenig.
  const i = zufall.ganz(0, GEWICHTE.length - 3), j = eng ? i + 1 : zufall.ganz(i + 2, GEWICHTE.length - 1);
  const [leicht, schwer] = [GEWICHTE[i], GEWICHTE[j]];
  const schwerLinks = zufall.zahl() < 0.5;
  const seite = ([emoji, gewicht]) => ({ emoji, gewicht });
  return {
    art: 'waage', links: seite(schwerLinks ? schwer : leicht), rechts: seite(schwerLinks ? leicht : schwer),
    schwerer: schwerLinks ? 'links' : 'rechts', knapp: eng,
    ansage: 'Schau auf die Waage. Was ist schwerer? Tippe es an.',
    erklaerung: 'Was unten ist, ist schwerer.',
  };
}

function uhr(zufall, uhrenZurWahl, anzahl = 3) {
  const stunde = zufall.ganz(1, 12);
  const andere = zufall.stichprobe(Array.from({ length: 12 }, (_, i) => i + 1).filter(h => h !== stunde), anzahl - 1);
  const auswahl = uhrenZurWahl ? zufall.mische([stunde, ...andere]) : [stunde, ...andere].sort((a, b) => a - b);
  return {
    art: uhrenZurWahl ? 'uhrwahl' : 'uhr', stunde, auswahl, richtig: auswahl.indexOf(stunde),
    ansage: uhrenZurWahl ? `Welche Uhr zeigt ${stunde} Uhr?` : 'Wie spät ist es? Schau auf den kleinen Zeiger.',
    erklaerung: `Der kleine Zeiger zeigt auf die ${zahlwort(stunde)}. Es ist ${stunde} Uhr.`,
    warum: auswahl.map(h => (uhrenZurWahl ? `Diese Uhr zeigt ${h} Uhr.` : `Das ist die ${zahlwort(h)}.`)),
  };
}

const vorher = (stunde) => (stunde === 1 ? 12 : stunde - 1);
const zeitwort = (z) => (z.halb ? `halb ${zahl(z.stunde)}` : `${z.stunde} Uhr`);

// Halbe Stunden lesen: „halb drei" heißt, der kleine Zeiger ist auf halbem Weg von der Zwei zur Drei.
// Zur Wahl stehen Zahlen; die Zahl, von der der Zeiger herkommt, liegt als Falle dabei.
function halb(zufall, ohneZahlen = false) {
  const stunde = zufall.ganz(1, 12);
  const dritte = zufall.wahl(Array.from({ length: 12 }, (_, i) => i + 1).filter(h => h !== stunde && h !== vorher(stunde)));
  const auswahl = [stunde, vorher(stunde), dritte].sort((a, b) => a - b);
  return {
    art: 'uhr', halb: true, ohneZahlen, stunde, auswahl, richtig: auswahl.indexOf(stunde),
    ansage: 'Der große Zeiger zeigt nach unten. Es ist halb. Halb wie viel? Schau, zu welcher Zahl der kleine Zeiger unterwegs ist.',
    erklaerung: `Der kleine Zeiger ist auf dem Weg zur ${zahlwort(stunde)}. Es ist halb ${zahl(stunde)}.`,
    warum: auswahl.map(h => `Das ist die ${zahlwort(h)}.`),
  };
}

// Die passende Uhr finden, volle und halbe Stunden. Fallen: dieselbe Stunde voll statt halb
// und die halbe Stunde danach (der Zeiger steht dann hinter der Zahl statt davor).
function uhrwahl(zufall, { mitVollen = false, ohneZahlen = false } = {}) {
  const stunde = zufall.ganz(1, 12), istHalb = !mitVollen || zufall.zahl() < 0.6;
  const danach = stunde === 12 ? 1 : stunde + 1;
  const fallen = [{ stunde, halb: !istHalb }, { stunde: danach, halb: istHalb }];
  const fremde = zufall.stichprobe(Array.from({ length: 12 }, (_, i) => i + 1).filter(h => h !== stunde && h !== danach), 1)
    .map(h => ({ stunde: h, halb: istHalb }));
  const ziel = { stunde, halb: istHalb };
  const auswahl = zufall.mische([ziel, ...fallen, ...fremde]);
  return {
    art: 'uhrwahl', halb: istHalb, ohneZahlen, stunde, auswahl, richtig: auswahl.indexOf(ziel),
    ansage: `Welche Uhr zeigt ${zeitwort(ziel)}?`,
    erklaerung: istHalb
      ? `Der große Zeiger zeigt nach unten. Der kleine Zeiger ist auf dem Weg zur ${zahlwort(stunde)}. Es ist halb ${zahl(stunde)}.`
      : `Der kleine Zeiger zeigt auf die ${zahlwort(stunde)}. Es ist ${stunde} Uhr.`,
    warum: auswahl.map(z => `Diese Uhr zeigt ${zeitwort(z)}.`),
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe <= 2) return laenge(stufe, zufall);
  if (stufe === 3) return zufall.zahl() < 0.5 ? voll(zufall) : waage(zufall);
  if (stufe <= 5) return uhr(zufall, stufe === 5);
  if (stufe === 6) { const w = zufall.zahl(); return w < 0.34 ? laenge(stufe, zufall) : w < 0.67 ? voll(zufall, true) : waage(zufall, true); }
  if (stufe === 7) return uhr(zufall, true, 4);
  if (stufe === 8) return halb(zufall);
  if (stufe === 9) return uhrwahl(zufall);
  return zufall.zahl() < 0.4 ? halb(zufall, true) : uhrwahl(zufall, { mitVollen: true, ohneZahlen: true });
}

const knopf = (klasse, inhalt) => { const k = el('button', `karte ${klasse}`, inhalt); k.type = 'button'; return k; };

// Zifferblatt für eine volle oder halbe Stunde. Ohne Zahlen stehen nur Striche am Rand.
function uhrBild(stunde, { halb = false, ohneZahlen = false } = {}) {
  const zahlen = Array.from({ length: 12 }, (_, i) => {
    const w = ((i + 1) * 30 - 90) * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
    return ohneZahlen
      ? `<line x1="${50 + 34 * c}" y1="${50 + 34 * s}" x2="${50 + 42 * c}" y2="${50 + 42 * s}" class="uhrstrich${(i + 1) % 3 ? '' : ' dick'}"/>`
      : `<text x="${50 + 37 * c}" y="${50 + 37 * s}" class="uhrzahl">${i + 1}</text>`;
  }).join('');
  const w = ((halb ? stunde - 0.5 : stunde) * 30 - 90) * Math.PI / 180;
  const b = el('span', 'uhrbild');
  b.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" class="uhrrand"/>${zahlen}`
    + `<line x1="50" y1="50" x2="50" y2="${halb ? 86 : 14}" class="uhrgross"/>`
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
    flaeche.append(el('div', `kartenzeile n${glaeser.length} glaeser`, glaeser));
    return { hilfe: eineRichtige(glaeser, aufgabe.richtig, runde) };
  }
  if (aufgabe.art === 'waage') {
    const seiten = [aufgabe.links, aufgabe.rechts].map(s => knopf('waagschale', bild(s.emoji)));
    const balken = el('div', `waagebalken ${aufgabe.schwerer}${aufgabe.knapp ? ' knapp' : ''}`, seiten);
    flaeche.append(el('div', 'waage', [balken, el('div', 'waagefuss')]));
    return { hilfe: eineRichtige(seiten, aufgabe.schwerer === 'links' ? 0 : 1, runde) };
  }
  if (aufgabe.art === 'uhr') {
    const knoepfe = aufgabe.auswahl.map((h) => { const k = knopf('buchstabenkarte', String(h)); return k; });
    flaeche.append(el('div', 'spalte', [el('div', 'grosseuhr', uhrBild(aufgabe.stunde, aufgabe)), el('div', 'kartenzeile n3', knoepfe)]));
    return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
  }
  // Zur Wahl stehen Stunden (Zahl) oder, ab Stufe 9, Zeiten mit voll oder halb.
  const zeit = (h) => (typeof h === 'number' ? { stunde: h, halb: false } : h);
  const uhren = aufgabe.auswahl.map(h => knopf('uhrkarte', uhrBild(zeit(h).stunde, { halb: zeit(h).halb, ohneZahlen: aufgabe.ohneZahlen })));
  const vorbild = el('div', `vorbild buchstabe${aufgabe.halb ? ' halbzeit' : ''}`, aufgabe.halb ? `½ ${aufgabe.stunde}` : String(aufgabe.stunde));
  flaeche.append(el('div', 'spalte', [vorbild, el('div', `kartenzeile n${uhren.length} uhren`, uhren)]));
  return { hilfe: eineRichtige(uhren, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'messen', symbol: '📏', farbe: '#9be0c6', neueAufgabe, zeige };
