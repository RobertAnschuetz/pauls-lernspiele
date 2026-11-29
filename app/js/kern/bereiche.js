// Die Lernbereiche und welche Spiele dazugehören. Reine Daten, ohne Oberfläche.

export const BEREICHE = [
  { id: 'denken', name: 'Logisches Denken', symbol: '🧠', spiele: ['passtnicht', 'reihe', 'sudoku', 'sortieren', 'paare', 'reihenfolge'] },
  { id: 'sehen', name: 'Genau hinsehen', symbol: '👀', spiele: ['schatten', 'labyrinth', 'wege', 'formpuzzle', 'farben'] },
  { id: 'sprache', name: 'Sprache und Laute', symbol: '🗣️', spiele: ['anlaut', 'reime', 'silben'] },
  { id: 'zahlen', name: 'Zahlen und Rechnen', symbol: '🔢', spiele: ['zaehlen', 'wuerfel', 'zahlenreihe'] },
  { id: 'merken', name: 'Merken', symbol: '💭', spiele: ['memory', 'nachtippen'] },
  { id: 'schreiben', name: 'Schreiben', symbol: '✏️', spiele: ['nachfahren'] },
];

export const ALLE_SPIEL_IDS = BEREICHE.flatMap(b => b.spiele);
export const bereichVon = (spielId) => BEREICHE.find(b => b.spiele.includes(spielId)) ?? null;

const AUFGABEN_JE_RUNDE = 5;

// Für die Elternecke: je Bereich jedes Spiel mit Stufe, Runden, Anteil ohne Hilfe und Hinweis.
// hinweis: 'neu' = noch nie gespielt, 'hilfe' = braucht oft Hilfe, null = unauffällig.
export function uebersicht(stand) {
  return BEREICHE.map(b => ({
    id: b.id, name: b.name, symbol: b.symbol,
    spiele: b.spiele.map((id) => {
      const s = stand.statistik?.[id];
      const runden = s?.runden ?? 0;
      const quote = runden ? Math.round((s.ohneHilfe / (runden * AUFGABEN_JE_RUNDE)) * 100) / 100 : null;
      return {
        id,
        stufe: stand.spiele[id]?.stufe ?? 1,
        runden,
        quote,
        zuletzt: s?.zuletzt ?? null,
        hinweis: runden === 0 ? 'neu' : runden >= 2 && quote < 0.5 ? 'hilfe' : null,
      };
    }),
  }));
}
