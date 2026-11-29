// Gemeinsames für Spiele, bei denen eines oder mehrere von mehreren Bildern anzutippen sind.
import { el, bild } from './dom.js';
import { blinke } from './rueckmeldung.js';

export const wortkarte = (eintrag, klasse = '') => {
  const k = el('button', `karte ${klasse}`, bild(eintrag.emoji));
  k.type = 'button';
  return k;
};

// Genau eines ist richtig. Liefert die Hilfe-Funktion.
export function eineRichtige(knoepfe, richtig, runde, danach) {
  knoepfe.forEach((k, i) => k.addEventListener('click', () => {
    if (i !== richtig) { runde.fehler(k); return; }
    k.classList.add('gefunden');
    danach?.(k);
    runde.richtig();
  }));
  runde.hand(knoepfe[richtig], 'tippen');
  return () => blinke(knoepfe[richtig]);
}

// Mehrere sind richtig; fertig, wenn alle gefunden sind.
export function alleRichtigen(knoepfe, treffer, runde) {
  const offen = new Set(treffer);
  knoepfe.forEach((k, i) => k.addEventListener('click', () => {
    if (k.classList.contains('gefunden')) return;
    if (!offen.has(i)) { runde.fehler(k); return; }
    offen.delete(i);
    k.classList.add('gefunden');
    if (offen.size === 0) runde.richtig(); else runde.teilRichtig(k);
  }));
  return () => { const i = [...offen][0]; if (i !== undefined) blinke(knoepfe[i]); };
}

// "Mond, Hase oder Ball"
export const aufzaehlung = (woerter, bindewort = 'oder') =>
  (woerter.length < 2 ? woerter.join('') : `${woerter.slice(0, -1).join(', ')} ${bindewort} ${woerter.at(-1)}`);

export const nur = ({ emoji, wort }) => ({ emoji, wort });
