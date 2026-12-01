// Vorlesen mit der Sprachausgabe des Geräts. Fehlt sie, passiert einfach nichts.
import { sprechdauer } from './sprechen.js';
import { waehleStimme, TEMPO_VOREINSTELLUNG } from './stimme.js';

let vorlesen = true;
let wunschStimme = '';
let tempo = TEMPO_VOREINSTELLUNG;

export function setzeVorlesen(an) {
  vorlesen = Boolean(an);
}

// stimme: Name der gewünschten Stimme oder '' für die beste verfügbare. tempo: Sprechgeschwindigkeit.
export function setzeSprache({ stimme = '', tempo: neuesTempo = TEMPO_VOREINSTELLUNG } = {}) {
  wunschStimme = stimme;
  tempo = neuesTempo;
}

// beiEnde wird genau einmal gerufen: wenn das Gerät das Ende meldet, spätestens aber nach der
// längsten denkbaren Sprechdauer – und sofort, wenn gar nicht gesprochen wird. So bleibt nie etwas hängen.
// mitStimme: nur für die Hörprobe in der Elternecke, sonst gilt die eingestellte Stimme.
export function sprich(text, { beiEnde, mitStimme } = {}, synth = globalThis.speechSynthesis, Aeusserung = globalThis.SpeechSynthesisUtterance) {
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
    a.rate = tempo;
    const stimme = waehleStimme(synth.getVoices?.() ?? [], mitStimme ?? wunschStimme);
    if (stimme) a.voice = stimme;
    a.onend = ende;
    a.onerror = ende;
    // Langsamer gesprochen dauert es länger.
    uhr = setTimeout(ende, sprechdauer(text) / Math.min(1, tempo));
    synth.speak(a);
  } catch {
    // Sprachausgabe gestört: Das Spiel läuft ohne Ansage weiter.
    ende();
  }
}

export function schweige(synth = globalThis.speechSynthesis) {
  try { synth?.cancel(); } catch { /* egal */ }
}
