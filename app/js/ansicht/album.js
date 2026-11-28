// Stickeralbum: 60 Felder je Seite, volle Seiten tragen einen Pokal.
import { el, knopf } from '../kern/dom.js';
import { STICKER } from '../kern/daten.js';
import { STICKER_JE_SEITE } from '../kern/fortschritt.js';

export function zeigeAlbum(buehne, stand, { zurueck }) {
  const seiten = stand.album.seiten;
  // Die letzte Seite ist die, an der gerade gesammelt wird.
  let nr = seiten.length - 1;
  const raster = el('div', 'albumraster');
  const titel = el('div', 'albumtitel');
  const links = knopf('rund', '◀️', () => { nr -= 1; male(); });
  const rechts = knopf('rund', '▶️', () => { nr += 1; male(); });

  function male() {
    const seite = seiten[nr];
    const neuester = nr === seiten.length - 1 ? seite[seite.length - 1] : undefined;
    raster.replaceChildren(...STICKER.map((emoji, i) => {
      const feld = el('div', seite.includes(i) ? 'sticker da' : 'sticker fehlt', emoji);
      if (i === neuester) feld.classList.add('neu');
      return feld;
    }));
    const voll = seite.length >= STICKER_JE_SEITE;
    titel.replaceChildren(
      el('span', 'emoji', voll ? '🏆' : '📒'),
      el('span', 'zahl', `${seite.length}`),
    );
    links.hidden = seiten.length < 2;
    rechts.hidden = seiten.length < 2;
    links.disabled = nr === 0;
    rechts.disabled = nr === seiten.length - 1;
  }

  buehne.replaceChildren(el('section', 'ansicht album', [
    el('header', 'rundenkopf', [
      knopf('rund', '🏠', zurueck),
      titel,
      el('div', 'kopfrechts', [links, rechts]),
    ]),
    raster,
  ]));
  male();
}
