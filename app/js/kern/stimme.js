// Welche Stimme liest vor? Geräte melden oft zuerst sehr künstliche Stimmen; die sollen nur
// drankommen, wenn es nichts Besseres gibt oder die Eltern sie ausdrücklich wählen. Reine Funktionen.

// Künstlich klingende Stimmen (auf iPad und Mac heißen sie so, mit der Sprache in Klammern dahinter).
const KUNSTSTIMMEN = ['Eddy', 'Flo', 'Grandma', 'Grandpa', 'Reed', 'Rocko', 'Sandy', 'Shelley'];
// Natürlich klingende deutsche Stimmen von Apple.
const GUTE_NAMEN = ['Anna', 'Petra', 'Markus', 'Viktor', 'Yannick', 'Helena', 'Martin'];

export const TEMPI = [
  { wert: 0.7, name: 'Langsam' },
  { wert: 0.85, name: 'Normal' },
  { wert: 1, name: 'Schnell' },
];
export const TEMPO_VOREINSTELLUNG = 0.85;

const ersterName = (stimme) => String(stimme?.name ?? '').split(/[\s(]/)[0];
const istDeutsch = (stimme) => String(stimme?.lang ?? '').toLowerCase().replace('_', '-').startsWith('de');

export const istKunststimme = (stimme) => KUNSTSTIMMEN.includes(ersterName(stimme));

function guete(stimme) {
  const name = String(stimme.name ?? ''), kennung = `${name} ${stimme.voiceURI ?? ''}`.toLowerCase();
  let punkte = 0;
  if (istKunststimme(stimme)) punkte -= 100;
  if (kennung.includes('premium')) punkte += 40;
  else if (kennung.includes('erweitert') || kennung.includes('enhanced')) punkte += 30;
  if (kennung.includes('natural') || kennung.includes('neural')) punkte += 25; // gute Stimmen am PC
  if (GUTE_NAMEN.includes(ersterName(stimme))) punkte += 10;
  if (String(stimme.lang).toLowerCase().replace('_', '-') === 'de-de') punkte += 5;
  return punkte;
}

// Alle deutschen Stimmen, die beste zuerst.
export function deutscheStimmen(stimmen) {
  return [...(stimmen ?? [])].filter(istDeutsch)
    .sort((a, b) => guete(b) - guete(a) || String(a.name).localeCompare(String(b.name)));
}

// Die gewünschte Stimme, wenn es sie (noch) gibt, sonst die beste deutsche. null, wenn es keine deutsche gibt.
export function waehleStimme(stimmen, wunsch) {
  const deutsche = deutscheStimmen(stimmen);
  return deutsche.find(s => wunsch && s.name === wunsch) ?? deutsche[0] ?? null;
}
