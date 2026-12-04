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
