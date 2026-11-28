// Vorlesen mit der Sprachausgabe des Geräts. Fehlt sie, passiert einfach nichts.

let vorlesen = true;

export function setzeVorlesen(an) {
  vorlesen = Boolean(an);
}

export function sprich(text, synth = globalThis.speechSynthesis, Aeusserung = globalThis.SpeechSynthesisUtterance) {
  if (!synth || !Aeusserung) return;
  try {
    synth.cancel();
    if (!vorlesen || !text) return;
    const a = new Aeusserung(text);
    a.lang = 'de-DE';
    a.rate = 0.9;
    const stimme = (synth.getVoices?.() ?? []).find(s => s.lang?.toLowerCase().startsWith('de'));
    if (stimme) a.voice = stimme;
    synth.speak(a);
  } catch {
    // Sprachausgabe gestört: Das Spiel läuft ohne Ansage weiter.
  }
}

export function schweige(synth = globalThis.speechSynthesis) {
  try { synth?.cancel(); } catch { /* egal */ }
}
