// Zustand einer Runde als reine Funktionen: nichts hier fasst die Oberfläche an.

export const AUFGABEN_JE_RUNDE = 5;
const FEHLER_BIS_HILFE = 2;

export function neueRunde() {
  return { nr: 0, ohneHilfe: 0, fehler: 0, hilfeGenutzt: false, gesperrt: false, fertig: false };
}

export function fehlversuch(r) {
  if (r.gesperrt || r.fertig) return { r, hilfeFaellig: false };
  const fehler = r.fehler + 1;
  const hilfeFaellig = fehler === FEHLER_BIS_HILFE;
  return { r: { ...r, fehler, hilfeGenutzt: r.hilfeGenutzt || hilfeFaellig }, hilfeFaellig };
}

export function hilfeGenommen(r) {
  if (r.gesperrt || r.fertig) return r;
  return { ...r, hilfeGenutzt: true };
}

// Sperrt die Aufgabe, damit ein zweites Tippen nicht noch einmal zählt.
export function geloest(r) {
  if (r.gesperrt || r.fertig) return { r, gezaehlt: false };
  return {
    r: { ...r, gesperrt: true, ohneHilfe: r.ohneHilfe + (r.hilfeGenutzt ? 0 : 1) },
    gezaehlt: true,
  };
}

export function weiter(r) {
  if (!r.gesperrt || r.fertig) return r;
  const nr = r.nr + 1;
  return { ...r, nr, fehler: 0, hilfeGenutzt: false, gesperrt: false, fertig: nr >= AUFGABEN_JE_RUNDE };
}
