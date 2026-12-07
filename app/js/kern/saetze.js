// Gesprochenes wird satzweise zerlegt: Für jeden Satz kann es eine Aufnahme geben.
// So reichen wenige Aufnahmen für sehr viele Ansagen.

// Sätze, die nicht aus den Spielen kommen.
export const LOB = ['Super gemacht!', 'Toll, Paul!', 'Klasse!'];
export const FESTE_SAETZE = [
  ...LOB,
  'Schau zu, ich zeige es dir.',
  'Jetzt bist du dran.',
  'Für heute hast du alles geschafft.',
  'Stufe eins.', 'Stufe zwei.', 'Stufe drei.', 'Stufe vier.', 'Stufe fünf.',
  'Stufe sechs.', 'Stufe sieben.', 'Stufe acht.', 'Stufe neun.', 'Stufe zehn.',
  'Zähle beide Seiten.',
  'Zähle noch einmal.',
  'Klatsche noch einmal mit:',
];

// Naht: An dieser Stelle darf eine Ansage aus zwei Aufnahmen zusammengesetzt werden.
export const NAHT = '|';
export const ohneNaehte = (text) => String(text ?? '').replaceAll(NAHT, '');

// „Banane. Was reimt sich auf Banane? Hase, |Sahne |oder Dose?" →
// „Banane" · „Was reimt sich auf Banane?" · „Hase," · „Sahne" · „oder Dose?"
// Getrennt wird an Satzenden, nach Doppelpunkten und an den Nähten. Ein Punkt am Ende fällt weg,
// überzählige Leerzeichen auch: So teilen sich „Banane." und „Banane" eine Aufnahme.
export const zerlege = (text) => teile(text).map(t => t.satz);

// Wie zerlege, dazu die Art der Pause nach jedem Stück: 'satz', 'komma' oder 'naht'.
export function teile(text) {
  return String(text ?? '')
    .split(/(?<=[.!?:])\s+|\s*\|\s*/)
    .map(s => s.replace(/\s+/g, ' ').replace(/ ([?.!,:])/g, '$1').trim())
    .filter(s => /[\p{L}\p{N}]/u.test(s))
    .map(s => ({
      satz: s.replace(/\.$/, ''),
      pause: /[.!?:]$/.test(s) ? 'satz' : s.endsWith(',') ? 'komma' : 'naht',
    }));
}

// Dateiname einer Aufnahme: acht Hex-Zeichen aus dem Satz (FNV-1a über die UTF-16-Einheiten).
export function schluessel(satz) {
  let h = 0x811c9dc5;
  for (let i = 0; i < satz.length; i++) {
    h ^= satz.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
