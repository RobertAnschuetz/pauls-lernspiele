// Spiel 1: Was passt nicht? Dazu als Variante: Unterschiede zwischen zwei Bildern finden.
import { GRUPPEN } from '../kern/daten.js';
import { el, bild } from '../kern/dom.js';
import { blinke } from '../kern/rueckmeldung.js';

// Bilder, denen man ansieht, in welche Richtung sie schauen (fürs Spiegeln).
const GERICHTET = ['🚗', '🚌', '🚜', '🚂', '🐄', '🐖', '🐑', '🐴', '🐐', '🦆', '🐇', '🐘', '🦒', '🦓', '🐅', '🐊', '🚲', '🚒', '🚁', '🐌', '🐜'];
// Runde Bilder sehen auf dem Kopf genauso aus: Sie werden nie gedreht.
export const RUND = ['🍩', '🍪', '⚽', '🪀', '🍊', '🎲', '🧩', '🕷️'];
const ALLE = Object.values(GRUPPEN).flatMap(g => g.emoji);
const NAMEN = Object.keys(GRUPPEN);
const ANSAGE = 'Ein Bild passt nicht zu den anderen. Tippe es an.';

function gruppe(zufall, nah) {
  const mehrheit = zufall.wahl(NAMEN);
  const fremde = nah
    ? GRUPPEN[mehrheit].nah
    : NAMEN.filter(n => n !== mehrheit && !GRUPPEN[mehrheit].nah.includes(n) && !GRUPPEN[n].nah.includes(mehrheit));
  const drei = zufall.stichprobe(GRUPPEN[mehrheit].emoji, 3).map(emoji => ({ emoji }));
  const fremd = { emoji: zufall.wahl(GRUPPEN[zufall.wahl(fremde)].emoji) };
  const falsch = zufall.ganz(0, 3);
  drei.splice(falsch, 0, fremd);
  return { art: 'gruppe', bilder: drei, falsch, ansage: ANSAGE };
}

function merkmal(zufall, schwer) {
  const falsch = zufall.ganz(0, 3);
  let emoji, anders;
  if (schwer && zufall.zahl() < 0.6) {
    emoji = zufall.wahl(GERICHTET);
    anders = { gespiegelt: true };
  } else {
    emoji = zufall.wahl(ALLE);
    anders = zufall.zahl() < 0.5 && !RUND.includes(emoji) ? { gedreht: 180 } : { klein: true };
  }
  const bilder = [0, 1, 2, 3].map(i => (i === falsch ? { emoji, ...anders } : { emoji }));
  return { art: 'merkmal', bilder, falsch, ansage: ANSAGE };
}

const ZAHLWORT = { 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht' };

// wie: 'fremd' = irgendein anderes Bild; 'aehnlich' = ein anderes Bild aus derselben Gruppe;
// 'merkmal' = dazu ist manches Bild gar nicht ausgetauscht, sondern nur gedreht, kleiner oder gespiegelt.
function unterschiede(zufall, seite, anzahl, wie = 'fremd') {
  const felder = seite * seite;
  const auswahl = zufall.stichprobe(ALLE, felder + anzahl);
  const links = auswahl.slice(0, felder), ersatz = auswahl.slice(felder);
  const abweichend = zufall.stichprobe(links.map((_, i) => i), anzahl).sort((a, b) => a - b);
  const rechts = [...links], merkmale = links.map(() => null);
  abweichend.forEach((stelle, i) => {
    const alt = links[stelle];
    if (wie === 'merkmal' && zufall.zahl() < 0.5) {
      merkmale[stelle] = GERICHTET.includes(alt) && zufall.zahl() < 0.5 ? { gespiegelt: true }
        : zufall.zahl() < 0.5 && !RUND.includes(alt) ? { gedreht: 180 } : { klein: true };
    } else if (wie === 'fremd') {
      rechts[stelle] = ersatz[i];
    } else {
      const verwandte = Object.values(GRUPPEN).find(g => g.emoji.includes(alt)).emoji;
      // Kein Bild soll rechts doppelt liegen: nur Verwandte, die noch nirgends auf der Tafel sind.
      const frei = verwandte.filter(e => !links.includes(e) && !rechts.includes(e));
      rechts[stelle] = frei.length ? zufall.wahl(frei) : ersatz.find(e => !rechts.includes(e));
    }
  });
  return { art: 'unterschiede', seite, links, rechts, merkmale, abweichend, ansage: `Schau genau hin. Im rechten Bild sind ${ZAHLWORT[anzahl]} Sachen anders. Tippe sie an.` };
}

function neueAufgabe(stufe, zufall) {
  if (stufe === 1) return gruppe(zufall, false);
  if (stufe === 2) return zufall.zahl() < 0.5 ? gruppe(zufall, true) : merkmal(zufall, false);
  if (stufe === 3) return zufall.zahl() < 0.5 ? merkmal(zufall, true) : unterschiede(zufall, 3, 3);
  if (stufe === 4) return zufall.zahl() < 0.4 ? merkmal(zufall, true) : unterschiede(zufall, 4, 4);
  if (stufe === 5) return unterschiede(zufall, 4, 5);
  if (stufe === 6) return unterschiede(zufall, 4, 6);
  if (stufe === 7) return unterschiede(zufall, 5, 5);
  if (stufe === 8) return unterschiede(zufall, 5, 7);
  if (stufe === 9) return unterschiede(zufall, 5, 6, 'aehnlich');
  return unterschiede(zufall, 5, 8, 'merkmal');
}

function zeigeReihe(aufgabe, flaeche, runde) {
  const reihe = el('div', 'kartenreihe');
  const karten = aufgabe.bilder.map((b, i) => {
    const k = el('button', 'karte', bild(b.emoji, b));
    k.type = 'button';
    k.addEventListener('click', () => {
      if (i === aufgabe.falsch) { k.classList.add('gefunden'); runde.richtig(); }
      else runde.fehler(k);
    });
    return k;
  });
  reihe.append(...karten);
  flaeche.append(reihe);
  runde.hand(karten[aufgabe.falsch], 'tippen');
  return { hilfe: () => blinke(karten[aufgabe.falsch]) };
}

function zeigeUnterschiede(aufgabe, flaeche, runde) {
  const offen = new Set(aufgabe.abweichend);
  const tafel = (emojis, antippbar) => {
    const t = el('div', `tafel seite${aufgabe.seite}`);
    const felder = emojis.map((e, i) => {
      const f = el(antippbar ? 'button' : 'div', 'feld', bild(e, (antippbar && aufgabe.merkmale?.[i]) || {}));
      if (antippbar) {
        f.type = 'button';
        f.addEventListener('click', () => {
          if (f.classList.contains('gefunden')) return;
          if (!offen.has(i)) { runde.fehler(f); return; }
          offen.delete(i);
          f.classList.add('gefunden');
          if (offen.size === 0) runde.richtig(); else runde.teilRichtig(f);
        });
      }
      return f;
    });
    t.append(...felder);
    return { t, felder };
  };
  const links = tafel(aufgabe.links, false), rechts = tafel(aufgabe.rechts, true);
  flaeche.append(el('div', 'zweitafeln', [links.t, rechts.t]));
  return {
    hilfe: () => {
      const stelle = [...offen][0];
      if (stelle === undefined) return;
      blinke(rechts.felder[stelle]);
      blinke(links.felder[stelle]);
    },
  };
}

export default {
  id: 'passtnicht',
  symbol: '🔍',
  farbe: '#ff8a5c',
  neueAufgabe,
  zeige: (aufgabe, flaeche, runde) =>
    (aufgabe.art === 'unterschiede' ? zeigeUnterschiede : zeigeReihe)(aufgabe, flaeche, runde),
};
