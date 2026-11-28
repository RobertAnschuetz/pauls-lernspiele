// Laden und Sichern im Speicher des Geräts. Fehler führen nie zum Absturz.
import { leererStand, ergaenzeStand } from './fortschritt.js';

const SCHLUESSEL = 'pauls-lernspiele';

function standardLager() {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export function ladeStand(lager = standardLager()) {
  try {
    const text = lager?.getItem(SCHLUESSEL);
    if (!text) return leererStand();
    return ergaenzeStand(JSON.parse(text));
  } catch {
    return leererStand();
  }
}

export function sichereStand(stand, lager = standardLager()) {
  try {
    lager?.setItem(SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Speicher voll oder gesperrt: Die Runde läuft trotzdem weiter.
  }
}
