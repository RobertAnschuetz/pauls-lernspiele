// Sammelt alles, was die App sprechen kann: Jedes Spiel wird auf allen Stufen oft durchgespielt.
// Ansagen werden in Stücke zerlegt (app/js/kern/saetze.js); jedes Stück zählt nur einmal.
import { SPIELE } from '../app/js/spiele/index.js';
import { erzeugeZufall } from '../app/js/kern/zufall.js';
import { leererStand, HOECHSTE_STUFE } from '../app/js/kern/fortschritt.js';
import { AUFTRAEGE } from '../app/js/kern/reise.js';
import { zerlege, FESTE_SAETZE } from '../app/js/kern/saetze.js';

// Liefert alle Stücke, alphabetisch. Ab etwa 3000 Durchläufen kommt nichts Neues mehr dazu.
export function sammle(durchlaeufe = 6000) {
  const alle = new Set();
  const merke = (text) => { if (typeof text === 'string') for (const satz of zerlege(text)) alle.add(satz); };
  const stand = leererStand();
  for (const spiel of SPIELE) {
    for (let stufe = 1; stufe <= HOECHSTE_STUFE; stufe++) {
      for (let saat = 1; saat <= durchlaeufe; saat++) {
        const a = spiel.neueAufgabe(stufe, erzeugeZufall(saat * 7919 + stufe), stand.einstellungen, stand.lernstand);
        merke(a.ansage);
        merke(a.erklaerung);
        merke(a.tipp);
        for (const w of a.warum ?? []) merke(w);
        for (const k of a.koerbe ?? []) merke(k.hier);
      }
    }
    merke(spiel.nachRunde);
  }
  for (const s of FESTE_SAETZE) merke(s);
  for (const s of Object.values(AUFTRAEGE).flat()) merke(s);
  return [...alle].sort((a, b) => a.localeCompare(b, 'de'));
}
