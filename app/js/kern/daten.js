// Alle Bilder sind Emoji des Geräts. Kein Emoji darf in zwei GRUPPEN stehen.

export const GRUPPEN = {
  obst: { emoji: ['🍎', '🍌', '🍓', '🍇', '🍊', '🍐', '🍒', '🍉'], nah: ['gemuese', 'suesses'] },
  gemuese: { emoji: ['🥕', '🥦', '🌽', '🥒', '🍅', '🧅', '🥔', '🍆'], nah: ['obst'] },
  suesses: { emoji: ['🍰', '🍭', '🍬', '🍫', '🍩', '🍪', '🧁', '🍦'], nah: ['obst'] },
  tiere_hof: { emoji: ['🐄', '🐖', '🐑', '🐔', '🐴', '🐐', '🦆', '🐇'], nah: ['tiere_wild'] },
  tiere_wild: { emoji: ['🦁', '🐘', '🦒', '🦓', '🐒', '🐅', '🦛', '🐊'], nah: ['tiere_hof'] },
  insekten: { emoji: ['🐝', '🐞', '🦋', '🐜', '🕷️', '🐛', '🦗', '🐌'], nah: ['tiere_hof', 'tiere_wild'] },
  fahrzeuge: { emoji: ['🚗', '🚌', '🚜', '🚂', '✈️', '🚁', '🚲', '🚒'], nah: ['spielzeug'] },
  kleidung: { emoji: ['👕', '👖', '🧦', '🧤', '🧣', '👗', '🧢', '👟'], nah: ['spielzeug'] },
  werkzeug: { emoji: ['🔨', '🪛', '🔧', '🪚', '✂️', '🖌️', '🧹', '📏'], nah: ['spielzeug'] },
  spielzeug: { emoji: ['🧸', '🪁', '🎈', '⚽', '🪀', '🎲', '🧩', '🪃'], nah: ['werkzeug', 'kleidung'] },
};

// satz: sagt, wohin ein Ding gehört (bei einem Fehlgriff und bei der Hilfe).
// hier: sagt, was in diesen Korb kommt (beim Antippen des Korbs).
// In jedem Korb liegen nur Dinge, bei denen ein Kind nicht lange überlegen muss.
export const SORTIER_THEMEN = {
  warmkalt: {
    koerbe: [
      { symbol: '🔥', wort: 'warm', satz: 'Das ist warm.', hier: 'Hier kommt alles hin, was warm ist.' },
      { symbol: '❄️', wort: 'kalt', satz: 'Das ist kalt.', hier: 'Hier kommt alles hin, was kalt ist.' },
    ],
    dinge: [
      ['☀️', '🕯️', '☕', '🍲', '🌋', '🥵', '🍵', '🍳', '🏜️'],
      ['🧊', '⛄', '🍦', '🍧', '🏔️', '🥶', '🐧', '🐻‍❄️', '🌨️'],
    ],
    ansage: 'Was ist warm? Was ist kalt? Zieh alles an den richtigen Platz.',
  },
  suesssalzig: {
    koerbe: [
      { symbol: '🍭', wort: 'süß', satz: 'Das schmeckt süß.', hier: 'Hier kommt alles hin, was süß schmeckt.' },
      { symbol: '🧂', wort: 'salzig', satz: 'Das schmeckt salzig.', hier: 'Hier kommt alles hin, was salzig schmeckt.' },
    ],
    dinge: [
      ['🍰', '🍬', '🍫', '🍩', '🍪', '🧁', '🍯', '🍮', '🍦'],
      ['🥨', '🍟', '🍕', '🥓', '🍔', '🌭', '🥜', '🍿', '🍗'],
    ],
    ansage: 'Was schmeckt süß? Was schmeckt salzig? Zieh alles an den richtigen Platz.',
  },
  lautleise: {
    koerbe: [
      { symbol: '📢', wort: 'laut', satz: 'Das ist laut.', hier: 'Hier kommt alles hin, was laut ist.' },
      { symbol: '🤫', wort: 'leise', satz: 'Das ist leise.', hier: 'Hier kommt alles hin, was leise ist.' },
    ],
    dinge: [
      ['🥁', '🚒', '✈️', '🎺', '🚨', '🦁', '🚁', '🚂', '🔔'],
      ['🐌', '🐟', '🦋', '🐢', '😴', '🪶', '🐭', '🐜', '🐞'],
    ],
    ansage: 'Was ist laut? Was ist leise? Zieh alles an den richtigen Platz.',
  },
  schwimmtsinkt: {
    // Die Körbe zeigen ein Wasserbecken: links liegt etwas oben auf dem Wasser, rechts am Grund.
    koerbe: [
      { symbol: '🛟', szene: 'oben', wort: 'schwimmt', satz: 'Das schwimmt oben.', hier: 'Hier kommt alles hin, was oben auf dem Wasser schwimmt.' },
      { symbol: '⚓', szene: 'unten', wort: 'geht unter', satz: 'Das geht unter.', hier: 'Hier kommt alles hin, was im Wasser untergeht.' },
    ],
    dinge: [
      ['⛵', '🦆', '🍃', '🪵', '🚤', '⚽', '🦢', '🛶', '🏄'],
      ['🪨', '🔑', '🪙', '🔨', '⚙️', '🔩', '🥄', '🧱', '🔧'],
    ],
    ansage: 'Was schwimmt oben auf dem Wasser? Was geht unter? Zieh alles an den richtigen Platz.',
  },
};

// Ab Stufe 8 gibt es drei Körbe. Aufbau wie oben.
export const SORTIER_THEMEN_DREI = {
  wolebtes: {
    koerbe: [
      { symbol: '🌊', wort: 'Wasser', satz: 'Das lebt im Wasser.', hier: 'Hier kommt alles hin, was im Wasser lebt.' },
      { symbol: '🌳', wort: 'Land', satz: 'Das lebt an Land.', hier: 'Hier kommt alles hin, was an Land lebt.' },
      { symbol: '☁️', wort: 'Luft', satz: 'Das fliegt durch die Luft.', hier: 'Hier kommt alles hin, was durch die Luft fliegt.' },
    ],
    dinge: [
      ['🐟', '🐬', '🐳', '🐙', '🦈', '🦀', '🐠', '🦭'],
      ['🐄', '🐖', '🐘', '🦁', '🐇', '🐴', '🦒', '🐑'],
      ['🦅', '🦋', '🐝', '🦉', '🕊️', '🦇', '🦜', '🐦'],
    ],
    ansage: 'Wo lebt das Tier? Im Wasser, an Land oder in der Luft? Zieh alles an den richtigen Platz.',
  },
  wofaehrtes: {
    koerbe: [
      { symbol: '🛣️', wort: 'Straße', satz: 'Das fährt auf der Straße.', hier: 'Hier kommt alles hin, was auf der Straße fährt.' },
      { symbol: '🌊', wort: 'Wasser', satz: 'Das fährt auf dem Wasser.', hier: 'Hier kommt alles hin, was auf dem Wasser fährt.' },
      { symbol: '☁️', wort: 'Luft', satz: 'Das fliegt durch die Luft.', hier: 'Hier kommt alles hin, was durch die Luft fliegt.' },
    ],
    dinge: [
      ['🚗', '🚌', '🚜', '🚒', '🚲', '🚓', '🚑', '🏍️'],
      ['⛵', '🚤', '🚢', '🛶', '⛴️', '🛥️'],
      ['✈️', '🚁', '🚀', '🛩️', '🪂', '🛸'],
    ],
    ansage: 'Wo fährt das? Auf der Straße, auf dem Wasser oder in der Luft? Zieh alles an den richtigen Platz.',
  },
  essen: {
    koerbe: [
      { symbol: '🍎', wort: 'Obst', satz: 'Das ist Obst.', hier: 'Hier kommt alles Obst hin.' },
      { symbol: '🥕', wort: 'Gemüse', satz: 'Das ist Gemüse.', hier: 'Hier kommt alles Gemüse hin.' },
      { symbol: '🍭', wort: 'Süßes', satz: 'Das ist etwas Süßes.', hier: 'Hier kommt alles Süße hin.' },
    ],
    dinge: [
      ['🍌', '🍓', '🍇', '🍊', '🍐', '🍒', '🍉'],
      ['🥦', '🌽', '🥒', '🧅', '🥔', '🍆'],
      ['🍰', '🍬', '🍫', '🍩', '🍪', '🧁', '🍦'],
    ],
    ansage: 'Was ist Obst? Was ist Gemüse? Was ist etwas Süßes? Zieh alles an den richtigen Platz.',
  },
  wozu: {
    koerbe: [
      { symbol: '👕', wort: 'anziehen', satz: 'Das zieht man an.', hier: 'Hier kommt alles hin, was man anzieht.' },
      { symbol: '🧸', wort: 'spielen', satz: 'Damit spielt man.', hier: 'Hier kommt alles hin, womit man spielt.' },
      { symbol: '🔨', wort: 'bauen', satz: 'Damit baut man.', hier: 'Hier kommt alles hin, womit man baut.' },
    ],
    dinge: [
      ['🧦', '🧤', '🧣', '👗', '🧢', '👟', '👖'],
      ['🪁', '🎈', '⚽', '🪀', '🎲', '🧩'],
      ['🪛', '🔧', '🪚', '🪓', '⛏️', '🧱'],
    ],
    ansage: 'Was zieht man an? Womit spielt man? Womit baut man? Zieh alles an den richtigen Platz.',
  },
};

export const PAAR_THEMEN = {
  beruf_werkzeug: {
    paare: [['👨‍🚒', '🚒'], ['👩‍🍳', '🍳'], ['👨‍⚕️', '🩺'], ['👩‍🌾', '🚜'], ['👨‍🎨', '🎨'], ['👮', '🚓'], ['🧑‍🚀', '🚀'], ['👩‍🏫', '📚']],
    ansage: 'Wer braucht was? Verbinde, was zusammengehört.',
  },
  tier_futter: {
    paare: [['🐰', '🥕'], ['🐵', '🍌'], ['🐭', '🧀'], ['🐶', '🦴'], ['🐝', '🌸'], ['🐿️', '🌰'], ['🐼', '🎋'], ['🐱', '🐟']],
    ansage: 'Wer frisst was? Verbinde, was zusammengehört.',
  },
  alltag: {
    paare: [['🧵', '🪡'], ['🧦', '👟'], ['☔', '🌧️'], ['🧤', '⛄'], ['🕶️', '☀️'], ['🪥', '🦷'], ['🥄', '🥣'], ['⚽', '🥅'], ['🔑', '🚪']],
    ansage: 'Was gehört zusammen? Verbinde.',
  },
};

// Jede Zeile ist eine Geschichte in der richtigen Reihenfolge.
// Nur Geschichten, die ein Kind aus dem Alltag kennt und deren Bilder sich deutlich unterscheiden.
export const ABLAEUFE = [
  ['🥚', '🐣', '🐥', '🐔'],
  ['🌰', '🌱', '🌳'],
  ['🌅', '☀️', '🌙'],
  ['👶', '🧒', '🧑', '🧓'],
  ['🧱', '🏗️', '🏠'],
  ['☁️', '🌧️', '🌈'],
];

export const STICKER = [
  '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯',
  '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🦉', '🦄',
  '🐝', '🦋', '🐢', '🐙', '🐬', '🐳', '🦖', '🦕', '🐘', '🦒',
  '🚗', '🚕', '🚌', '🚓', '🚑', '🚒', '🚜', '🚂', '🚀', '🚁',
  '⛵', '🛸', '🎈', '🎁', '⚽', '🏀', '🎸', '🥁', '🎨', '🧸',
  '🍎', '🍓', '🍉', '🍦', '🍩', '🍭', '🌈', '⭐', '🌻', '👑',
];

// Zu welcher Gruppe gehört ein Emoji?
export function gruppeVon(emoji) {
  for (const [name, g] of Object.entries(GRUPPEN)) if (g.emoji.includes(emoji)) return name;
  return null;
}
