// Wortliste für die Sprachspiele: Bild, Wort, Anlaut, Silbenzahl, Reimgruppe.
// Der Anlaut ist der Laut am Wortanfang (Sch, St, Pf, Ei, Au, Eu als Ganzes).

const ROH = [
  ['🐭', 'Maus', 'M', 1, 'haus'], ['🌙', 'Mond', 'M', 1], ['🥛', 'Milch', 'M', 1], ['👄', 'Mund', 'M', 1, 'hund'],
  ['🍉', 'Melone', 'M', 3, 'krone'], ['🌽', 'Mais', 'M', 1, 'eis'],
  ['🏠', 'Haus', 'H', 1, 'haus'], ['🐹', 'Hamster', 'H', 2], ['🐰', 'Hase', 'H', 2, 'hase'], ['👖', 'Hose', 'H', 2, 'hose'],
  ['🐔', 'Huhn', 'H', 1], ['🍯', 'Honig', 'H', 2], ['🔨', 'Hammer', 'H', 2], ['🐶', 'Hund', 'H', 1, 'hund'],
  ['🐓', 'Hahn', 'H', 1, 'zahn'], ['🖐️', 'Hand', 'H', 1], ['🚁', 'Hubschrauber', 'H', 3],
  ['🐟', 'Fisch', 'F', 1], ['🦊', 'Fuchs', 'F', 1], ['🐸', 'Frosch', 'F', 1], ['🪶', 'Feder', 'F', 2], ['🔥', 'Feuer', 'F', 2],
  ['🚲', 'Fahrrad', 'F', 2], ['🪰', 'Fliege', 'F', 2, 'fliege'], ['🍼', 'Flasche', 'F', 2, 'tasche'], ['🦶', 'Fuß', 'F', 1],
  ['✈️', 'Flugzeug', 'F', 2],
  ['🍎', 'Apfel', 'A', 2], ['🐒', 'Affe', 'A', 2], ['🍍', 'Ananas', 'A', 3], ['⚓', 'Anker', 'A', 2],
  ['🚗', 'Auto', 'Au', 2], ['👁️', 'Auge', 'Au', 2],
  ['🍌', 'Banane', 'B', 3], ['⚽', 'Ball', 'B', 1], ['🐻', 'Bär', 'B', 1], ['🌳', 'Baum', 'B', 1], ['📕', 'Buch', 'B', 1],
  ['🚌', 'Bus', 'B', 1, 'nuss'], ['🍐', 'Birne', 'B', 2], ['🛏️', 'Bett', 'B', 1], ['🌸', 'Blume', 'B', 2], ['🐝', 'Biene', 'B', 2],
  ['🍞', 'Brot', 'B', 1, 'brot'], ['🥨', 'Brezel', 'B', 2], ['⛵', 'Boot', 'B', 1, 'brot'], ['🦵', 'Bein', 'B', 1, 'schwein'],
  ['🦆', 'Ente', 'E', 2], ['🐘', 'Elefant', 'E', 3], ['🍓', 'Erdbeere', 'E', 3],
  ['🥚', 'Ei', 'Ei', 1], ['🍦', 'Eis', 'Ei', 1, 'eis'], ['🦉', 'Eule', 'Eu', 2],
  ['🐱', 'Katze', 'K', 2, 'katze'], ['🐄', 'Kuh', 'K', 1, 'kuh'], ['👑', 'Krone', 'K', 2, 'krone'], ['🕯️', 'Kerze', 'K', 2],
  ['🍰', 'Kuchen', 'K', 2], ['🧀', 'Käse', 'K', 2], ['🍒', 'Kirsche', 'K', 2], ['🐊', 'Krokodil', 'K', 3],
  ['🫖', 'Kanne', 'K', 2, 'kanne'], ['🏗️', 'Kran', 'K', 1, 'zahn'], ['💋', 'Kuss', 'K', 1, 'nuss'], ['🚑', 'Krankenwagen', 'K', 4],
  ['🦁', 'Löwe', 'L', 2], ['💡', 'Lampe', 'L', 2], ['🪜', 'Leiter', 'L', 2], ['🥄', 'Löffel', 'L', 2], ['🎈', 'Luftballon', 'L', 3],
  ['🌹', 'Rose', 'R', 2, 'hose'], ['🚀', 'Rakete', 'R', 3, 'rakete'], ['🤖', 'Roboter', 'R', 3], ['🌈', 'Regenbogen', 'R', 4],
  ['🍚', 'Reis', 'R', 1, 'eis'], ['☂️', 'Regenschirm', 'R', 3],
  ['☀️', 'Sonne', 'S', 2], ['🧦', 'Socke', 'S', 2, 'socke'], ['🧃', 'Saft', 'S', 1],
  ['🐍', 'Schlange', 'Sch', 2], ['🦋', 'Schmetterling', 'Sch', 3], ['🐑', 'Schaf', 'Sch', 1], ['👟', 'Schuh', 'Sch', 1, 'kuh'],
  ['🐌', 'Schnecke', 'Sch', 2], ['🐷', 'Schwein', 'Sch', 1, 'schwein'], ['✂️', 'Schere', 'Sch', 2], ['🔑', 'Schlüssel', 'Sch', 2],
  ['🧣', 'Schal', 'Sch', 1, 'wal'], ['🦢', 'Schwan', 'Sch', 1, 'zahn'], ['🍫', 'Schokolade', 'Sch', 4], ['🐢', 'Schildkröte', 'Sch', 3],
  ['⛄', 'Schneemann', 'Sch', 2],
  ['⭐', 'Stern', 'St', 1], ['🪨', 'Stein', 'St', 1, 'schwein'], ['💐', 'Strauß', 'St', 1, 'haus'],
  ['🐯', 'Tiger', 'T', 2], ['🍅', 'Tomate', 'T', 3], ['🥁', 'Trommel', 'T', 2], ['🚪', 'Tür', 'T', 1], ['🎺', 'Trompete', 'T', 3, 'rakete'],
  ['🚜', 'Traktor', 'T', 2], ['☕', 'Tasse', 'T', 2], ['🧸', 'Teddy', 'T', 2], ['🌲', 'Tanne', 'T', 2, 'kanne'], ['👜', 'Tasche', 'T', 2, 'tasche'],
  ['🥅', 'Tor', 'T', 1, 'ohr'], ['🗼', 'Turm', 'T', 1, 'wurm'], ['🐾', 'Tatze', 'T', 2, 'katze'], ['🔦', 'Taschenlampe', 'T', 4],
  ['🍕', 'Pizza', 'P', 2], ['🐧', 'Pinguin', 'P', 3], ['🐼', 'Panda', 'P', 2], ['🦜', 'Papagei', 'P', 3],
  ['🐴', 'Pferd', 'Pf', 1], ['🍳', 'Pfanne', 'Pf', 2, 'kanne'],
  ['🐳', 'Wal', 'W', 1, 'wal'], ['☁️', 'Wolke', 'W', 2], ['🐺', 'Wolf', 'W', 1], ['🎲', 'Würfel', 'W', 2], ['🛁', 'Wanne', 'W', 2, 'kanne'],
  ['🪱', 'Wurm', 'W', 1, 'wurm'],
  ['🦒', 'Giraffe', 'G', 3], ['🎸', 'Gitarre', 'G', 3], ['🎁', 'Geschenk', 'G', 2], ['🔔', 'Glocke', 'G', 2, 'socke'], ['🥒', 'Gurke', 'G', 2],
  ['🦓', 'Zebra', 'Z', 2], ['🍋', 'Zitrone', 'Z', 3, 'krone'], ['🚂', 'Zug', 'Z', 1], ['🦷', 'Zahn', 'Z', 1, 'zahn'], ['🐐', 'Ziege', 'Z', 2, 'fliege'],
  ['🧅', 'Zwiebel', 'Z', 2],
  ['🍊', 'Orange', 'O', 3], ['👂', 'Ohr', 'O', 1, 'ohr'], ['🐙', 'Oktopus', 'O', 3],
  ['👃', 'Nase', 'N', 2, 'hase'], ['🥜', 'Nuss', 'N', 1, 'nuss'], ['🪹', 'Nest', 'N', 1], ['🪡', 'Nadel', 'N', 2],
  ['🦖', 'Dino', 'D', 2], ['🍩', 'Donut', 'D', 2], ['🐬', 'Delfin', 'D', 2], ['🥫', 'Dose', 'D', 2, 'hose'],
  ['🏺', 'Vase', 'V', 2, 'hase'],
];

// Mehrsilbige Wörter in Sprechsilben. Einsilbige stehen nicht in der Liste.
const TRENNUNG = Object.fromEntries((
  'Me-lo-ne Hams-ter Ha-se Ho-se Ho-nig Ham-mer Hub-schrau-ber Fe-der Feu-er Fahr-rad Flie-ge Fla-sche Flug-zeug '
  + 'Ap-fel Af-fe A-na-nas An-ker Au-to Au-ge Ba-na-ne Bir-ne Blu-me Bie-ne Bre-zel En-te E-le-fant Erd-bee-re Eu-le '
  + 'Kat-ze Kro-ne Ker-ze Ku-chen Kä-se Kir-sche Kro-ko-dil Kan-ne Kran-ken-wa-gen Lö-we Lam-pe Lei-ter Löf-fel Luft-bal-lon '
  + 'Ro-se Ra-ke-te Ro-bo-ter Re-gen-bo-gen Re-gen-schirm Son-ne So-cke Schlan-ge Schmet-ter-ling Schne-cke Sche-re Schlüs-sel '
  + 'Scho-ko-la-de Schild-krö-te Schnee-mann Ti-ger To-ma-te Trom-mel Trom-pe-te Trak-tor Tas-se Ted-dy Tan-ne Ta-sche Tat-ze '
  + 'Ta-schen-lam-pe Piz-za Pin-gu-in Pan-da Pa-pa-gei Pfan-ne Wol-ke Wür-fel Wan-ne Gi-raf-fe Gi-tar-re Ge-schenk Glo-cke Gur-ke '
  + 'Ze-bra Zi-tro-ne Zie-ge Zwie-bel O-ran-ge Ok-to-pus Na-se Na-del Di-no Do-nut Del-fin Do-se Va-se'
).split(' ').map(w => [w.replaceAll('-', ''), w.split('-')]));

export const WOERTER = ROH.map(([emoji, wort, anlaut, silben, reim = null]) =>
  ({ emoji, wort, anlaut, silben, reim, teile: TRENNUNG[wort] ?? [wort] }));

// Satz über den Wortanfang. Lautgruppen wie Sch oder St werden nicht genannt: Die Stimme würde sie buchstabieren.
export const faengtAn = (w) => (w.anlaut.length === 1 ? `${w.wort} fängt mit ${w.anlaut} an.` : `${w.wort} fängt anders an.`);
export const fangenGleichAn = (a, b) => (a.anlaut.length === 1
  ? `${a.wort}, |${b.wort}. Beide fangen mit ${a.anlaut} an.`
  : `${a.wort}, |${b.wort}. Beide fangen gleich an. Hör genau hin: ${a.wort}, |${b.wort}.`);

export const reimgruppe = (name) => WOERTER.filter(w => w.reim === name);
export const REIMGRUPPEN = [...new Set(WOERTER.map(w => w.reim).filter(Boolean))];

// Wörter, die sich fast auf eine Gruppe reimen. Sie wären als falsche Antwort unfair.
const FAST_REIME = {
  wal: ['Ball'], nuss: ['Fuß'], kanne: ['Banane'], krone: ['Sonne'], ohr: ['Traktor'], katze: ['Tasse'],
  hase: ['Tasse'], socke: ['Wolke'], zahn: ['Banane'],
};
export const fastReime = (gruppe) => FAST_REIME[gruppe] ?? [];

// Wörter, die Kinder oft mit weniger Silben klatschen, als im Wörterbuch stehen.
export const SILBEN_UNKLAR = ['Orange', 'Pinguin'];

// Einzelne Buchstaben, die in den Buchstabenspielen vorkommen (klarer Laut, genug Wörter).
export const BUCHSTABEN = [...new Set(WOERTER.map(w => w.anlaut))]
  .filter(a => a.length === 1 && a !== 'V' && WOERTER.filter(w => w.anlaut === a).length >= 3);

// Laute, die sich für Kinderohren zu ähnlich anhören, um sie als Gegenspieler zu nehmen.
const AEHNLICH = [['B', 'P'], ['D', 'T'], ['G', 'K'], ['M', 'N'], ['F', 'W'], ['F', 'V'], ['W', 'V'], ['F', 'Pf'], ['P', 'Pf'], ['S', 'Z'], ['S', 'Sch'], ['S', 'St'], ['Sch', 'St'], ['Ei', 'E'], ['Eu', 'E'], ['Au', 'A'], ['Ei', 'Eu'],
  // Zwielaute beginnen hörbar wie ein einfacher Vokal: Ei wie A, Eu wie O.
  ['A', 'Ei'], ['Au', 'Ei'], ['O', 'Eu'], ['Z', 'T']];
export const klingenAehnlich = (a, b) => AEHNLICH.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
