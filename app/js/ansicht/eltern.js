// Elternecke: was Paul schon kann, Übersicht je Lernbereich, Stufen, Hinweise, Schalter. Hier darf Text stehen.
import { el, knopf } from '../kern/dom.js';
import { SPIELE } from '../spiele/index.js';
import { setzeStufe, setzeEinstellung, leererStand, HOECHSTE_STUFE } from '../kern/fortschritt.js';
import { uebersicht } from '../kern/bereiche.js';
import { einteilung } from '../kern/lernstand.js';
import { deutscheStimmen, waehleStimme, istKunststimme, TEMPI } from '../kern/stimme.js';
import { sprich } from '../kern/sprache.js';
import { anzahlAufnahmen } from '../kern/aufnahmen.js';

const PROBE = 'Hallo Paul. Maus und Mond fangen beide mit M an. Drei und zwei sind zusammen fünf.';

const SCHALTER = [
  ['ton', 'Töne'],
  ['vorlesen', 'Aufgaben vorlesen und erklären'],
  ['punkte', 'Punkte unter den Ziffern (Zählhilfe)'],
];
const NAMEN = {
  buchstaben: 'Buchstaben kennen', anlaut: 'Anlaute hören', reime: 'Reime', silben: 'Silben klatschen',
  zahlsymbole: 'Zahlen kennen', zaehlen: 'Zählen und Rechnen', wuerfel: 'Würfelblick', zahlenreihe: 'Vorwärts und rückwärts zählen',
  messen: 'Messen und Uhr', nachfahren: 'Nachfahren und Schreiben', malen: 'Selbst malen',
  passtnicht: 'Was passt nicht?', schatten: 'Schatten finden', reihe: 'Reihe fortsetzen', sudoku: 'Bilder-Sudoku',
  labyrinth: 'Labyrinth', wege: 'Verschlungene Wege', sortieren: 'Sortieren', paare: 'Was gehört zusammen?',
  reihenfolge: 'Reihenfolge', formpuzzle: 'Formen', farben: 'Farben mischen', memory: 'Memory', nachtippen: 'Nachtippen',
};
// Kurz und so, wie es die Forschung zu Lern-Apps nahelegt.
const HINWEISE = [
  ['10 bis 20 Minuten am Tag reichen.', 'Die Tagesreise oben auf dem Startbildschirm ist dafür gedacht: drei kurze Spiele, dann ist Schluss.'],
  ['Setzen Sie sich dazu.', 'Kinder lernen mit solchen Apps deutlich mehr, wenn ein Erwachsener daneben sitzt, nachfragt und mitredet.'],
  ['Machen Sie den Auftrag am Ende.', 'Nach der Tagesreise nennt die App eine kleine Aufgabe für die echte Welt, zum Beispiel zusammen Äpfel zählen.'],
  ['Nicht in der Stunde vor dem Schlafen.', 'Und nicht als Ersatz für Vorlesen, Malen und Draußenspielen.'],
  ['Schreiben auch mit Stift auf Papier.', 'Das Nachfahren auf dem Glas zeigt Form und Strichfolge. Die Hand übt erst mit dem Stift richtig.'],
];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const ZAHLEN = Array.from({ length: 21 }, (_, i) => String(i));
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

// Felder für alle Buchstaben oder Zahlen: grün = sitzt, gelb = übt noch, grau = kam noch nicht dran.
function koennenFeld(titel, lernstand, art, alle) {
  const { sicher, uebt } = einteilung(lernstand, art, alle);
  const felder = alle.map(d => el('span', `kannfeld ${sicher.includes(d) ? 'sicher' : uebt.includes(d) ? 'uebt' : 'neu'}`, d));
  return el('div', 'koennen', [
    el('div', 'koennentitel', `${titel}: ${sicher.length} von ${alle.length} sitzen sicher`),
    el('div', 'kannfelder', felder),
  ]);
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

    const kacheln = el('div', 'kennzahlen', [
      ['Sterne', stand.sterne], ['Sticker', stand.album.seiten.reduce((n, s) => n + s.length, 0)],
      ['Runden', runden], ['Spiele ausprobiert', `${gespielt.length} von ${alle.length}`],
      ['Tagesreise heute', `${stand.reise?.erledigt ?? 0} von 3`],
    ].map(([name, wert]) => el('div', 'kennzahl', [el('span', 'kennwert', String(wert)), el('span', 'kennname', name)])));

    // Erst die Kernbereiche, dann das Knobeln.
    const abschnitt = (b) => {
      const stufen = b.spiele.map(s => s.stufe);
      const mittel = (stufen.reduce((n, s) => n + s, 0) / stufen.length).toFixed(1).replace('.', ',');
      return [
        el('h3', 'bereichtitel', [el('span', 'emoji', b.symbol), ` ${b.name}`, el('span', 'bereichstufe', `Stufe im Schnitt ${mittel}`)]),
        ...b.spiele.map(s => zeile(s, stand, setze)),
      ];
    };

    const schalter = SCHALTER.map(([name, text]) => {
      const an = stand.einstellungen[name];
      return el('div', 'elternzeile', [
        el('span', 'elterntext', text),
        knopf(`schalter ${an ? 'an' : 'aus'}`, an ? 'An' : 'Aus', () => setze(setzeEinstellung(stand, name, !an))),
      ]);
    });

    const frage = el('div', 'elternzeile', [
      el('span', 'elterntext', 'Alle Sterne, Sticker, Stufen und den Lernstand löschen'),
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

    // Stimme: die deutschen Stimmen des Geräts, die beste zuerst, jede mit Hörprobe.
    const alleStimmen = globalThis.speechSynthesis?.getVoices?.() ?? [];
    const stimmen = deutscheStimmen(alleStimmen);
    const automatisch = waehleStimme(alleStimmen, '');
    const setzeSprache = (teil) => setze({ ...stand, sprache: { ...stand.sprache, ...teil } });
    const stimmzeile = (name, titel, zusatz) => {
      const gewaehlt = stand.sprache.stimme === name;
      return el('div', 'elternzeile', [
        el('div', 'elterntext', [el('span', 'spielname', titel), ...(zusatz ? [el('span', 'spielangaben', zusatz)] : [])]),
        el('div', 'stufenwahl', [
          knopf('schalter', '▶ Probe', () => sprich(PROBE, { mitStimme: name })),
          knopf(`schalter ${gewaehlt ? 'an' : ''}`, gewaehlt ? 'Gewählt' : 'Wählen', () => setzeSprache({ stimme: name })),
        ]),
      ]);
    };
    const aufnahmen = anzahlAufnahmen();
    const stimmteil = [
      el('div', 'elternzeile', [
        el('div', 'elterntext', [
          el('span', 'spielname', 'Aufgenommene Stimme'),
          el('span', 'spielangaben', aufnahmen
            ? `aktiv: ${aufnahmen} Aufnahmen. Die Stimmen des Geräts lesen nur noch, wofür es keine Aufnahme gibt.`
            : 'nicht vorhanden oder noch nicht geladen: Das Gerät liest vor.'),
        ]),
        ...(aufnahmen ? [el('div', 'stufenwahl', [knopf('schalter', '▶ Probe', () => sprich('Super gemacht! Jetzt bist du dran.'))])] : []),
      ]),
      el('p', 'elternhinweis', 'Klingt die Stimme blechern oder ist sie schwer zu verstehen? Auf dem iPad lassen sich bessere Stimmen laden: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch. Dort eine Stimme mit dem Zusatz „Erweitert" oder „Premium" laden, die App neu öffnen, hier mit „Probe" anhören und wählen.'),
      stimmzeile('', 'Automatisch', automatisch ? `nimmt zurzeit: ${automatisch.name}` : 'auf diesem Gerät wurde keine deutsche Stimme gefunden'),
      ...stimmen.map(s => stimmzeile(s.name, s.name, istKunststimme(s) ? 'klingt künstlich' : '')),
      el('div', 'elternzeile', [
        el('span', 'elterntext', 'Sprechtempo'),
        el('div', 'stufenwahl', TEMPI.map(t => knopf(`schalter ${stand.sprache.tempo === t.wert ? 'an' : ''}`, t.name, () => setzeSprache({ tempo: t.wert })))),
      ]),
    ];

    inhalt.replaceChildren(
      el('h2', 'elterntitel', 'Was Paul schon kann'),
      el('p', 'elternhinweis', 'Grün sitzt sicher, gelb wird noch geübt, grau kam noch nicht dran. Was noch nicht sitzt, kommt in den Spielen häufiger vor; was sitzt, wird ab und zu wiederholt.'),
      koennenFeld('Buchstaben', stand.lernstand, 'buchstaben', ABC),
      koennenFeld('Zahlen', stand.lernstand, 'zahlen', ZAHLEN),
      el('h2', 'elterntitel', 'Übersicht'), kacheln,
      ...(mitHilfe.length ? [el('p', 'elternhinweis warn', `Braucht oft Hilfe: ${mitHilfe.join(', ')}. Hier kann eine niedrigere Stufe oder gemeinsames Spielen helfen.`)] : []),
      ...(stand.reise?.auftrag ? [el('p', 'elternhinweis auftraghinweis', [el('strong', '', 'Auftrag von heute: '), stand.reise.auftrag])] : []),
      el('h2', 'elterntitel', 'So hilft die App am meisten'),
      el('ul', 'tippliste', HINWEISE.map(([fett, rest]) => el('li', '', [el('strong', '', fett), ` ${rest}`]))),
      el('h2', 'elterntitel', 'Lernen: Buchstaben, Laute, Zahlen, Schreiben'),
      el('p', 'elternhinweis', 'Stufe 1 ist leicht, Stufe 10 sehr schwer. Die Stufe steigt von selbst: sofort nach einer Runde ganz ohne Hilfe, sonst nach drei guten Runden. Sie sinkt nach zwei Runden, in denen fast alles nur mit Hilfe ging. „Ohne Hilfe" zählt Aufgaben, die ohne Glühbirne und mit höchstens einem Fehlversuch gelöst wurden.'),
      ...bereiche.filter(b => b.kern).flatMap(abschnitt),
      el('h2', 'elterntitel', 'Knobeln'),
      el('p', 'elternhinweis', 'Diese Spiele stammen aus den Rätselheften. Sie machen Spaß und schaden nicht, für die Schulvorbereitung zählen aber vor allem die Bereiche oben.'),
      ...bereiche.filter(b => !b.kern).flatMap(abschnitt),
      el('h2', 'elterntitel', 'Stimme'), ...stimmteil,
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
  // Manche Geräte melden ihre Stimmen erst kurz nach dem Start.
  const stimmenDa = () => { if (inhalt.isConnected) male(); else globalThis.speechSynthesis?.removeEventListener?.('voiceschanged', stimmenDa); };
  globalThis.speechSynthesis?.addEventListener?.('voiceschanged', stimmenDa);
}
