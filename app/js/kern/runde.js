// Ablauf einer Runde auf dem Bildschirm: fünf Aufgaben, dann Sticker.
// Neue Aufgabenarten werden einmal vorgemacht; nach jeder Antwort folgt eine kurze Erklärung.
import { neueRunde, fehlversuch, hilfeGenommen, geloest, weiter, AUFGABEN_JE_RUNDE } from './rundenlogik.js';
import { stufeVon, aufgabeGeloest, rundeBeendet, setzeStufe, HOECHSTE_STUFE } from './fortschritt.js';
import { merke } from './lernstand.js';
import { STICKER } from './daten.js';
import { el, knopf } from './dom.js';
import { ton, wackle, konfetti, zeigeHand, huepfe } from './rueckmeldung.js';
import { sprich, schweige } from './sprache.js';
import { sprechdauer, zahl } from './sprechen.js';
import { LOB } from './saetze.js';

const PAUSE_NACH_RICHTIG = 1100;
const HOECHSTENS_VORMACHEN = 2; // je Runde, damit das Zuschauen nicht überwiegt

// stand: aktueller Stand. beiStand(stand): sichern. beiEnde('nochmal' | 'start' | 'weiter'): Runde verlassen.
// tag: heutiges Datum für die Statistik.
// nachRunde(stand, spielId) -> { stand, zusatz }: Tagesreise fortschreiben; zusatz = { erledigt, fertig, naechstes, auftrag? }.
export function starteRunde(spiel, buehne, { stand, zufall, beiStand, beiEnde, tag = null, nachRunde = null }) {
  let r = neueRunde();
  let aktuell = {};
  let aufgabe = null;
  let vorige = '';
  let beendet = false;
  let vorfuehrung = false;
  let vorgemacht = 0;
  let handWeg = () => {};
  let lauf = 0; // zählt hoch, wenn die Runde mittendrin neu beginnt (Stufensprung)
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
  // Das Sichtbare darf nie die Runde aufhalten: Fehler darin werden geschluckt.
  const zeigeGrund = () => { try { aktuell.erklaere?.(); } catch { /* Erklärung ohne Bild */ } };
  const erklaere = () => {
    zeigeGrund();
    if (aufgabe?.erklaerung) sprich(aufgabe.erklaerung);
  };

  // Stufenwippe: ein Tipp, und es geht eine Stufe höher oder tiefer; die Runde beginnt neu.
  // Sie ist immer da – auch beim Vormachen und am Rundenende.
  const stufenzahl = el('span', 'stufenzahl', '');
  const hoch = knopf('wippe', el('span', 'emoji', '🔼'), () => wechsle(1));
  const runter = knopf('wippe', el('span', 'emoji', '🔽'), () => wechsle(-1));
  const wippe = el('div', 'stufenwippe', [stufenzahl, el('div', 'wippenknoepfe', [hoch, runter])]);
  const zeigeStufe = () => {
    const stufe = stufeVon(stand, spiel.id);
    stufenzahl.textContent = String(stufe);
    hoch.style.visibility = stufe >= HOECHSTE_STUFE ? 'hidden' : '';
    runter.style.visibility = stufe <= 1 ? 'hidden' : '';
  };

  function wechsle(schritt) {
    const stufe = stufeVon(stand, spiel.id), neu = stufe + schritt;
    if (beendet || neu < 1 || neu > HOECHSTE_STUFE) return;
    stand = setzeStufe(stand, spiel.id, neu);
    beiStand(stand);
    // Alles, was zur alten Aufgabe gehört, ist hinfällig.
    lauf++;
    uhren.forEach(clearTimeout);
    uhren.clear();
    handWeg();
    vorfuehrung = false;
    kopf.classList.remove('still');
    r = neueRunde();
    sterne.forEach(s => s.classList.remove('voll'));
    flaeche.replaceChildren();
    zeigeStufe();
    ton(schritt > 0 ? 'runde' : 'tipp');
    const mein = lauf;
    sprich(`Stufe ${zahl(neu)}.`, { beiEnde: () => { if (mein === lauf) spaeter(naechste, 250); } });
  }

  const sterne = Array.from({ length: AUFGABEN_JE_RUNDE }, () => el('span', 'rundenstern', '⭐'));
  const flaeche = el('div', 'flaeche');
  const kopf = el('header', 'rundenkopf', [
    knopf('rund', '🏠', () => verlasse('start')),
    el('div', 'rundensterne', sterne),
    el('div', 'kopfrechts', [
      knopf('rund', '🔊', () => { if (aufgabe && !vorfuehrung && !r.gesperrt) sprich(aufgabe.ansage); }),
      knopf('rund', '💡', () => {
        if (vorfuehrung || r.gesperrt || r.fertig) return;
        r = hilfeGenommen(r);
        ton('tipp');
        aktuell.hilfe?.();
        erklaere();
      }),
    ]),
    wippe,
  ]);
  buehne.replaceChildren(el('section', 'ansicht runde spielfarbe', [kopf, flaeche]));
  buehne.firstChild.style.setProperty('--spielfarbe', spiel.farbe);

  const helfer = {
    get einstellungen() { return stand.einstellungen; },
    richtig() {
      if (vorfuehrung) return;
      const gekonnt = r.fehler === 0 && !r.hilfeGenutzt;
      const e = geloest(r);
      r = e.r;
      if (!e.gezaehlt) return;
      stand = aufgabeGeloest(stand);
      if (aufgabe.lernt) {
        stand = { ...stand, lernstand: merke(stand.lernstand, aufgabe.lernt.art, aufgabe.lernt.ding, gekonnt) };
      }
      beiStand(stand);
      sterne[r.nr].classList.add('voll');
      huepfe(sterne[r.nr]);
      ton('richtig');
      flaeche.classList.add('geschafft');
      handWeg();

      // Erst erklären, warum es stimmt, dann weiter – frühestens nach der üblichen Pause.
      const beginn = Date.now();
      const mein = lauf;
      let weitergegangen = false;
      const dann = () => {
        if (weitergegangen || mein !== lauf) return;
        weitergegangen = true;
        spaeter(() => {
          r = weiter(r);
          if (r.fertig) zeigeEnde(); else naechste();
        }, Math.max(aufgabe.erklaerung ? 350 : 0, PAUSE_NACH_RICHTIG - (Date.now() - beginn)));
      };
      zeigeGrund();
      if (aufgabe.erklaerung) sprich(aufgabe.erklaerung, { beiEnde: dann }); else dann();
    },
    // warum: ein kurzer Satz, der sagt, was das Angetippte ist („Hase fängt mit H an.").
    fehler(element, warum) {
      if (vorfuehrung) return;
      const e = fehlversuch(r);
      if (e.r === r) return;
      r = e.r;
      ton('daneben');
      wackle(element);
      if (warum) sprich(warum);
      if (e.hilfeFaellig) {
        // Die Hilfe gehört zu genau dieser Aufgabe: Ist sie inzwischen gelöst oder vorbei, bleibt sie aus.
        const nr = r.nr;
        spaeter(() => { if (!r.gesperrt && !r.fertig && r.nr === nr) { aktuell.hilfe?.(); erklaere(); } }, warum ? Math.min(sprechdauer(warum), 3500) : 600);
      }
    },
    teilRichtig(element) {
      if (vorfuehrung || r.gesperrt) return;
      ton('teil');
      huepfe(element);
    },
    // Zeigt die Geste nur ganz am Anfang: erste Aufgabe einer Runde auf Stufe 1.
    hand(element, geste, zielElement) {
      if (vorfuehrung || aufgabe?.erklaerung || r.nr !== 0 || stufeVon(stand, spiel.id) !== 1) return;
      spaeter(() => { handWeg = zeigeHand(element, geste, zielElement); }, 900);
    },
  };

  function ziehe() {
    const stufe = stufeVon(stand, spiel.id);
    for (let versuch = 0; versuch < 5; versuch++) {
      aufgabe = spiel.neueAufgabe(stufe, zufall, stand.einstellungen, stand.lernstand);
      if (JSON.stringify(aufgabe) !== vorige) break;
    }
    vorige = JSON.stringify(aufgabe);
  }

  function male(klasse = '') {
    flaeche.className = `flaeche spiel-${spiel.id} ${klasse}`;
    flaeche.replaceChildren();
    aktuell = spiel.zeige(aufgabe, flaeche, helfer) ?? {};
  }

  function naechste() {
    ziehe();
    const schluessel = `${spiel.id}:${aufgabe.art ?? ''}`;
    // Vormachen lebt von der Erklärung; ohne Vorlesen wäre es ein stummes Flackern.
    if (aufgabe.erklaerung && stand.einstellungen.vorlesen && !stand.gesehen?.[schluessel] && vorgemacht < HOECHSTENS_VORMACHEN) {
      vormachen(schluessel);
      return;
    }
    male();
    sprich(aufgabe.ansage);
  }

  // Zeigen, bevor geübt wird: Die App löst eine Aufgabe dieser Art vor und sagt, warum.
  // Zählt nicht als Aufgabe und gibt keinen Stern.
  function vormachen(schluessel) {
    const mein = lauf; // nach einem Stufensprung ist diese Vorführung hinfällig
    const noch = (fn) => () => { if (mein === lauf) fn(); };
    vorfuehrung = true;
    vorgemacht++;
    kopf.classList.add('still');
    male('vorfuehrung');
    sprich(`Schau zu, ich zeige es dir. ${aufgabe.ansage}`, {
      beiEnde: noch(() => spaeter(() => {
        aktuell.hilfe?.();
        zeigeGrund();
        sprich(aufgabe.erklaerung, {
          beiEnde: noch(() => spaeter(() => {
            stand = { ...stand, gesehen: { ...stand.gesehen, [schluessel]: true } };
            beiStand(stand);
            sprich('Jetzt bist du dran.', {
              beiEnde: noch(() => spaeter(() => {
                vorfuehrung = false;
                kopf.classList.remove('still');
                naechste();
              }, 300)),
            });
          }, 900)),
        });
      }, 500)),
    });
  }

  function zeigeEnde() {
    // Spiele ohne echte Prüfung (freies Malen) kennen keine Fehler: Dort zählt eine Runde höchstens als
    // „gut“, nie als „ganz ohne Hilfe“. So braucht es drei Runden bis zur nächsten Stufe statt einer.
    const ohneHilfe = spiel.langsamerAufstieg ? Math.min(r.ohneHilfe, AUFGABEN_JE_RUNDE - 1) : r.ohneHilfe;
    const ergebnis = rundeBeendet(stand, spiel.id, ohneHilfe, zufall, tag);
    stand = ergebnis.stand;
    // Zählt die Runde für die Tagesreise? Dann gibt es dort einen Schritt weiter.
    const reise = nachRunde?.(stand, spiel.id) ?? null;
    if (reise) stand = reise.stand;
    const zusatz = reise?.zusatz ?? null;
    beiStand(stand);

    const inhalt = [el('div', 'stickerrahmen', el('div', 'neuersticker', STICKER[ergebnis.sticker]))];
    if (ergebnis.pokal) inhalt.push(el('div', 'pokal', '🏆'));
    if (zusatz) {
      inhalt.push(el('div', 'reisestand', [
        el('span', 'emoji', '🗺️'),
        ...[0, 1, 2].map(i => el('span', `reisemarke ${i < zusatz.erledigt ? 'da' : ''}`, i < zusatz.erledigt ? '✅' : '⚪')),
      ]));
    }

    let ansage = zufall.wahl(LOB);
    if (spiel.nachRunde) ansage += ` ${spiel.nachRunde}`;
    if (zusatz?.fertig) {
      // Die Sitzung endet hier ruhig: ein Auftrag für die echte Welt statt eines Weiter-Knopfs.
      if (zusatz.auftrag) inhalt.push(el('div', 'auftrag', [el('span', 'emoji', '👨‍👩‍👦'), el('span', 'auftragtext', zusatz.auftrag)]));
      inhalt.push(el('div', 'endknoepfe', [knopf('gross', '🏠', () => verlasse('start'))]));
      ansage = `Für heute hast du alles geschafft. ${zusatz.auftrag ?? ''}`;
    } else if (zusatz) {
      inhalt.push(el('div', 'endknoepfe', [knopf('gross gruen', '➡️', () => verlasse('weiter')), knopf('gross', '🏠', () => verlasse('start'))]));
    } else {
      inhalt.push(el('div', 'endknoepfe', [knopf('gross gruen', '🔁', () => verlasse('nochmal')), knopf('gross', '🏠', () => verlasse('start'))]));
    }

    flaeche.className = 'flaeche rundenende';
    flaeche.replaceChildren(...inhalt);
    kopf.classList.add('still');
    konfetti(buehne);
    ton('runde');
    sprich(ansage);
  }

  zeigeStufe();
  naechste();
}
