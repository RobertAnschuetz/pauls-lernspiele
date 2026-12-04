// Startbildschirm: Sternezahl, Tagesreise, Album; oben die Kernspiele groß, darunter die Knobelspiele.
import { el, knopf } from '../kern/dom.js';
import { SPIELE } from '../spiele/index.js';
import { bereichVon } from '../kern/bereiche.js';

const HALTEDAUER = 3000;

// reise: { spiele: [id, id, id], erledigt } – die heutige Tagesreise.
export function zeigeStart(buehne, stand, { spiel, album, eltern, reise, reiseWeiter, reiseAuftrag }) {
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

  const offen = reise && reise.erledigt < reise.spiele.length;
  const kachel = (s) => {
    const k = knopf('kachel', el('span', 'emoji', s.symbol), () => spiel(s));
    k.style.setProperty('--farbe', s.farbe);
    // Die nächste Station der Reise ist auch in der Kachelwand markiert.
    if (offen && reise.spiele[reise.erledigt] === s.id) k.classList.add('reiseziel');
    return k;
  };
  const kern = SPIELE.filter(s => bereichVon(s.id)?.kern);
  const knobel = SPIELE.filter(s => !bereichVon(s.id)?.kern);

  const kopf = [sterne];
  if (reise) {
    const teile = [el('span', 'emoji reisekarte', '🗺️')];
    reise.spiele.forEach((id, i) => {
      const s = SPIELE.find(x => x.id === id);
      const zustand = i < reise.erledigt ? 'geschafft' : i === reise.erledigt ? 'dran' : 'offen';
      const station = el('span', `station ${zustand}`, el('span', 'emoji', s?.symbol ?? '❔'));
      if (s) station.style.setProperty('--farbe', s.farbe);
      if (i) teile.push(el('span', 'reiseweg'));
      teile.push(station);
    });
    teile.push(el('span', 'emoji reiseende', offen ? '▶️' : '✅'));
    kopf.push(knopf(`reiseknopf ${offen ? '' : 'fertig'}`, teile, () => { if (offen) reiseWeiter(); else reiseAuftrag?.(); }));
  }
  kopf.push(knopf('albumknopf', el('span', 'emoji', '📒'), album));

  buehne.replaceChildren(el('section', 'ansicht start', [
    el('header', 'startkopf', kopf),
    // Ein Bild vor jeder Gruppe sagt, was dort zu finden ist: oben Lernen, unten Knobeln.
    el('div', 'gruppe kern', [el('span', 'gruppenbild emoji', '🎓'), el('div', 'kacheln kern', kern.map(kachel))]),
    el('div', 'gruppe knobel', [el('span', 'gruppenbild emoji', '🧩'), el('div', 'kacheln knobel', knobel.map(kachel))]),
  ]));
}
