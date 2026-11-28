// Ablauf einer Runde auf dem Bildschirm: fünf Aufgaben, dann Sticker.
import { neueRunde, fehlversuch, hilfeGenommen, geloest, weiter, AUFGABEN_JE_RUNDE } from './rundenlogik.js';
import { stufeVon, aufgabeGeloest, rundeBeendet } from './fortschritt.js';
import { STICKER } from './daten.js';
import { el, knopf } from './dom.js';
import { ton, wackle, konfetti, zeigeHand, huepfe } from './rueckmeldung.js';
import { sprich, schweige } from './sprache.js';

const LOB = ['Super gemacht!', 'Toll, Paul!', 'Klasse!'];
const PAUSE_NACH_RICHTIG = 1100;

// stand: aktueller Stand. beiStand(stand): sichern. beiEnde('nochmal' | 'start'): Runde verlassen.
export function starteRunde(spiel, buehne, { stand, zufall, beiStand, beiEnde }) {
  let r = neueRunde();
  let aktuell = {};
  let aufgabe = null;
  let vorige = '';
  let beendet = false;
  let handWeg = () => {};
  const uhren = new Set();

  const spaeter = (fn, ms) => {
    const id = setTimeout(() => { uhren.delete(id); if (!beendet) fn(); }, ms);
    uhren.add(id);
  };
  const verlasse = (wohin) => {
    beendet = true;
    uhren.forEach(clearTimeout);
    handWeg();
    schweige();
    beiEnde(wohin);
  };

  const sterne = Array.from({ length: AUFGABEN_JE_RUNDE }, () => el('span', 'rundenstern', '⭐'));
  const flaeche = el('div', 'flaeche');
  const kopf = el('header', 'rundenkopf', [
    knopf('rund', '🏠', () => verlasse('start')),
    el('div', 'rundensterne', sterne),
    el('div', 'kopfrechts', [
      knopf('rund', '🔊', () => { if (aufgabe) sprich(aufgabe.ansage); }),
      knopf('rund', '💡', () => {
        if (r.gesperrt || r.fertig) return;
        r = hilfeGenommen(r);
        ton('tipp');
        aktuell.hilfe?.();
      }),
    ]),
  ]);
  buehne.replaceChildren(el('section', `ansicht runde spielfarbe`, [kopf, flaeche]));
  buehne.firstChild.style.setProperty('--spielfarbe', spiel.farbe);

  const helfer = {
    get einstellungen() { return stand.einstellungen; },
    richtig() {
      const e = geloest(r);
      r = e.r;
      if (!e.gezaehlt) return;
      stand = aufgabeGeloest(stand);
      beiStand(stand);
      sterne[r.nr].classList.add('voll');
      huepfe(sterne[r.nr]);
      ton('richtig');
      flaeche.classList.add('geschafft');
      handWeg();
      spaeter(() => {
        r = weiter(r);
        if (r.fertig) zeigeEnde(); else naechste();
      }, PAUSE_NACH_RICHTIG);
    },
    fehler(element) {
      const e = fehlversuch(r);
      if (e.r === r) return;
      r = e.r;
      ton('daneben');
      wackle(element);
      if (e.hilfeFaellig) spaeter(() => aktuell.hilfe?.(), 600);
    },
    teilRichtig(element) {
      if (r.gesperrt) return;
      ton('teil');
      huepfe(element);
    },
    // Zeigt die Geste nur ganz am Anfang: erste Aufgabe einer Runde auf Stufe 1.
    hand(element, geste, zielElement) {
      if (r.nr !== 0 || stufeVon(stand, spiel.id) !== 1) return;
      spaeter(() => { handWeg = zeigeHand(element, geste, zielElement); }, 900);
    },
  };

  function naechste() {
    const stufe = stufeVon(stand, spiel.id);
    for (let versuch = 0; versuch < 5; versuch++) {
      aufgabe = spiel.neueAufgabe(stufe, zufall, stand.einstellungen);
      if (JSON.stringify(aufgabe) !== vorige) break;
    }
    vorige = JSON.stringify(aufgabe);
    flaeche.className = `flaeche spiel-${spiel.id}`;
    flaeche.replaceChildren();
    aktuell = spiel.zeige(aufgabe, flaeche, helfer) ?? {};
    sprich(aufgabe.ansage);
  }

  function zeigeEnde() {
    const ergebnis = rundeBeendet(stand, spiel.id, r.ohneHilfe, zufall);
    stand = ergebnis.stand;
    beiStand(stand);
    const sticker = el('div', 'neuersticker', STICKER[ergebnis.sticker]);
    const inhalt = [
      el('div', 'stickerrahmen', sticker),
    ];
    if (ergebnis.pokal) inhalt.push(el('div', 'pokal', '🏆'));
    inhalt.push(el('div', 'endknoepfe', [
      knopf('gross gruen', '🔁', () => verlasse('nochmal')),
      knopf('gross', '🏠', () => verlasse('start')),
    ]));
    flaeche.className = 'flaeche rundenende';
    flaeche.replaceChildren(...inhalt);
    kopf.classList.add('still');
    konfetti(buehne);
    ton('runde');
    sprich(zufall.wahl(LOB));
  }

  naechste();
}
