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

// Geschätzte Sprechdauer in Millisekunden: Falls das Gerät das Ende nicht meldet, geht es danach weiter.
export const sprechdauer = (text) => Math.min(7000, 900 + 75 * String(text ?? '').length);

// "Maus, Mond oder Ball"
export const aufzaehlung = (woerter, bindewort = 'oder') =>
  (woerter.length < 2 ? woerter.join('') : `${woerter.slice(0, -1).join(', ')} ${bindewort} ${woerter.at(-1)}`);
