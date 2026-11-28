// Einstieg: lädt den Stand und wechselt zwischen Start, Spielrunde und Album.
import { ladeStand, sichereStand } from './kern/speicher.js';
import { erzeugeZufall } from './kern/zufall.js';
import { starteRunde } from './kern/runde.js';
import { setzeTon, weckeTon } from './kern/rueckmeldung.js';
import { setzeVorlesen } from './kern/sprache.js';
import { zeigeStart } from './ansicht/start.js';
import { zeigeAlbum } from './ansicht/album.js';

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
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

uebernimm(stand);
start();
