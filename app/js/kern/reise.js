// Tagesreise: jeden Tag drei Spiele aus drei verschiedenen Bereichen. Reine Funktionen.
import { BEREICHE } from './bereiche.js';
import { stickerDazu } from './fortschritt.js';

export const SPIELE_JE_REISE = 3;
const zwei = (n) => String(n).padStart(2, '0');

// Datum des Geräts als JJJJ-MM-TT (Ortszeit, nicht Weltzeit).
export const heute = (datum = new Date()) => `${datum.getFullYear()}-${zwei(datum.getMonth() + 1)}-${zwei(datum.getDate())}`;

export function vortag(tag) {
  const [j, m, t] = tag.split('-').map(Number);
  return heute(new Date(j, m - 1, t - 1));
}

const runden = (stand, id) => stand.statistik?.[id]?.runden ?? 0;

// Wählt drei Spiele: die zwei Bereiche, in denen bisher am wenigsten gespielt wurde,
// dazu ein dritter zur Abwechslung. Im Bereich kommt das am wenigsten gespielte Spiel dran.
export function planeReise(stand, zufall) {
  const last = (b) => b.spiele.reduce((n, id) => n + runden(stand, id), 0) / b.spiele.length;
  const nachLast = zufall.mische(BEREICHE).sort((a, b) => last(a) - last(b)); // mischen entscheidet bei Gleichstand
  const gewaehlt = [nachLast[0], nachLast[1], zufall.wahl(nachLast.slice(2))];
  return zufall.mische(gewaehlt).map((b) => {
    const wenigste = Math.min(...b.spiele.map(id => runden(stand, id)));
    return zufall.wahl(b.spiele.filter(id => runden(stand, id) === wenigste));
  });
}

// Liefert den Stand mit der Reise für diesen Tag; am selben Tag bleibt alles, wie es ist.
export function holeReise(stand, tag, zufall) {
  if (stand.reise?.tag === tag) return stand;
  return { ...stand, reise: { tag, spiele: planeReise(stand, zufall), erledigt: 0 } };
}

// Nach einer beendeten Runde: Zählt sie für die Reise? Nur das nächste Spiel der Reise zählt.
// zusatz ist null oder { erledigt, fertig, naechstes, sticker, pokal }.
export function reiseSchritt(stand, spielId, tag, zufall) {
  const reise = stand.reise;
  if (!reise || reise.tag !== tag || reise.erledigt >= SPIELE_JE_REISE || reise.spiele[reise.erledigt] !== spielId) {
    return { stand, zusatz: null };
  }
  const erledigt = reise.erledigt + 1;
  let neu = { ...stand, reise: { ...reise, erledigt } };
  if (erledigt < SPIELE_JE_REISE) {
    return { stand: neu, zusatz: { erledigt, fertig: false, naechstes: reise.spiele[erledigt], sticker: null, pokal: false } };
  }
  // Geschafft: Serie weiterzählen und einen Sticker obendrauf.
  const serie = stand.serie ?? { tage: 0, tag: null };
  const tage = serie.tag === tag ? serie.tage : serie.tag === vortag(tag) ? serie.tage + 1 : 1;
  const bonus = stickerDazu({ ...neu, serie: { tage, tag } }, zufall);
  return { stand: bonus.stand, zusatz: { erledigt, fertig: true, naechstes: null, sticker: bonus.sticker, pokal: bonus.pokal } };
}
