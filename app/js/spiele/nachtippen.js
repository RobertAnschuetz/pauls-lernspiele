// Spiel 19: Nachtippen. Eine Reihenfolge ansehen, merken und genauso antippen.
import { el } from '../kern/dom.js';
import { klang, blinke } from '../kern/rueckmeldung.js';

const LAENGE = [2, 3, 4, 5, 6, 6, 7, 7, 8, 9], FELDER = [4, 4, 6, 6, 9, 9, 9, 9, 9, 9];
const SCHNELL = [6, 8, 10]; // auf diesen Stufen leuchten die Tiere kürzer auf
const TASTEN = [
  ['🐸', '#57c785', 262], ['🦊', '#ff9838', 294], ['🐳', '#4aa8ff', 330], ['🐷', '#ff9ec7', 349], ['🐥', '#ffcf3f', 392],
  ['🦄', '#b07cf7', 440], ['🐞', '#f2545b', 494], ['🐢', '#2fa87a', 523], ['🐙', '#c084fc', 587],
];
const AN_MS = 520, PAUSE_MS = 240;

function neueAufgabe(stufe, zufall) {
  const felder = FELDER[stufe - 1], folge = [];
  while (folge.length < LAENGE[stufe - 1]) {
    const f = zufall.ganz(0, felder - 1);
    if (f !== folge[folge.length - 1]) folge.push(f);
  }
  return { felder, folge, schnell: SCHNELL.includes(stufe), ansage: 'Schau genau zu. Dann tippe die Tiere in derselben Reihenfolge an.' };
}

function zeige(aufgabe, flaeche, runde) {
  let stelle = 0, spieltVor = true, lauf = 0, fuehren = false;
  const an = aufgabe.schnell ? 380 : AN_MS, pause = aufgabe.schnell ? 170 : PAUSE_MS;
  const tasten = Array.from({ length: aufgabe.felder }, (_, i) => {
    const [emoji, farbe, frequenz] = TASTEN[i];
    const t = el('button', 'taste', el('span', 'emoji', emoji));
    t.type = 'button';
    t.style.setProperty('--farbe', farbe);
    t.addEventListener('click', () => {
      if (spieltVor) return;
      leuchte(i, 220);
      if (i !== aufgabe.folge[stelle]) {
        runde.fehler(t);
        stelle = 0;
        spieleVor(1000); // noch einmal zeigen
        return;
      }
      stelle++;
      if (stelle === aufgabe.folge.length) { spieltVor = true; runde.richtig(); return; }
      if (fuehren) blinke(tasten[aufgabe.folge[stelle]].t); // nach der Hilfe: Schritt für Schritt zeigen
    });
    return { t, frequenz };
  });
  const feld = el('div', `tastenfeld n${aufgabe.felder} wartet`, tasten.map(x => x.t));

  function leuchte(i, dauer) {
    const { t, frequenz } = tasten[i];
    klang(frequenz, dauer / 1000);
    t.classList.add('an');
    setTimeout(() => t.classList.remove('an'), dauer);
  }

  function spieleVor(verzoegerung) {
    const dieser = ++lauf; // ein neuer Durchlauf löst den alten ab
    spieltVor = true;
    feld.classList.add('wartet');
    aufgabe.folge.forEach((i, n) => {
      setTimeout(() => { if (dieser === lauf && feld.isConnected) leuchte(i, an); }, verzoegerung + n * (an + pause));
    });
    setTimeout(() => {
      if (dieser !== lauf || !feld.isConnected) return;
      spieltVor = false;
      feld.classList.remove('wartet');
      if (fuehren) blinke(tasten[aufgabe.folge[stelle]].t);
    }, verzoegerung + aufgabe.folge.length * (an + pause));
  }

  flaeche.append(feld);
  spieleVor(3200); // die Ansage zuerst ausreden lassen
  // Hilfe: noch einmal vorspielen und danach jedes nächste Tier anzeigen.
  return { hilfe: () => { fuehren = true; stelle = 0; spieleVor(300); } };
}

export default { id: 'nachtippen', symbol: '🎹', farbe: '#d9a5ff', neueAufgabe, zeige };
