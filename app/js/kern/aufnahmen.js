// Aufgenommene Stimme: Ansagen werden aus kurzen Aufnahmen zusammengesetzt (siehe saetze.js).
// Die Aufnahmen liegen in wenigen Paketen unter audio/; audio/index.json sagt, wo welche steckt.
// Fehlt etwas, meldet dieses Modul das, und sprache.js lässt das Gerät vorlesen.
import { teile, schluessel } from './saetze.js';

const PAUSE = { satz: 0.32, komma: 0.14, naht: 0.05 }; // Sekunden Stille nach einem Stück
const GEMERKT = 300; // so viele entpackte Aufnahmen bleiben im Speicher

let verzeichnis = null; // { pakete: [Dateiname], clips: { schluessel: [paket, ab, laenge] } }
const pakete = new Map(); // Paketnummer → ArrayBuffer
const entpackt = new Map(); // schluessel → Promise<AudioBuffer>
let laufend = null; // { quellen, ende }

const istVerzeichnis = (v) => v && typeof v === 'object' && Array.isArray(v.pakete)
  && v.pakete.every(p => typeof p === 'string' && /^[\w.-]+$/.test(p))
  && v.clips && typeof v.clips === 'object';

// Lädt Verzeichnis und Pakete. Gibt es keine Aufnahmen, bleibt alles beim Vorlesen durch das Gerät.
export async function ladeAufnahmen(hole = globalThis.fetch, basis = 'audio/') {
  try {
    const antwort = await hole(`${basis}index.json`);
    if (!antwort.ok) return false;
    const v = await antwort.json();
    if (!istVerzeichnis(v)) return false;
    verzeichnis = v;
    pakete.clear();
    entpackt.clear();
    for (let i = 0; i < v.pakete.length; i++) {
      try {
        const p = await hole(`${basis}${v.pakete[i]}`);
        if (p.ok) pakete.set(i, await p.arrayBuffer());
      } catch { /* dieses Paket fehlt: Seine Sätze liest das Gerät vor */ }
    }
    raeumeAuf(v.pakete, basis);
    return true;
  } catch {
    return false;
  }
}

// Pakete früherer Fassungen aus dem Zwischenspeicher werfen.
async function raeumeAuf(namen, basis) {
  try {
    const speicher = await globalThis.caches?.open('lernspiele-ton');
    if (!speicher) return;
    for (const anfrage of await speicher.keys()) {
      const name = new URL(anfrage.url).pathname.split('/').pop();
      if (name.endsWith('.bin') && !namen.includes(name)) speicher.delete(anfrage);
    }
  } catch { /* dann bleibt es liegen */ }
}

export function vergissAufnahmen() {
  stoppeAufnahmen();
  verzeichnis = null;
  pakete.clear();
  entpackt.clear();
}

export const anzahlAufnahmen = () => (verzeichnis ? Object.keys(verzeichnis.clips).length : 0);

// Alle Stücke einer Ansage – oder null, sobald für eines die Aufnahme fehlt.
// Halb aufgenommen, halb vom Gerät gelesen klänge nach zwei Sprechern.
export function stueckeFuer(text) {
  if (!verzeichnis) return null;
  const stuecke = [];
  for (const { satz, pause } of teile(text)) {
    const name = schluessel(satz);
    const ort = verzeichnis.clips[name];
    if (!Array.isArray(ort) || !pakete.has(ort[0])) return null;
    stuecke.push({ name, ort, pause: PAUSE[pause] });
  }
  return stuecke.length ? stuecke : null;
}

function entpacke(ac, { name, ort: [paket, ab, laenge] }) {
  let p = entpackt.get(name);
  if (!p) {
    // decodeAudioData verbraucht seinen Puffer, deshalb eine Kopie des Ausschnitts.
    const daten = pakete.get(paket).slice(ab, ab + laenge);
    p = new Promise((gut, schlecht) => {
      const q = ac.decodeAudioData(daten, gut, schlecht); // ältere iPads kennen nur die Rückruf-Form
      q?.catch?.(schlecht);
    });
    entpackt.set(name, p);
    p.catch(() => entpackt.delete(name));
    if (entpackt.size > GEMERKT) entpackt.delete(entpackt.keys().next().value);
  }
  return p;
}

const warte = (ms) => new Promise(gut => setTimeout(gut, ms));

export function stoppeAufnahmen() {
  const l = laufend;
  laufend = null;
  if (!l) return;
  for (const q of l.quellen) { try { q.onended = null; q.stop(); } catch { /* lief nicht */ } }
  l.ende();
}

// Spielt die Ansage aus Aufnahmen. Liefert false, wenn das nicht geht – dann ist nichts passiert.
// beiEnde: genau einmal, wenn alles gesagt ist oder die Ansage abgebrochen wurde.
// beiFehler: wenn es wider Erwarten doch nicht klappt (statt beiEnde).
export function spieleAufnahmen(text, ac, { beiEnde, beiFehler } = {}) {
  const stuecke = ac && ac.state !== 'closed' ? stueckeFuer(text) : null;
  stoppeAufnahmen();
  if (!stuecke) return false;

  let fertig = false, uhr = null;
  const ende = () => {
    if (fertig) return;
    fertig = true;
    clearTimeout(uhr);
    beiEnde?.();
  };
  const ich = { quellen: [], ende };
  laufend = ich;

  const wach = ac.state === 'running'
    ? Promise.resolve()
    : Promise.race([ac.resume(), warte(600)]).then(() => { if (ac.state !== 'running') throw new Error('Ton schläft'); });

  Promise.all([wach, ...stuecke.map(s => entpacke(ac, s))]).then(([, ...puffer]) => {
    if (laufend !== ich) return; // inzwischen kam eine neue Ansage
    let zeit = ac.currentTime + 0.04;
    puffer.forEach((b, i) => {
      const q = ac.createBufferSource();
      q.buffer = b;
      q.connect(ac.destination);
      q.start(zeit);
      ich.quellen.push(q);
      zeit += b.duration + stuecke[i].pause;
    });
    const schluss = () => { if (laufend === ich) laufend = null; ende(); };
    ich.quellen.at(-1).onended = schluss;
    // Meldet das Gerät das Ende nicht, geht es trotzdem weiter.
    uhr = setTimeout(schluss, (zeit - ac.currentTime) * 1000 + 600);
  }).catch(() => {
    if (laufend !== ich) return;
    laufend = null;
    fertig = true;
    if (beiFehler) beiFehler(); else beiEnde?.();
  });
  return true;
}
