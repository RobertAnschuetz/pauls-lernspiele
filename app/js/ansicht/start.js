// Startbildschirm: Sternezahl, Album und eine Kachel je Spiel.
import { el, knopf, bild } from '../kern/dom.js';
import { SPIELE } from '../spiele/index.js';

const HALTEDAUER = 3000;

export function zeigeStart(buehne, stand, { spiel, album, eltern }) {
  const sterne = el('div', 'sternezahl', [el('span', 'emoji', '⭐'), el('span', 'zahl', String(stand.sterne))]);

  // Elternecke: drei Sekunden gedrückt halten.
  let uhr = null;
  const abbruch = () => { clearTimeout(uhr); uhr = null; sterne.classList.remove('gehalten'); };
  sterne.addEventListener('pointerdown', () => {
    if (!eltern) return;
    sterne.classList.add('gehalten');
    uhr = setTimeout(() => { abbruch(); eltern(); }, HALTEDAUER);
  });
  for (const ereignis of ['pointerup', 'pointerleave', 'pointercancel']) sterne.addEventListener(ereignis, abbruch);

  const kacheln = SPIELE.map((s) => {
    const k = knopf('kachel', el('span', 'emoji', s.symbol), () => spiel(s));
    k.style.setProperty('--farbe', s.farbe);
    return k;
  });

  buehne.replaceChildren(el('section', 'ansicht start', [
    el('header', 'startkopf', [
      sterne,
      // PROBE fürs iPad (Bauplan Task 6): Sehen die Schatten gut aus? Wird in Task 7 entfernt.
      el('div', 'schattenprobe', ['🐘', '🚜', '🦋'].flatMap(e => [bild(e), bild(e, { schatten: true })])),
      knopf('albumknopf', el('span', 'emoji', '📒'), album),
    ]),
    el('div', 'kacheln', kacheln),
  ]));
}
