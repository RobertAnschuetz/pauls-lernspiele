// Vorlesen: mit der aufgenommenen Stimme, wo es Aufnahmen gibt, sonst mit der Sprachausgabe des Geräts.
// Fehlt beides, passiert einfach nichts.
import { sprechdauer } from './sprechen.js';
import { waehleStimme, TEMPO_VOREINSTELLUNG } from './stimme.js';
import { ohneNaehte } from './saetze.js';
import { spieleAufnahmen, stoppeAufnahmen } from './aufnahmen.js';
import { tonAusgang } from './rueckmeldung.js';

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
// mitStimme: nur für die Hörprobe in der Elternecke – dann liest immer das Gerät, mit dieser Stimme.
export function sprich(roh, { beiEnde, mitStimme } = {}, synth = globalThis.speechSynthesis, Aeusserung = globalThis.SpeechSynthesisUtterance) {
  let fertig = false, uhr = null;
  const ende = () => {
    if (fertig) return;
    fertig = true;
    clearTimeout(uhr);
    beiEnde?.();
  };
  const text = ohneNaehte(roh);
  stoppeAufnahmen();
  try { synth?.cancel(); } catch { /* egal */ }
  if (!vorlesen || !text) { ende(); return; }
  // Erst die aufgenommene Stimme versuchen; klappt das nicht, liest das Gerät.
  const mitGeraet = () => geraet(text, mitStimme, ende, (u) => { uhr = u; }, synth, Aeusserung);
  if (mitStimme === undefined && spieleAufnahmen(roh, tonAusgang(), { beiEnde: ende, beiFehler: mitGeraet })) return;
  mitGeraet();
}

function geraet(text, mitStimme, ende, merkeUhr, synth, Aeusserung) {
  if (!synth || !Aeusserung) { ende(); return; }
  try {
    const a = new Aeusserung(text);
    a.lang = 'de-DE';
    a.rate = tempo;
    const stimme = waehleStimme(synth.getVoices?.() ?? [], mitStimme ?? wunschStimme);
    if (stimme) a.voice = stimme;
    a.onend = ende;
    a.onerror = ende;
    // Langsamer gesprochen dauert es länger.
    merkeUhr(setTimeout(ende, sprechdauer(text) / Math.min(1, tempo)));
    synth.speak(a);
  } catch {
    // Sprachausgabe gestört: Das Spiel läuft ohne Ansage weiter.
    ende();
  }
}

export function schweige(synth = globalThis.speechSynthesis) {
  stoppeAufnahmen();
  try { synth?.cancel(); } catch { /* egal */ }
}
