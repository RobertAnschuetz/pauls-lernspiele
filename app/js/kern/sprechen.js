// Was die App sagt: Zahlwörter, Merkwörter zu den Buchstaben und wie lange ein Satz etwa dauert.

const ZAHLWOERTER = [
  'Null', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn',
  'Elf', 'Zwölf', 'Dreizehn', 'Vierzehn', 'Fünfzehn', 'Sechzehn', 'Siebzehn', 'Achtzehn', 'Neunzehn', 'Zwanzig',
];

// Bis 20 als Wort, darüber als Ziffer (die Sprachausgabe liest sie richtig vor).
export const zahlwort = (n) => ZAHLWOERTER[n] ?? String(n);

// „M wie Maus": hilft, den Buchstaben mit seinem Laut zu verbinden.
export const WIE = {
  A: 'Apfel', B: 'Ball', C: 'Clown', D: 'Dino', E: 'Ente', F: 'Fisch', G: 'Giraffe', H: 'Haus', I: 'Igel', J: 'Jacke',
  K: 'Katze', L: 'Löwe', M: 'Maus', N: 'Nase', O: 'Ohr', P: 'Pizza', Q: 'Quark', R: 'Rakete', S: 'Sonne', T: 'Tiger',
  U: 'Uhr', V: 'Vogel', W: 'Wal', X: 'Xylofon', Y: 'Yak', Z: 'Zebra',
};

// Längste Sprechdauer in Millisekunden: Falls das Gerät das Ende nicht meldet, geht es danach weiter.
// Großzügig, denn dieser Wert ist nur ein Wächter: Er darf eine laufende Ansage nicht abschneiden.
export const sprechdauer = (text) => Math.min(15000, 1200 + 110 * String(text ?? '').length);

// Zahlwort mitten im Satz: klein geschrieben.
export const zahl = (n) => zahlwort(n).toLowerCase();

// „Es sind drei", aber „Es ist eins" und „Es ist keins".
export const esSind = (n) => (n === 0 ? 'Es ist keins' : n === 1 ? 'Es ist eins' : `Es sind ${zahl(n)}`);
// „Links sind drei" / „Links ist eins".
export const sind = (n) => (n === 1 ? 'ist eins' : `sind ${zahl(n)}`);

// "Maus, Mond oder Ball". Die Striche sind Nähte: Dort wird die Ansage aus einzelnen Aufnahmen
// zusammengesetzt (siehe saetze.js). Vor dem Vorlesen durch das Gerät fallen sie weg.
export const aufzaehlung = (woerter, bindewort = 'oder') =>
  (woerter.length < 2 ? woerter.join('') : `${woerter.slice(0, -1).join(', |')} |${bindewort} ${woerter.at(-1)}`);
