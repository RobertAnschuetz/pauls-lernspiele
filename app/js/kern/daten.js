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

export const SORTIER_THEMEN = {
  warmkalt: {
    koerbe: [{ symbol: '🔥', wort: 'warm' }, { symbol: '❄️', wort: 'kalt' }],
    dinge: [
      ['☀️', '🕯️', '☕', '🍲', '🌋', '🥵', '♨️', '🍳', '🏜️'],
      ['🧊', '⛄', '🍦', '🍧', '🏔️', '🥶', '🐧', '⛸️', '🌨️'],
    ],
    ansage: 'Was ist warm? Was ist kalt? Zieh alles an den richtigen Platz.',
  },
  suesssalzig: {
    koerbe: [{ symbol: '🍭', wort: 'süß' }, { symbol: '🧂', wort: 'salzig' }],
    dinge: [
      ['🍰', '🍬', '🍫', '🍩', '🍪', '🧁', '🍯', '🍓', '🍦'],
      ['🥨', '🍟', '🍕', '🥓', '🧀', '🌭', '🥜', '🍿', '🫒'],
    ],
    ansage: 'Was schmeckt süß? Was schmeckt salzig? Zieh alles an den richtigen Platz.',
  },
  lautleise: {
    koerbe: [{ symbol: '📢', wort: 'laut' }, { symbol: '🤫', wort: 'leise' }],
    dinge: [
      ['🥁', '🚒', '✈️', '🎺', '🚨', '🦁', '🎆', '🚂', '⚡'],
      ['🐌', '🐟', '🦋', '🐢', '😴', '🪶', '🐭', '🌙', '🐞'],
    ],
    ansage: 'Was ist laut? Was ist leise? Zieh alles an den richtigen Platz.',
  },
  schwimmtsinkt: {
    koerbe: [{ symbol: '🌊', wort: 'schwimmt' }, { symbol: '⚓', wort: 'geht unter' }],
    dinge: [
      ['⛵', '🦆', '🍃', '🪵', '🎈', '⚽', '🛟', '🍎', '🪶'],
      ['🪨', '🔑', '🪙', '🔨', '⚙️', '🔩', '🥄', '🧱', '💎'],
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
    paare: [['✏️', '📒'], ['🧦', '👟'], ['☔', '🌧️'], ['🧤', '⛄'], ['🕶️', '☀️'], ['🪥', '🦷'], ['🍴', '🍽️'], ['⚽', '🥅'], ['🔑', '🚪']],
    ansage: 'Was gehört zusammen? Verbinde.',
  },
};

// Jede Zeile ist eine Geschichte in der richtigen Reihenfolge.
export const ABLAEUFE = [
  ['🥚', '🐣', '🐥', '🐔'],
  ['🌰', '🌱', '🌳'],
  ['🌅', '☀️', '🌇', '🌙'],
  ['🌑', '🌒', '🌓', '🌔', '🌕'],
  ['👶', '🧒', '🧑', '🧓'],
  ['🧱', '🏗️', '🏠'],
  ['🌾', '🍞', '🥪'],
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
