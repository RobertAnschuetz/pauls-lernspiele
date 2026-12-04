// Formen zum Nachfahren: Linien, Figuren, Ziffern und Großbuchstaben.
// Jede Form ist eine Liste von Strichen in Schreibrichtung, als SVG-Pfad mit M, L, Q, C
// (nur absolute Angaben) in einem Feld von 100 × 140.

export const BREITE = 100, HOEHE = 140;

export const LINIEN = {
  // Schwungübungen wie im Vorschulheft: lang genug, dass der Finger mehrmals die Richtung wechselt.
  zickzack: ['M8 110 L25 40 L42 110 L59 40 L76 110 L92 40'],
  welle: ['M6 70 C14 25 26 25 34 70 C42 115 54 115 62 70 C70 25 82 25 92 70'],
  treppe: ['M10 115 L10 85 L36 85 L36 55 L64 55 L64 25 L90 25'],
  zinnen: ['M8 105 L8 55 L30 55 L30 105 L52 105 L52 55 L74 55 L74 105 L92 105'],
  berge: ['M6 115 L26 45 L40 85 L58 20 L74 85 L84 60 L94 115'],
  schlaufen: ['M6 100 C30 100 45 25 30 25 C15 25 30 100 52 100 C74 100 89 25 74 25 C59 25 72 100 94 100'],
  eckenschnecke: ['M52 72 L52 94 L30 94 L30 50 L74 50 L74 116 L8 116 L8 28 L92 28'],
  boegen: ['M8 105 C8 35 36 35 36 105 C36 35 64 35 64 105 C64 35 92 35 92 105'],
};

export const FORMEN_SPUR = {
  kreis: ['M50 15 C5 15 5 125 50 125 C95 125 95 15 50 15'],
  quadrat: ['M20 30 L80 30 L80 100 L20 100 L20 30'],
  dreieck: ['M50 20 L88 115 L12 115 L50 20'],
  haus: ['M20 120 L20 60 L50 25 L80 60 L80 120 L20 120'],
  stern: ['M50 14 L61 52 L92 52 L67 76 L77 116 L50 92 L23 116 L33 76 L8 52 L39 52 L50 14'],
  pfeil: ['M8 55 L55 55 L55 30 L94 70 L55 110 L55 85 L8 85 L8 55'],
  herz: ['M50 122 C5 88 5 32 30 30 C42 30 50 42 50 52 C50 42 58 30 70 30 C95 32 95 88 50 122'],
  schnecke: ['M50 70 C50 55 68 55 68 70 C68 92 34 92 34 68 C34 35 85 38 84 72 C84 118 16 115 16 68'],
  acht: ['M50 68 C15 55 20 12 50 12 C80 12 85 55 50 68 C10 82 12 128 50 128 C88 128 90 82 50 68'],
};

export const ZIFFERN = {
  0: ['M50 10 C15 10 15 130 50 130 C85 130 85 10 50 10'],
  1: ['M25 42 L55 10 L55 130'],
  2: ['M20 40 C20 2 85 2 80 45 C78 70 40 100 20 130 L85 130'],
  3: ['M20 25 C40 2 85 10 80 40 C78 62 55 68 45 68 C65 68 88 78 85 100 C82 134 35 136 18 115'],
  4: ['M60 10 L15 95 L90 95', 'M65 45 L65 130'],
  5: ['M28 10 L22 62 C40 48 85 55 83 92 C80 134 35 136 18 112', 'M28 10 L75 10'],
  6: ['M72 12 C35 25 18 70 20 95 C22 134 80 136 82 98 C84 60 30 60 22 95'],
  7: ['M18 10 L85 10 L42 130'],
  8: ['M70 28 C62 6 24 8 24 36 C24 58 76 74 76 102 C76 134 24 134 24 102 C24 74 76 58 70 28'],
  9: ['M80 45 C78 5 22 5 20 42 C18 80 78 82 80 45 L80 95 C78 130 40 134 22 118'],
};

export const BUCHSTABEN_FORM = {
  A: ['M50 10 L15 130', 'M50 10 L85 130', 'M28 90 L72 90'],
  B: ['M22 10 L22 130', 'M22 10 C85 5 85 68 22 68 C95 68 95 134 22 130'],
  C: ['M82 35 C65 2 15 5 15 70 C15 134 65 138 84 105'],
  D: ['M22 10 L22 130', 'M22 10 C100 10 100 130 22 130'],
  E: ['M22 10 L22 130', 'M22 10 L80 10', 'M22 70 L70 70', 'M22 130 L80 130'],
  F: ['M22 10 L22 130', 'M22 10 L80 10', 'M22 70 L68 70'],
  G: ['M82 35 C65 2 15 5 15 70 C15 134 70 138 84 100 L84 75 L55 75'],
  H: ['M20 10 L20 130', 'M80 10 L80 130', 'M20 70 L80 70'],
  I: ['M50 10 L50 130'],
  J: ['M65 10 L65 100 C65 136 22 134 20 105'],
  K: ['M22 10 L22 130', 'M80 10 L22 75 L82 130'],
  L: ['M22 10 L22 130 L80 130'],
  M: ['M15 10 L15 130', 'M15 10 L50 80 L85 10 L85 130'],
  N: ['M20 10 L20 130', 'M20 10 L80 130 L80 10'],
  O: ['M50 10 C5 10 5 130 50 130 C95 130 95 10 50 10'],
  P: ['M22 10 L22 130', 'M22 10 C90 5 90 75 22 72'],
  Q: ['M50 10 C5 10 5 130 50 130 C95 130 95 10 50 10', 'M60 100 L88 134'],
  R: ['M22 10 L22 130', 'M22 10 C90 5 90 75 22 72 L82 130'],
  S: ['M80 32 C70 2 18 5 20 40 C22 72 80 62 82 100 C84 136 25 136 16 108'],
  T: ['M50 10 L50 130', 'M15 10 L85 10'],
  U: ['M20 10 L20 90 C20 138 80 138 80 90 L80 10'],
  V: ['M15 10 L50 130 L85 10'],
  W: ['M8 10 L30 130 L50 50 L70 130 L92 10'],
  X: ['M18 10 L82 130', 'M82 10 L18 130'],
  Y: ['M15 10 L50 70 L85 10', 'M50 70 L50 130'],
  Z: ['M18 10 L82 10 L18 130 L82 130'],
};

const laenge = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const FEIN = 48; // Unterteilungen einer Kurve vor dem gleichmäßigen Abtasten

// Zerlegt den Pfad in Teilstücke; jedes Teilstück ist eine dichte Punktfolge.
function teilstuecke(pfad) {
  const teile = [...pfad.matchAll(/([MLQC])([^MLQC]*)/g)].map(m => [m[1], m[2].trim().split(/[\s,]+/).map(Number)]);
  const stuecke = [];
  let ort = [0, 0];
  for (const [befehl, z] of teile) {
    if (befehl === 'M') { ort = [z[0], z[1]]; continue; }
    if (befehl === 'L') {
      for (let i = 0; i < z.length; i += 2) { stuecke.push([ort, [z[i], z[i + 1]]]); ort = [z[i], z[i + 1]]; }
      continue;
    }
    const breite = befehl === 'Q' ? 4 : 6;
    for (let i = 0; i < z.length; i += breite) {
      const p = [ort];
      for (let k = 0; k < breite; k += 2) p.push([z[i + k], z[i + k + 1]]);
      const punkt = (t) => {
        const u = 1 - t;
        return befehl === 'Q'
          ? [0, 1].map(d => u * u * p[0][d] + 2 * u * t * p[1][d] + t * t * p[2][d])
          : [0, 1].map(d => u * u * u * p[0][d] + 3 * u * u * t * p[1][d] + 3 * u * t * t * p[2][d] + t * t * t * p[3][d]);
      };
      stuecke.push(Array.from({ length: FEIN + 1 }, (_, n) => punkt(n / FEIN)));
      ort = p[p.length - 1];
    }
  }
  return stuecke;
}

// Tastet einen Strich in Punkten ab, die höchstens `abstand` auseinanderliegen.
// Anfang, Ende und alle Ecken sind dabei.
export function punkteVon(pfad, abstand) {
  const punkte = [];
  for (const stueck of teilstuecke(pfad)) {
    const wege = [0];
    for (let i = 1; i < stueck.length; i++) wege.push(wege[i - 1] + laenge(stueck[i], stueck[i - 1]));
    const gesamt = wege[wege.length - 1];
    const schritte = Math.max(1, Math.ceil(gesamt / abstand));
    for (let n = punkte.length ? 1 : 0; n <= schritte; n++) {
      const ziel = (gesamt * n) / schritte;
      let i = 1;
      while (i < wege.length - 1 && wege[i] < ziel) i++;
      const t = wege[i] === wege[i - 1] ? 0 : (ziel - wege[i - 1]) / (wege[i] - wege[i - 1]);
      punkte.push([0, 1].map(d => stueck[i - 1][d] + (stueck[i][d] - stueck[i - 1][d]) * t));
    }
  }
  return punkte;
}
