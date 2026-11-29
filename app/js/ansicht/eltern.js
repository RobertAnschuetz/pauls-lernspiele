// Elternecke: Schalter, Stufen je Spiel, Zurücksetzen. Hier darf Text stehen.
import { el, knopf } from '../kern/dom.js';
import { SPIELE } from '../spiele/index.js';
import { stufeVon, setzeStufe, setzeEinstellung, leererStand, HOECHSTE_STUFE } from '../kern/fortschritt.js';

const SCHALTER = [
  ['ton', 'Töne'],
  ['vorlesen', 'Aufgaben vorlesen'],
  ['punkte', 'Punkte unter den Ziffern'],
];
const NAMEN = {
  passtnicht: 'Was passt nicht?', schatten: 'Schatten finden', reihe: 'Reihe fortsetzen', sudoku: 'Bilder-Sudoku',
  zaehlen: 'Zählen und Rechnen', labyrinth: 'Labyrinth', wege: 'Verschlungene Wege', sortieren: 'Sortieren',
  paare: 'Was gehört zusammen?', reihenfolge: 'Reihenfolge', formpuzzle: 'Formen', farben: 'Farben mischen',
  anlaut: 'Anlaute und Buchstaben', reime: 'Reime', silben: 'Silben klatschen', wuerfel: 'Würfelblick',
  zahlenreihe: 'Zahlenreihe', memory: 'Memory', nachtippen: 'Nachtippen', nachfahren: 'Nachfahren und Schreiben',
};

export function zeigeEltern(buehne, stand, { geaendert, zurueck }) {
  const inhalt = el('div', 'elterninhalt rollbar');
  const setze = (neu) => { stand = neu; geaendert(stand); male(); };

  function male() {
    const schalter = SCHALTER.map(([name, text]) => {
      const an = stand.einstellungen[name];
      const k = knopf(`schalter ${an ? 'an' : 'aus'}`, an ? 'An' : 'Aus', () => setze(setzeEinstellung(stand, name, !an)));
      return el('div', 'elternzeile', [el('span', 'elterntext', text), k]);
    });

    const spiele = SPIELE.map((s) => {
      const aktuell = stufeVon(stand, s.id);
      const stufen = Array.from({ length: HOECHSTE_STUFE }, (_, i) => {
        const k = knopf(`stufenknopf ${i + 1 === aktuell ? 'an' : ''}`, String(i + 1), () => setze(setzeStufe(stand, s.id, i + 1)));
        return k;
      });
      return el('div', 'elternzeile', [
        el('span', 'elterntext', [el('span', 'emoji', s.symbol), ` ${NAMEN[s.id] ?? s.id}`]),
        el('div', 'stufenwahl', stufen),
      ]);
    });

    const frage = el('div', 'elternzeile', [
      el('span', 'elterntext', `${stand.sterne} Sterne, ${stand.album.seiten.reduce((n, s) => n + s.length, 0)} Sticker`),
      knopf('schalter warn', 'Zurücksetzen', () => {
        frage.replaceChildren(
          el('span', 'elterntext', 'Wirklich alle Sterne, Sticker und Stufen löschen?'),
          el('div', 'stufenwahl', [
            knopf('schalter warn', 'Ja, löschen', () => setze({ ...leererStand(), einstellungen: stand.einstellungen })),
            knopf('schalter', 'Nein', male),
          ]),
        );
      }),
    ]);

    inhalt.replaceChildren(
      el('h2', 'elterntitel', 'Einstellungen'), ...schalter,
      el('h2', 'elterntitel', 'Stufe je Spiel (1 = leicht, 5 = schwer)'),
      el('p', 'elternhinweis', 'Die Stufe steigt von selbst: sofort nach einer Runde ganz ohne Hilfe, sonst nach drei guten Runden. Sie sinkt nach zwei Runden, in denen fast alles nur mit Hilfe ging.'),
      ...spiele,
      el('h2', 'elterntitel', 'Fortschritt'), frage,
    );
  }

  buehne.replaceChildren(el('section', 'ansicht eltern', [
    el('header', 'rundenkopf', [knopf('rund', '🏠', zurueck), el('div', 'albumtitel', 'Elternecke'), el('div', 'kopfrechts')]),
    inhalt,
  ]));
  male();
}
