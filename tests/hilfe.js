import { erzeugeZufall } from '../app/js/kern/zufall.js';

export const STUFEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const EINSTELLUNGEN = { ton: true, vorlesen: true, punkte: true };

// Ruft pruefe(aufgabe, stufe) für alle Stufen und viele Startwerte auf.
export function fuerAlle(spiel, pruefe, anzahl = 200) {
  for (const stufe of STUFEN) {
    for (let start = 1; start <= anzahl; start++) {
      const aufgabe = spiel.neueAufgabe(stufe, erzeugeZufall(start * 7919 + stufe), EINSTELLUNGEN);
      try {
        pruefe(aufgabe, stufe);
      } catch (fehler) {
        fehler.message = `Stufe ${stufe}, Startwert ${start}: ${fehler.message}\n${JSON.stringify(aufgabe)}`;
        throw fehler;
      }
    }
  }
}
