// Vorlesen mit der Sprachausgabe des Geräts. Fehlt sie, passiert einfach nichts.
import { sprechdauer } from './sprechen.js';

let vorlesen = true;

export function setzeVorlesen(an) {
  vorlesen = Boolean(an);
}

// beiEnde wird genau einmal gerufen: wenn das Gerät das Ende meldet, spätestens aber nach der
// geschätzten Sprechdauer – und sofort, wenn gar nicht gesprochen wird. So bleibt nie etwas hängen.
export function sprich(text, { beiEnde } = {}, synth = globalThis.speechSynthesis, Aeusserung = globalThis.SpeechSynthesisUtterance) {
  let fertig = false, uhr = null;
  const ende = () => {
    if (fertig) return;
    fertig = true;
    clearTimeout(uhr);
    beiEnde?.();
  };
  if (!synth || !Aeusserung) { ende(); return; }
  try {
    synth.cancel();
    if (!vorlesen || !text) { ende(); return; }
    const a = new Aeusserung(text);
    a.lang = 'de-DE';
    a.rate = 0.9;
    const stimme = (synth.getVoices?.() ?? []).find(s => s.lang?.toLowerCase().startsWith('de'));
    if (stimme) a.voice = stimme;
    a.onend = ende;
    a.onerror = ende;
    uhr = setTimeout(ende, sprechdauer(text));
    synth.speak(a);
  } catch {
    // Sprachausgabe gestört: Das Spiel läuft ohne Ansage weiter.
    ende();
  }
}

export function schweige(synth = globalThis.speechSynthesis) {
  try { synth?.cancel(); } catch { /* egal */ }
}
