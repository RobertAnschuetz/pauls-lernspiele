// Einstieg: lädt den Stand und wechselt zwischen Start, Spielrunde und Album.
import { ladeStand, sichereStand } from './kern/speicher.js';
import { erzeugeZufall } from './kern/zufall.js';
import { starteRunde } from './kern/runde.js';
import { setzeTon, weckeTon } from './kern/rueckmeldung.js';
import { setzeVorlesen } from './kern/sprache.js';
import { zeigeStart } from './ansicht/start.js';
import { zeigeAlbum } from './ansicht/album.js';
import { zeigeEltern } from './ansicht/eltern.js';

const buehne = document.getElementById('buehne');
const zufall = erzeugeZufall(Date.now());
let stand = ladeStand();

function uebernimm(neu) {
  stand = neu;
  sichereStand(stand);
  setzeTon(stand.einstellungen.ton);
  setzeVorlesen(stand.einstellungen.vorlesen);
}

function start() {
  zeigeStart(buehne, stand, {
    spiel: runde,
    album: () => zeigeAlbum(buehne, stand, { zurueck: start }),
    eltern: () => zeigeEltern(buehne, stand, { geaendert: uebernimm, zurueck: start }),
  });
}

function runde(spiel) {
  starteRunde(spiel, buehne, {
    stand,
    zufall,
    beiStand: uebernimm,
    beiEnde: (wohin) => (wohin === 'nochmal' ? runde(spiel) : start()),
  });
}

// Das iPad gibt Ton erst nach einer Berührung frei.
document.addEventListener('pointerdown', weckeTon, { capture: true });
// Stimmen werden auf manchen Geräten erst nach dem ersten Abruf geladen.
try { globalThis.speechSynthesis?.getVoices(); } catch { /* keine Sprachausgabe */ }

// Nichts darf zoomen, scrollen oder ein Menü öffnen.
for (const ereignis of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick', 'selectstart']) {
  document.addEventListener(ereignis, (e) => e.preventDefault(), { passive: false });
}
// Nur die Elternecke darf rollen.
document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.rollbar')) e.preventDefault(); }, { passive: false });

// Offline-Betrieb. Beim Entwickeln am PC bleibt er aus, außer mit ?sw in der Adresse.
const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!lokal || location.search.includes('sw'))) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* dann eben ohne Offline-Betrieb */ });
}

uebernimm(stand);
start();
