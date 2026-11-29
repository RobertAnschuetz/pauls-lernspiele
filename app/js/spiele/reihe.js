// Spiel 3: Reihe fortsetzen. Welches Teil gehört in die Lücke?
import { el } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';
import { formSvg } from '../kern/formen.js';

const FORMEN = ['kreis', 'quadrat', 'dreieck', 'stern', 'herz'];
const FARBEN = ['rot', 'gelb', 'blau', 'gruen', 'orange', 'lila'];
const gleich = (a, b) => a.form === b.form && a.farbe === b.farbe && a.groesse === b.groesse;

// Liefert die Teile einer Periode für die gewünschte Musterart.
function periode(art, zufall) {
  const formen = zufall.mische(FORMEN), farben = zufall.mische(FARBEN);
  const teil = (i) => ({ form: formen[i], farbe: farben[i], groesse: 3 });
  const [A, B, C] = [teil(0), teil(1), teil(2)];
  switch (art) {
    case 'AB': return [A, B];
    case 'ABC': return [A, B, C];
    case 'AAB': return [A, A, B];
    case 'ABB': return [A, B, B];
    case 'AABB': return [A, A, B, B];
    case 'wachsen': return [1, 2, 3].map(groesse => ({ ...A, groesse }));
    default: // 'doppelt': Form wechselt im Zweiertakt, Farbe im Dreiertakt
      return [0, 1, 2, 3, 4, 5].map(i => ({ form: formen[i % 2], farbe: farben[i % 3], groesse: 3 }));
  }
}

const ARTEN = [['AB'], ['ABC', 'AAB'], ['ABB', 'AABB', 'wachsen'], ['doppelt'], ['ABB', 'AABB', 'wachsen', 'doppelt']];
const LAENGE = { AB: 7, ABC: 7, AAB: 7, ABB: 7, AABB: 8, wachsen: 7, doppelt: 9 };

function neueAufgabe(stufe, zufall) {
  const art = zufall.wahl(ARTEN[stufe - 1]);
  const p = periode(art, zufall);
  const folge = Array.from({ length: LAENGE[art] }, (_, i) => ({ ...p[i % p.length] }));

  let luecke = folge.length - 1;
  if (stufe === 5) {
    // Mittendrin, aber nur dort, wo dieselbe Stelle der Periode noch einmal zu sehen ist.
    const moeglich = [];
    for (let i = 1; i < folge.length - 1; i++) {
      if (i - p.length >= 0 || i + p.length < folge.length) moeglich.push(i);
    }
    luecke = zufall.wahl(moeglich);
  }

  const loesung = folge[luecke];
  const kandidaten = [];
  const merke = (t) => { if (!gleich(t, loesung) && !kandidaten.some(k => gleich(k, t))) kandidaten.push(t); };
  p.forEach(merke); // zuerst die anderen Teile aus der Reihe
  for (const farbe of zufall.mische(FARBEN)) merke({ ...loesung, farbe });
  for (const form of zufall.mische(FORMEN)) merke({ ...loesung, form });
  if (art === 'wachsen') [1, 2, 3].forEach(groesse => merke({ ...loesung, groesse }));

  const anzahl = stufe >= 4 ? 4 : 3;
  const falsche = kandidaten.slice(0, anzahl - 1);
  const richtig = zufall.ganz(0, anzahl - 1);
  const auswahl = zufall.mische(falsche);
  auswahl.splice(richtig, 0, { ...loesung });

  return {
    folge, periode: p.length, luecke, auswahl, richtig,
    ansage: stufe === 5 ? 'In der Reihe fehlt ein Teil. Welches gehört in die Lücke?' : 'Wie geht die Reihe weiter? Tippe das richtige Teil an.',
  };
}

function zeige(aufgabe, flaeche, runde) {
  const form = (t) => { const s = el('span', 'reihenteil'); s.innerHTML = formSvg(t); return s; };
  const platz = el('span', 'reihenteil luecke');
  const reihe = el('div', `formenreihe n${aufgabe.folge.length}`,
    aufgabe.folge.map((t, i) => (i === aufgabe.luecke ? platz : form(t))));
  const knoepfe = aufgabe.auswahl.map((t, i) => {
    const k = el('button', 'karte formkarte', form(t));
    k.type = 'button';
    k.addEventListener('click', () => {
      if (i !== aufgabe.richtig) { runde.fehler(k); return; }
      platz.innerHTML = formSvg(t);
      platz.classList.remove('luecke');
      platz.classList.add('huepft');
      k.classList.add('gefunden');
      runde.richtig();
    });
    return k;
  });
  flaeche.append(el('div', 'spalte', [reihe, el('div', `kartenzeile n${knoepfe.length}`, knoepfe)]));
  runde.hand(knoepfe[aufgabe.richtig], 'tippen');
  return { hilfe: () => blinke(knoepfe[aufgabe.richtig]) };
}

export default { id: 'reihe', symbol: '🔷', farbe: '#ffc94d', neueAufgabe, zeige };
