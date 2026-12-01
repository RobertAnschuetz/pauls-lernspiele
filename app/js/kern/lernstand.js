// Lernstand je Einzelding (Buchstabe, Zahl): Was sitzt schon, was muss öfter drankommen?
// Kästen wie bei Lernkarten: 0 = neu oder unsicher … 3 = sicher. Reine Funktionen.

export const KAESTEN = 4;
const GEWICHT = [8, 4, 2, 1]; // je unsicherer, desto öfter

const eintrag = (lernstand, art, ding) => lernstand?.[art]?.[ding] ?? null;

export const kasten = (lernstand, art, ding) => eintrag(lernstand, art, ding)?.kasten ?? 0;
export const gesehen = (lernstand, art, ding) => eintrag(lernstand, art, ding) !== null;

// gekonnt heißt: ohne Fehlversuch und ohne Hilfe gelöst.
export function merke(lernstand, art, ding, gekonnt) {
  const alt = eintrag(lernstand, art, ding) ?? { kasten: 0, r: 0, f: 0 };
  const neu = gekonnt
    ? { kasten: Math.min(KAESTEN - 1, alt.kasten + 1), r: alt.r + 1, f: alt.f }
    : { kasten: Math.max(0, alt.kasten - 2), r: alt.r, f: alt.f + 1 };
  return { ...lernstand, [art]: { ...(lernstand?.[art] ?? {}), [ding]: neu } };
}

// Zieht ein Ding aus den Kandidaten; Unsicheres kommt häufiger, Sicheres zur Wiederholung seltener.
export function waehle(lernstand, art, kandidaten, zufall) {
  const gewichte = kandidaten.map(d => GEWICHT[kasten(lernstand, art, d)]);
  let ziel = zufall.zahl() * gewichte.reduce((n, g) => n + g, 0);
  for (let i = 0; i < kandidaten.length; i++) {
    ziel -= gewichte[i];
    if (ziel < 0) return kandidaten[i];
  }
  return kandidaten[kandidaten.length - 1];
}

// Für die Elternecke.
export function einteilung(lernstand, art, alle) {
  return {
    sicher: alle.filter(d => kasten(lernstand, art, d) === KAESTEN - 1),
    uebt: alle.filter(d => gesehen(lernstand, art, d) && kasten(lernstand, art, d) < KAESTEN - 1),
    neu: alle.filter(d => !gesehen(lernstand, art, d)),
  };
}
