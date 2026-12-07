// Grundformen als SVG und der Zahlknopf mit Punktmenge.

export const FORMEN = ['kreis', 'quadrat', 'dreieck', 'stern', 'herz', 'kreuz'];

export const FARBEN = {
  rot: '#f2545b', gelb: '#ffcf3f', blau: '#3d8bfd', gruen: '#3fbf7f',
  orange: '#ff9838', lila: '#9b6dff', rosa: '#ff9ec7', hellblau: '#9fd4ff',
  grau: '#9aa0a6', weiss: '#ffffff', schwarz: '#2e2e2e', braun: '#9c6b3f',
  dunkelrot: '#9b1c2c', dunkelblau: '#1d3f8f', dunkelgruen: '#1c6b40', hellgruen: '#b4ecc0',
};

const PFADE = {
  kreis: '<circle cx="50" cy="50" r="42"/>',
  quadrat: '<rect x="10" y="10" width="80" height="80" rx="8"/>',
  dreieck: '<polygon points="50,8 94,90 6,90" stroke-linejoin="round"/>',
  stern: '<polygon points="50,5 61,36 95,38 68,58 78,91 50,72 22,91 32,58 5,38 39,36" stroke-linejoin="round"/>',
  herz: '<path d="M50 90 C10 60 4 38 16 22 C28 8 44 12 50 26 C56 12 72 8 84 22 C96 38 90 60 50 90 Z"/>',
  kreuz: '<path d="M36 8 H64 V36 H92 V64 H64 V92 H36 V64 H8 V36 H36 Z" stroke-linejoin="round"/>',
};

const MASSSTAB = { 1: 0.55, 2: 0.78, 3: 1 };

// Liefert SVG-Text für eine Form. farbe ist ein Name aus FARBEN oder ein CSS-Wert.
export function formSvg({ form, farbe, groesse = 3 }) {
  const m = MASSSTAB[groesse] ?? 1;
  const fuellung = FARBEN[farbe] ?? farbe;
  return `<svg class="form" viewBox="0 0 100 100" aria-hidden="true">` +
    `<g transform="translate(50 50) scale(${m}) translate(-50 -50)" fill="${fuellung}" stroke="rgba(0,0,0,0.28)" stroke-width="4">` +
    `${PFADE[form] ?? PFADE.kreis}</g></svg>`;
}

// Knopf mit Ziffer und (wenn gewünscht) der passenden Punktmenge in Fünferreihen.
export function zahlKnopf(n, mitPunkten) {
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 'knopf zahlknopf';
  const ziffer = document.createElement('span');
  ziffer.className = 'ziffer';
  ziffer.textContent = String(n);
  k.append(ziffer);
  if (mitPunkten) {
    const punkte = document.createElement('span');
    punkte.className = 'punkte';
    for (let i = 0; i < n; i++) punkte.append(document.createElement('i'));
    k.append(punkte);
  }
  return k;
}
