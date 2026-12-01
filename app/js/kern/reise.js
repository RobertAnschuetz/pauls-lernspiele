// Tagesreise: jeden Tag zwei Kernspiele (Sprache, Zahlen, Schreiben) und ein Knobelspiel.
// Kurz gehalten, damit eine Sitzung bei etwa 10 bis 15 Minuten bleibt. Reine Funktionen.
import { BEREICHE, bereichVon } from './bereiche.js';

export const SPIELE_JE_REISE = 3;
const NICHT_IN_DER_REISE = ['farben']; // keine Schulvorbereitung im engeren Sinn
const zwei = (n) => String(n).padStart(2, '0');

// Datum des Geräts als JJJJ-MM-TT (Ortszeit, nicht Weltzeit).
export const heute = (datum = new Date()) => `${datum.getFullYear()}-${zwei(datum.getMonth() + 1)}-${zwei(datum.getDate())}`;

export function vortag(tag) {
  const [j, m, t] = tag.split('-').map(Number);
  return heute(new Date(j, m - 1, t - 1));
}

const runden = (stand, id) => stand.statistik?.[id]?.runden ?? 0;
const spieleVon = (b) => b.spiele.filter(id => !NICHT_IN_DER_REISE.includes(id));

// Zwei Kernspiele aus den zwei am wenigsten gespielten Kernbereichen, dann ein Knobelspiel
// aus dem am wenigsten gespielten übrigen Bereich. Im Bereich kommt das am wenigsten gespielte Spiel dran.
export function planeReise(stand, zufall) {
  const last = (b) => spieleVon(b).reduce((n, id) => n + runden(stand, id), 0) / spieleVon(b).length;
  const nachLast = (liste) => zufall.mische(liste).sort((a, b) => last(a) - last(b)); // mischen entscheidet bei Gleichstand
  const kern = nachLast(BEREICHE.filter(b => b.kern)).slice(0, 2);
  const knobel = nachLast(BEREICHE.filter(b => !b.kern))[0];
  return [...zufall.mische(kern), knobel].map((b) => {
    const wenigste = Math.min(...spieleVon(b).map(id => runden(stand, id)));
    return zufall.wahl(spieleVon(b).filter(id => runden(stand, id) === wenigste));
  });
}

// Liefert den Stand mit der Reise für diesen Tag; am selben Tag bleibt alles, wie es ist.
export function holeReise(stand, tag, zufall) {
  if (stand.reise?.tag === tag) return stand;
  return { ...stand, reise: { tag, spiele: planeReise(stand, zufall), erledigt: 0 } };
}

// Nach einer beendeten Runde: Zählt sie für die Reise? Nur das nächste Spiel der Reise zählt.
// zusatz ist null oder { erledigt, fertig, naechstes }. Es gibt bewusst keine Extra-Belohnung und keine Serie.
export function reiseSchritt(stand, spielId, tag) {
  const reise = stand.reise;
  if (!reise || reise.tag !== tag || reise.erledigt >= SPIELE_JE_REISE || reise.spiele[reise.erledigt] !== spielId) {
    return { stand, zusatz: null };
  }
  const erledigt = reise.erledigt + 1;
  const fertig = erledigt >= SPIELE_JE_REISE;
  return {
    stand: { ...stand, reise: { ...reise, erledigt } },
    zusatz: { erledigt, fertig, naechstes: fertig ? null : reise.spiele[erledigt] },
  };
}

// Aufträge für die echte Welt: Das Gelernte mit einem Erwachsenen zusammen anwenden.
export const AUFTRAEGE = {
  sprache: [
    'Frag Mama oder Papa: Was in der Küche fängt mit M an? Sucht zusammen drei Sachen.',
    'Such mit Mama oder Papa einen Buchstaben, den du kennst, auf einer Verpackung.',
    'Klatsche mit Mama oder Papa eure Namen. Wer hat mehr Silben?',
    'Finde mit Mama oder Papa ein Wort, das sich auf Haus reimt, und eins auf Hose.',
    'Zeig Mama oder Papa in einem Buch drei Buchstaben, die du schon kennst.',
    'Spiel mit Mama oder Papa: Ich sehe was, das fängt mit S an.',
  ],
  zahlen: [
    'Frag Mama oder Papa: Wie viele Äpfel oder Bananen liegen in der Küche? Zählt zusammen.',
    'Zähle mit Mama oder Papa die Stufen einer Treppe. Zählt beim Runtergehen rückwärts.',
    'Decke mit Mama oder Papa den Tisch. Wie viele Teller und Gabeln braucht ihr?',
    'Such mit Mama oder Papa Zahlen im Haus: auf der Uhr, am Herd oder an der Haustür.',
    'Vergleiche mit Mama oder Papa zwei Stifte. Welcher ist länger?',
    'Schau mit Mama oder Papa auf eine Uhr. Wo steht der kleine Zeiger?',
  ],
  schreiben: [
    'Schreibe mit Mama oder Papa deinen Namen mit einem Stift auf Papier.',
    'Male mit Mama oder Papa eine Schlangenlinie und einen Kreis auf ein Blatt.',
    'Schreibe mit Mama oder Papa die Zahlen von 1 bis 5 mit einem Stift.',
    'Zeichne mit Mama oder Papa einen Buchstaben groß in die Luft und dann auf Papier.',
    'Schreibe mit Mama oder Papa einen Buchstaben mit dem Finger in Sand oder Mehl.',
  ],
};

export function auftragFuer(reise, zufall) {
  const bereiche = [...new Set(reise.spiele.map(id => bereichVon(id)).filter(b => b?.kern).map(b => b.id))];
  return zufall.wahl(AUFTRAEGE[zufall.wahl(bereiche.length ? bereiche : Object.keys(AUFTRAEGE))]);
}
