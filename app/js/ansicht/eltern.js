// Elternecke: Übersicht je Lernbereich, Stufen, Schalter, Zurücksetzen. Hier darf Text stehen.
import { el, knopf } from '../kern/dom.js';
import { SPIELE } from '../spiele/index.js';
import { setzeStufe, setzeEinstellung, leererStand, HOECHSTE_STUFE } from '../kern/fortschritt.js';
import { uebersicht } from '../kern/bereiche.js';
import { heute, vortag } from '../kern/reise.js';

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
const datum = (tag) => (tag ? `${tag.slice(8, 10)}.${tag.slice(5, 7)}.` : '');

function zeile(spiel, stand, setze) {
  const symbol = SPIELE.find(s => s.id === spiel.id)?.symbol ?? '';
  const angaben = spiel.runden === 0
    ? 'noch nicht gespielt'
    : `${spiel.runden} ${spiel.runden === 1 ? 'Runde' : 'Runden'} · ${Math.round(spiel.quote * 100)} % ohne Hilfe${spiel.zuletzt ? ` · zuletzt ${datum(spiel.zuletzt)}` : ''}`;
  const text = [el('span', 'spielname', [el('span', 'emoji', symbol), ` ${NAMEN[spiel.id] ?? spiel.id}`]), el('span', 'spielangaben', angaben)];
  if (spiel.hinweis === 'hilfe') text.push(el('span', 'marke warn', 'braucht oft Hilfe'));
  const stufen = Array.from({ length: HOECHSTE_STUFE }, (_, i) =>
    knopf(`stufenknopf ${i + 1 === spiel.stufe ? 'an' : ''}`, String(i + 1), () => setze(setzeStufe(stand, spiel.id, i + 1))));
  return el('div', `elternzeile ${spiel.hinweis ?? ''}`, [el('div', 'elterntext', text), el('div', 'stufenwahl', stufen)]);
}

export function zeigeEltern(buehne, stand, { geaendert, zurueck }) {
  const inhalt = el('div', 'elterninhalt rollbar');
  const setze = (neu) => { stand = neu; geaendert(stand); male(); };

  function male() {
    const rollstand = inhalt.scrollTop;
    const bereiche = uebersicht(stand);
    const alle = bereiche.flatMap(b => b.spiele);
    const gespielt = alle.filter(s => s.runden > 0);
    const runden = alle.reduce((n, s) => n + s.runden, 0);
    const mitHilfe = alle.filter(s => s.hinweis === 'hilfe').map(s => NAMEN[s.id]);
    const reise = `${stand.reise?.erledigt ?? 0} von 3`;

    const kacheln = el('div', 'kennzahlen', [
      ['Sterne', stand.sterne], ['Sticker', stand.album.seiten.reduce((n, s) => n + s.length, 0)],
      ['Runden', runden], ['Spiele ausprobiert', `${gespielt.length} von ${alle.length}`],
      ['Tagesreise heute', reise], // Die Serie zählt nur, solange sie heute oder gestern weitergeführt wurde.
      ['Tage in Folge', [heute(), vortag(heute())].includes(stand.serie.tag) ? stand.serie.tage : 0],
    ].map(([name, wert]) => el('div', 'kennzahl', [el('span', 'kennwert', String(wert)), el('span', 'kennname', name)])));

    const abschnitte = bereiche.flatMap((b) => {
      const stufen = b.spiele.map(s => s.stufe);
      const mittel = (stufen.reduce((n, s) => n + s, 0) / stufen.length).toFixed(1).replace('.', ',');
      return [
        el('h3', 'bereichtitel', [el('span', 'emoji', b.symbol), ` ${b.name}`, el('span', 'bereichstufe', `Stufe im Schnitt ${mittel}`)]),
        ...b.spiele.map(s => zeile(s, stand, setze)),
      ];
    });

    const schalter = SCHALTER.map(([name, text]) => {
      const an = stand.einstellungen[name];
      return el('div', 'elternzeile', [
        el('span', 'elterntext', text),
        knopf(`schalter ${an ? 'an' : 'aus'}`, an ? 'An' : 'Aus', () => setze(setzeEinstellung(stand, name, !an))),
      ]);
    });

    const frage = el('div', 'elternzeile', [
      el('span', 'elterntext', 'Alle Sterne, Sticker, Stufen und die Statistik löschen'),
      knopf('schalter warn', 'Zurücksetzen', () => {
        frage.replaceChildren(
          el('span', 'elterntext', 'Wirklich alles löschen? Das lässt sich nicht rückgängig machen.'),
          el('div', 'stufenwahl', [
            knopf('schalter warn', 'Ja, löschen', () => setze({ ...leererStand(), einstellungen: stand.einstellungen })),
            knopf('schalter', 'Nein', male),
          ]),
        );
      }),
    ]);

    inhalt.replaceChildren(
      el('h2', 'elterntitel', 'Übersicht'), kacheln,
      ...(mitHilfe.length ? [el('p', 'elternhinweis warn', `Braucht oft Hilfe: ${mitHilfe.join(', ')}. Hier kann eine niedrigere Stufe oder gemeinsames Spielen helfen.`)] : []),
      el('h2', 'elterntitel', 'Lernbereiche und Stufen'),
      el('p', 'elternhinweis', 'Stufe 1 ist leicht, Stufe 5 schwer. Die Stufe steigt von selbst: sofort nach einer Runde ganz ohne Hilfe, sonst nach drei guten Runden. Sie sinkt nach zwei Runden, in denen fast alles nur mit Hilfe ging. „Ohne Hilfe" zählt Aufgaben, die ohne Glühbirne und mit höchstens einem Fehlversuch gelöst wurden.'),
      ...abschnitte,
      el('h2', 'elterntitel', 'Einstellungen'), ...schalter,
      el('h2', 'elterntitel', 'Zurücksetzen'), frage,
    );
    inhalt.scrollTop = rollstand;
  }

  buehne.replaceChildren(el('section', 'ansicht eltern', [
    el('header', 'rundenkopf', [knopf('rund', '🏠', zurueck), el('div', 'albumtitel', 'Elternecke'), el('div', 'kopfrechts')]),
    inhalt,
  ]));
  male();
}
