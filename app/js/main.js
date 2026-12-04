// Einstieg: lädt den Stand und wechselt zwischen Start, Spielrunde, Album und Elternecke.
import { ladeStand, sichereStand } from './kern/speicher.js';
import { erzeugeZufall } from './kern/zufall.js';
import { starteRunde } from './kern/runde.js';
import { setzeTon, weckeTon } from './kern/rueckmeldung.js';
import { setzeVorlesen, setzeSprache, sprich } from './kern/sprache.js';
import { ladeAufnahmen } from './kern/aufnahmen.js';
import { heute, holeReise, reiseSchritt, auftragFuer } from './kern/reise.js';
import { SPIELE } from './spiele/index.js';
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
  setzeSprache(stand.sprache);
}

const naechstesReisespiel = () => SPIELE.find(s => s.id === stand.reise?.spiele[stand.reise.erledigt]) ?? null;

function start() {
  // Jeden Tag eine neue Reise; am selben Tag bleibt sie, wie sie ist.
  const mitReise = holeReise(stand, heute(), zufall);
  if (mitReise !== stand) uebernimm(mitReise);
  zeigeStart(buehne, stand, {
    spiel: runde,
    album: () => zeigeAlbum(buehne, stand, { zurueck: start }),
    eltern: () => zeigeEltern(buehne, stand, { geaendert: uebernimm, zurueck: start }),
    reise: stand.reise,
    reiseWeiter: () => { const s = naechstesReisespiel(); if (s) runde(s); },
    // Reise geschafft: Ein Tipp auf die Leiste sagt den Auftrag noch einmal.
    reiseAuftrag: () => { if (stand.reise?.auftrag) sprich(stand.reise.auftrag); },
  });
}

function runde(spiel) {
  starteRunde(spiel, buehne, {
    stand,
    zufall,
    tag: heute(),
    beiStand: uebernimm,
    nachRunde: (st, id) => {
      const schritt = reiseSchritt(st, id, heute());
      // Am Ende der Reise gibt es einen Auftrag für die echte Welt statt eines Weiter-Knopfs.
      if (schritt.zusatz?.fertig) {
        const auftrag = auftragFuer(schritt.stand.reise, zufall);
        schritt.zusatz.auftrag = auftrag;
        // Merken, damit der Auftrag später noch einmal angehört und in der Elternecke gelesen werden kann.
        schritt.stand = { ...schritt.stand, reise: { ...schritt.stand.reise, auftrag } };
      }
      return schritt;
    },
    beiEnde: (wohin) => {
      if (wohin === 'nochmal') return runde(spiel);
      // Stand der Endbildschirm über Nacht offen, gilt die Reise von gestern nicht mehr.
      const weiter = wohin === 'weiter' && stand.reise?.tag === heute() ? naechstesReisespiel() : null;
      return weiter ? runde(weiter) : start();
    },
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

// Bleibt die App über Nacht offen, zeigt der Startbildschirm beim Zurückkommen die neue Reise.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && document.querySelector('.ansicht.start') && stand.reise?.tag !== heute()) start();
});

// Offline-Betrieb. Beim Entwickeln am PC bleibt er aus, außer mit ?sw in der Adresse.
const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!lokal || location.search.includes('sw'))) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* dann eben ohne Offline-Betrieb */ });
}

uebernimm(stand);
start();
// Die aufgenommene Stimme lädt im Hintergrund; bis dahin liest das Gerät vor.
ladeAufnahmen();
