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
  const [A, B, C, D] = [teil(0), teil(1), teil(2), teil(3)];
  switch (art) {
    case 'AB': return [A, B];
    case 'ABC': return [A, B, C];
    case 'AAB': return [A, A, B];
    case 'ABB': return [A, B, B];
    case 'AABB': return [A, A, B, B];
    case 'ABCD': return [A, B, C, D];
    case 'AABC': return [A, A, B, C];
    case 'wachsen': return [1, 2, 3].map(groesse => ({ ...A, groesse }));
    // Zwei Formen wechseln sich ab, dabei wächst die Größe im Dreiertakt.
    case 'doppeltgross': return [0, 1, 2, 3, 4, 5].map(i => ({ ...(i % 2 ? B : A), groesse: 1 + (i % 3) }));
    default: // 'doppelt': Form wechselt im Zweiertakt, Farbe im Dreiertakt
      return [0, 1, 2, 3, 4, 5].map(i => ({ form: formen[i % 2], farbe: farben[i % 3], groesse: 3 }));
  }
}

const SCHWER = ['ABB', 'AABB', 'wachsen', 'doppelt'];
const ARTEN = [['AB'], ['ABC', 'AAB'], ['ABB', 'AABB', 'wachsen'], ['doppelt'], SCHWER,
  SCHWER, ['ABCD', 'AABC'], ['doppelt', 'doppeltgross'], [...SCHWER, 'ABCD', 'AABC'], ['doppelt', 'doppeltgross', 'ABCD', 'AABC']];
const LAENGE = { AB: 7, ABC: 7, AAB: 7, ABB: 7, AABB: 8, wachsen: 7, doppelt: 9, ABCD: 9, AABC: 9, doppeltgross: 9 };
const AUSWAHL = [3, 3, 3, 4, 4, 5, 5, 5, 5, 6];
const ZWEI_LUECKEN_AB = 9;

// Die richtige Antwort und falsche, die ihr ähneln: andere Teile der Reihe, andere Farbe, andere Form.
function waehleAus(loesung, p, art, anzahl, zufall) {
  const kandidaten = [];
  const merke = (t) => { if (!gleich(t, loesung) && !kandidaten.some(k => gleich(k, t))) kandidaten.push(t); };
  p.forEach(merke); // zuerst die anderen Teile aus der Reihe
  for (const farbe of zufall.mische(FARBEN)) merke({ ...loesung, farbe });
  for (const form of zufall.mische(FORMEN)) merke({ ...loesung, form });
  if (art === 'wachsen' || art === 'doppeltgross') [1, 2, 3].forEach(groesse => merke({ ...loesung, groesse }));
  // Bei wachsenden Formen gehört die falsche Größe immer zu den Fallen.
  const falsche = art === 'doppeltgross' ? zufall.mische(kandidaten).slice(0, anzahl - 1) : kandidaten.slice(0, anzahl - 1);
  const richtig = zufall.ganz(0, anzahl - 1);
  const auswahl = zufall.mische(falsche);
  auswahl.splice(richtig, 0, { ...loesung });
  return { auswahl, richtig };
}

function neueAufgabe(stufe, zufall) {
  const art = zufall.wahl(ARTEN[stufe - 1]);
  const p = periode(art, zufall);
  const folge = Array.from({ length: LAENGE[art] }, (_, i) => ({ ...p[i % p.length] }));

  // Mittendrin geht nur dort, wo dieselbe Stelle der Periode noch einmal zu sehen ist.
  const sichtbar = (i, ohne) => [i - p.length, i + p.length].some(j => j >= 0 && j < folge.length && j !== ohne);
  let luecke = folge.length - 1, zweite = -1;
  if (stufe >= 5) {
    const moeglich = [];
    for (let i = 1; i < folge.length - 1; i++) if (sichtbar(i, -1)) moeglich.push(i);
    luecke = zufall.wahl(moeglich);
  }
  if (stufe >= ZWEI_LUECKEN_AB) {
    // Die zweite Lücke liegt nicht direkt daneben, und keine der beiden verdeckt den Hinweis auf die andere.
    const moeglich = folge.map((_, i) => i).filter(i => Math.abs(i - luecke) > 1 && sichtbar(i, luecke) && sichtbar(luecke, i));
    if (moeglich.length) {
      zweite = zufall.wahl(moeglich);
      if (zweite < luecke) [luecke, zweite] = [zweite, luecke];
    }
  }

  const anzahl = AUSWAHL[stufe - 1];
  const erste = waehleAus(folge[luecke], p, art, anzahl, zufall);
  const weitere = zweite === -1 ? [] : [{ luecke: zweite, ...waehleAus(folge[zweite], p, art, anzahl, zufall) }];
  return {
    folge, periode: p.length, luecke, ...erste, ...(weitere.length ? { weitere } : {}),
    ansage: weitere.length ? 'In der Reihe fehlen zwei Teile. Fülle erst die linke Lücke, dann die rechte.'
      : stufe >= 5 ? 'In der Reihe fehlt ein Teil. Welches gehört in die Lücke?' : 'Wie geht die Reihe weiter? Tippe das richtige Teil an.',
  };
}

function zeige(aufgabe, flaeche, runde) {
  const form = (t) => { const s = el('span', 'reihenteil'); s.innerHTML = formSvg(t); return s; };
  // Jede Lücke ist ein Schritt: erst die linke, dann die rechte.
  const schritte = [{ luecke: aufgabe.luecke, auswahl: aufgabe.auswahl, richtig: aufgabe.richtig }, ...(aufgabe.weitere ?? [])];
  const plaetze = new Map(schritte.map(s => [s.luecke, el('span', 'reihenteil luecke')]));
  const reihe = el('div', `formenreihe n${aufgabe.folge.length}`, aufgabe.folge.map((t, i) => plaetze.get(i) ?? form(t)));
  const zeile = el('div', `kartenzeile n${aufgabe.auswahl.length}`);
  let nr = 0, ziel = null;

  function stelle() {
    const { luecke, auswahl, richtig } = schritte[nr];
    const platz = plaetze.get(luecke);
    plaetze.forEach(p => p.classList.toggle('dran', p === platz && schritte.length > 1));
    const knoepfe = auswahl.map((t, i) => {
      const k = el('button', 'karte formkarte', form(t));
      k.type = 'button';
      k.addEventListener('click', () => {
        if (i !== richtig) { runde.fehler(k); return; }
        platz.innerHTML = formSvg(t);
        platz.classList.remove('luecke', 'dran');
        platz.classList.add('huepft');
        if (++nr === schritte.length) { k.classList.add('gefunden'); runde.richtig(); return; }
        runde.teilRichtig(platz);
        stelle();
      });
      return k;
    });
    ziel = knoepfe[richtig];
    zeile.replaceChildren(...knoepfe);
  }

  stelle();
  flaeche.append(el('div', 'spalte', [reihe, zeile]));
  runde.hand(ziel, 'tippen');
  return { hilfe: () => blinke(ziel) };
}

export default { id: 'reihe', symbol: '🔷', farbe: '#ffc94d', neueAufgabe, zeige };
