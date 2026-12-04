// Erzeugt die aufgenommene Stimme der App mit Azure Speech (neuronale Stimmen).
//
//   node tools/audio.mjs liste    schreibt alle Sätze nach audio-roh/saetze.txt (ohne Schlüssel, zum Durchsehen)
//   node tools/audio.mjs probe    spricht ein paar Sätze mit mehreren Stimmen nach audio-probe/ (zum Aussuchen)
//   node tools/audio.mjs          erzeugt fehlende Aufnahmen und packt alles nach app/audio/
//   node tools/audio.mjs packe    packt nur neu, ohne den Dienst zu fragen
//   node tools/audio.mjs test     Pieptöne statt Sprache: zum Prüfen der Wiedergabe ohne Schlüssel
//
// Umgebungsvariablen (der Schlüssel gehört nie in eine Datei des Projekts):
//   AZURE_SPEECH_KEY     Schlüssel der Speech-Ressource
//   AZURE_SPEECH_REGION  ihre Region, z. B. westeurope oder germanywestcentral
//   AZURE_SPEECH_VOICE   Stimme, voreingestellt de-DE-KatjaNeural
//
// Statt Umgebungsvariablen geht auch die Datei azure-schluessel.txt im Projektordner (wird nie
// hochgeladen), mit je einer Zeile NAME=Wert. Umgebungsvariablen haben Vorrang.
//
// Rohaufnahmen bleiben in audio-roh/ liegen: Ein zweiter Lauf erzeugt nur, was fehlt.
import { mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sammle } from './saetze.mjs';
import { schluessel } from '../app/js/kern/saetze.js';

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ZIEL = path.join(wurzel, 'app', 'audio');
const ROH = path.join(wurzel, 'audio-roh');
const PROBE = path.join(wurzel, 'audio-probe');
const PAKETGROESSE = 4 * 1024 * 1024;
const TEMPO = '-8%'; // etwas langsamer als normal, für ein Kind
const FORMAT = 'audio-24khz-48kbitrate-mono-mp3';
const PROBESTIMMEN = [
  'de-DE-KatjaNeural', 'de-DE-AmalaNeural', 'de-DE-SeraphinaMultilingualNeural',
  'de-DE-ConradNeural', 'de-DE-FlorianMultilingualNeural', 'de-DE-KillianNeural',
];
const PROBETEXT = 'Hallo! Wo ist das M? M wie Maus. Banane. Was reimt sich auf Hose? Dose, Hase oder Tisch? Super gemacht!';

// Schlüsseldatei lesen, ohne ihren Inhalt je auszugeben.
const SCHLUESSELDATEI = path.join(wurzel, 'azure-schluessel.txt');
if (existsSync(SCHLUESSELDATEI)) {
  for (const zeile of readFileSync(SCHLUESSELDATEI, 'utf8').split(/\r?\n/)) {
    const m = zeile.match(/^\s*(AZURE_SPEECH_(?:KEY|REGION|VOICE))\s*=\s*(.*?)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const modus = process.argv[2] ?? 'alles';
const stimme = process.env.AZURE_SPEECH_VOICE || 'de-DE-KatjaNeural';
const warte = (ms) => new Promise(gut => setTimeout(gut, ms));

function pruefeSchluessel() {
  if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION) {
    console.error('Es fehlen AZURE_SPEECH_KEY und AZURE_SPEECH_REGION (Umgebung oder azure-schluessel.txt). Siehe Kopf dieser Datei.');
    process.exit(1);
  }
}

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Ohne Stille vorn und hinten: Die Pausen zwischen den Stücken setzt die App selbst.
let ohneStille = true;
function ssml(text, name, knapp) {
  const stille = knapp
    ? '<mstts:silence type="Leading-exact" value="0ms"/><mstts:silence type="Tailing-exact" value="0ms"/>'
    : '';
  return `<speak version="1.0" xml:lang="de-DE" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts">`
    + `<voice name="${xml(name)}">${stille}<prosody rate="${TEMPO}">${xml(text)}</prosody></voice></speak>`;
}

let abstand = 120; // Millisekunden zwischen zwei Anfragen; wächst, wenn der Dienst bremst
async function hole(text, name, knapp = true) {
  for (let versuch = 1; versuch <= 8; versuch++) {
    const antwort = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': FORMAT,
        'User-Agent': 'lernspiele-audio',
      },
      body: ssml(text, name, knapp && ohneStille),
    });
    if (antwort.ok) {
      const daten = Buffer.from(await antwort.arrayBuffer());
      if (daten.length < 200) throw new Error(`Leere Aufnahme für „${text}"`);
      return daten;
    }
    if (antwort.status === 400 && knapp && ohneStille) {
      // Manche Stimmen kennen die Stille-Angabe nicht: dann ohne sie.
      ohneStille = false;
      console.log('Hinweis: Diese Stimme nimmt die Stille-Angabe nicht an, es geht ohne weiter.');
      continue;
    }
    if (antwort.status === 429 || antwort.status >= 500) {
      // Kostenlose Stufe: 20 Anfragen je Minute. Dann geht es langsam, aber von allein weiter.
      abstand = Math.max(abstand, 3200);
      const pause = (Number(antwort.headers.get('retry-after')) || 10 * versuch) * 1000;
      console.log(`  Der Dienst bremst (${antwort.status}). Weiter in ${Math.round(pause / 1000)} s.`);
      await warte(pause);
      continue;
    }
    if (antwort.status === 401 || antwort.status === 403) throw new Error('Schlüssel oder Region stimmen nicht (401/403).');
    throw new Error(`Azure antwortet mit ${antwort.status}: ${(await antwort.text()).slice(0, 300)}`);
  }
  throw new Error(`Aufgegeben nach mehreren Versuchen: „${text}"`);
}

// Ein kurzer Piepton als WAV, je Satz in anderer Höhe.
function piep(name) {
  const rate = 8000, n = Math.round(rate * 0.12), frequenz = 300 + (parseInt(name.slice(0, 3), 16) % 600);
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const huelle = Math.min(1, i / 80, (n - i) / 80);
    b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * frequenz * i / rate) * 9000 * huelle), 44 + i * 2);
  }
  return b;
}

function packe(saetze, ordner, endung, name) {
  rmSync(ZIEL, { recursive: true, force: true });
  mkdirSync(ZIEL, { recursive: true });
  const clips = {}, pakete = [];
  let stuecke = [], groesse = 0, fehlend = 0;
  const schliesse = () => {
    if (!stuecke.length) return;
    const daten = Buffer.concat(stuecke);
    const datei = `paket-${createHash('sha1').update(daten).digest('hex').slice(0, 10)}.bin`;
    writeFileSync(path.join(ZIEL, datei), daten);
    pakete.push(datei);
    stuecke = []; groesse = 0;
  };
  for (const satz of saetze) {
    const datei = path.join(ordner, `${schluessel(satz)}.${endung}`);
    if (!existsSync(datei)) { fehlend++; continue; }
    const daten = readFileSync(datei);
    if (groesse + daten.length > PAKETGROESSE) schliesse();
    clips[schluessel(satz)] = [pakete.length, groesse, daten.length];
    stuecke.push(daten); groesse += daten.length;
  }
  schliesse();
  writeFileSync(path.join(ZIEL, 'index.json'), JSON.stringify({ stimme: name, pakete, clips }));
  const mb = readdirSync(ZIEL).reduce((s, d) => s + readFileSync(path.join(ZIEL, d)).length, 0) / 1024 / 1024;
  console.log(`Gepackt: ${Object.keys(clips).length} Aufnahmen in ${pakete.length} Paketen, ${mb.toFixed(1)} MB in app/audio/.`
    + (fehlend ? ` ${fehlend} Sätze haben noch keine Aufnahme; die liest das Gerät vor.` : ''));
}

function alleSaetze() {
  const saetze = sammle();
  const namen = new Map();
  for (const s of saetze) {
    const k = schluessel(s);
    if (namen.has(k)) throw new Error(`Zwei Sätze mit demselben Schlüssel ${k}: „${namen.get(k)}" und „${s}"`);
    namen.set(k, s);
  }
  return saetze;
}

if (modus === 'liste') {
  const saetze = alleSaetze();
  mkdirSync(ROH, { recursive: true });
  writeFileSync(path.join(ROH, 'saetze.txt'), saetze.join('\n'));
  console.log(`${saetze.length} Sätze, ${saetze.join('').length} Zeichen → audio-roh/saetze.txt`);
} else if (modus === 'probe') {
  pruefeSchluessel();
  mkdirSync(PROBE, { recursive: true });
  for (const name of PROBESTIMMEN) {
    try {
      writeFileSync(path.join(PROBE, `${name}.mp3`), await hole(PROBETEXT, name, false));
      console.log(`${name}.mp3`);
    } catch (fehler) {
      console.log(`${name}: ${fehler.message}`);
    }
    await warte(3200);
  }
  console.log('Fertig. Die Dateien liegen in audio-probe/. Die gewünschte Stimme in AZURE_SPEECH_VOICE eintragen.');
} else if (modus === 'test') {
  const saetze = alleSaetze();
  const ordner = path.join(ROH, 'test');
  mkdirSync(ordner, { recursive: true });
  for (const s of saetze) writeFileSync(path.join(ordner, `${schluessel(s)}.wav`), piep(schluessel(s)));
  packe(saetze, ordner, 'wav', 'test');
} else if (modus === 'alles' || modus === 'packe') {
  const saetze = alleSaetze();
  const ordner = path.join(ROH, stimme);
  mkdirSync(ordner, { recursive: true });
  if (modus === 'alles') {
    pruefeSchluessel();
    const offen = saetze.filter(s => !existsSync(path.join(ordner, `${schluessel(s)}.mp3`)));
    console.log(`${saetze.length} Sätze, davon ${offen.length} noch ohne Aufnahme (${offen.join('').length} Zeichen). Stimme: ${stimme}`);
    let nr = 0;
    for (const s of offen) {
      writeFileSync(path.join(ordner, `${schluessel(s)}.mp3`), await hole(s, stimme));
      if (++nr % 50 === 0 || nr === offen.length) console.log(`  ${nr} von ${offen.length}`);
      await warte(abstand);
    }
  }
  packe(saetze, ordner, 'mp3', stimme);
} else {
  console.error(`Unbekannter Aufruf „${modus}". Möglich: liste, probe, packe, test – oder ohne Angabe.`);
  process.exit(1);
}
