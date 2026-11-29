// Startbildschirm: Sternezahl, Album und eine Kachel je Spiel.
import { el, knopf } from '../kern/dom.js';
import { SPIELE } from '../spiele/index.js';

const HALTEDAUER = 3000;

export function zeigeStart(buehne, stand, { spiel, album, eltern }) {
  const sterne = el('div', 'sternezahl', [el('span', 'emoji', '⭐'), el('span', 'zahl', String(stand.sterne))]);

  // Elternecke: drei Sekunden gedrückt halten.
  let uhr = null;
  const abbruch = () => { clearTimeout(uhr); uhr = null; sterne.classList.remove('gehalten'); };
  sterne.addEventListener('pointerdown', () => {
    if (!eltern) return;
    clearTimeout(uhr); // ein zweiter Finger startet keine zweite Uhr
    sterne.classList.add('gehalten');
    // Nur öffnen, wenn der Startbildschirm noch zu sehen ist (sonst platzt die Elternecke in ein Spiel).
    uhr = setTimeout(() => { abbruch(); if (sterne.isConnected) eltern(); }, HALTEDAUER);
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
      knopf('albumknopf', el('span', 'emoji', '📒'), album),
    ]),
    el('div', 'kacheln', kacheln),
  ]));
}
