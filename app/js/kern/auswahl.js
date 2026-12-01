// Gemeinsames für Spiele, bei denen eines oder mehrere von mehreren Bildern anzutippen sind.
import { el, bild } from './dom.js';
import { blinke } from './rueckmeldung.js';

export { aufzaehlung } from './sprechen.js';

export const wortkarte = (eintrag, klasse = '') => {
  const k = el('button', `karte ${klasse}`, bild(eintrag.emoji));
  k.type = 'button';
  return k;
};

// Genau eines ist richtig. warum[i] sagt, was Karte i ist (wird bei einem Fehlgriff gesprochen).
// Liefert die Hilfe-Funktion.
export function eineRichtige(knoepfe, richtig, runde, danach, warum = null) {
  knoepfe.forEach((k, i) => k.addEventListener('click', () => {
    if (i !== richtig) { runde.fehler(k, warum?.[i]); return; }
    k.classList.add('gefunden');
    danach?.(k);
    runde.richtig();
  }));
  runde.hand(knoepfe[richtig], 'tippen');
  return () => blinke(knoepfe[richtig]);
}

// Mehrere sind richtig; fertig, wenn alle gefunden sind.
export function alleRichtigen(knoepfe, treffer, runde, warum = null) {
  const offen = new Set(treffer);
  knoepfe.forEach((k, i) => k.addEventListener('click', () => {
    if (k.classList.contains('gefunden')) return;
    if (!offen.has(i)) { runde.fehler(k, warum?.[i]); return; }
    offen.delete(i);
    k.classList.add('gefunden');
    if (offen.size === 0) runde.richtig(); else runde.teilRichtig(k);
  }));
  return () => { const i = [...offen][0]; if (i !== undefined) blinke(knoepfe[i]); };
}

export const nur = ({ emoji, wort }) => ({ emoji, wort });
