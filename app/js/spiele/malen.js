// Spiel 24: Malen. Paul malt selbst, ohne Vorlage. Die App sagt nur, was.
// Ein Bild lässt sich nicht bewerten. Geprüft wird nur, was sicher zu sehen ist:
// genug gemalt, die genannten Farben benutzt, bei Mengen genug einzelne Striche.
import { el, knopf } from '../kern/dom.js';
import { wackle, ton } from '../kern/rueckmeldung.js';
import { sprich } from '../kern/sprache.js';

export const BLATT = [1000, 700]; // Breite und Höhe des Blatts in eigenen Einheiten

export const STIFTE = [
  { id: 'schwarz', farbe: '#2f2a33', nimm: 'Nimm auch den schwarzen Stift.' },
  { id: 'rot', farbe: '#e5484d', nimm: 'Nimm auch den roten Stift.' },
  { id: 'orange', farbe: '#f5892a', nimm: 'Nimm auch den orangen Stift.' },
  { id: 'gelb', farbe: '#f2c230', nimm: 'Nimm auch den gelben Stift.' },
  { id: 'gruen', farbe: '#46a758', nimm: 'Nimm auch den grünen Stift.' },
  { id: 'blau', farbe: '#3b82f6', nimm: 'Nimm auch den blauen Stift.' },
  { id: 'lila', farbe: '#8e4ec6', nimm: 'Nimm auch den lila Stift.' },
  { id: 'braun', farbe: '#8b5a2b', nimm: 'Nimm auch den braunen Stift.' },
];

const FERTIG = 'Wenn du fertig bist, tippe auf den grünen Haken.';
const ZU_WENIG = 'Male erst noch weiter.';
const ZU_WENIGE = 'Da fehlen noch welche. Male weiter.';

// So viel muss mindestens gemalt sein (Strichlänge in Blatt-Einheiten), bevor der Haken gilt.
const MINDESTENS = [250, 250, 300, 300, 400, 400, 500, 600, 700, 700];
const FARBE_MINDESTENS = 60; // so lang muss der Strich in einer verlangten Farbe mindestens sein

// Je Stufe: [was, Tipp, verlangte Farben, verlangte Anzahl]. Der Tipp sagt, woraus das Bild besteht.
const STUFEN = [
  // 1: einfache Formen und Dinge aus wenigen Strichen
  [
    ['ein Dreieck', 'Ein Dreieck hat drei Ecken und drei gerade Striche.'],
    ['einen Kreis', 'Ein Kreis ist rund wie ein Ball.'],
    ['ein Viereck', 'Ein Viereck hat vier Ecken und vier gerade Striche.'],
    ['ein Haus', 'Ein Haus hat Wände, ein Dach, eine Tür und Fenster.'],
    ['eine Sonne', 'Die Sonne ist ein Kreis mit vielen Strahlen.'],
    ['einen Ball', 'Ein Ball ist rund.'],
  ],
  // 2: Gesicht, Mensch und einfache Dinge
  [
    ['ein Gesicht', 'Ein Gesicht hat zwei Augen, eine Nase und einen Mund.'],
    ['einen Menschen', 'Ein Mensch hat einen Kopf, einen Bauch, zwei Arme und zwei Beine.'],
    ['einen Baum', 'Ein Baum hat einen Stamm und oben viele Blätter.'],
    ['eine Blume', 'Eine Blume hat einen Stiel, Blätter und eine Blüte.'],
    ['einen Apfel', 'Ein Apfel ist rund und hat oben einen kleinen Stiel.'],
    ['eine Wolke', 'Eine Wolke hat viele runde Bögen.'],
    ['ein Herz', 'Ein Herz hat oben zwei Bögen und unten eine Spitze.'],
  ],
  // 3: Tiere und Fahrzeuge
  [
    ['eine Katze', 'Eine Katze hat spitze Ohren, Schnurrhaare und einen langen Schwanz.'],
    ['einen Hund', 'Ein Hund hat vier Beine, zwei Ohren und einen Schwanz.'],
    ['einen Fisch', 'Ein Fisch hat Flossen, ein Auge und einen Schwanz.'],
    ['ein Auto', 'Ein Auto hat Räder, Fenster und Türen.'],
    ['ein Schiff', 'Ein Schiff schwimmt auf dem Wasser und hat oft ein Segel.'],
    ['einen Vogel', 'Ein Vogel hat zwei Flügel, einen Schnabel und zwei Beine.'],
    ['einen Schmetterling', 'Ein Schmetterling hat vier bunte Flügel und zwei Fühler.'],
  ],
  // 4: mit einer bestimmten Farbe
  [
    ['einen roten Apfel', 'Nimm den roten Stift.', ['rot']],
    ['eine gelbe Sonne', 'Nimm den gelben Stift.', ['gelb']],
    ['einen grünen Frosch', 'Nimm den grünen Stift.', ['gruen']],
    ['ein blaues Auto', 'Nimm den blauen Stift.', ['blau']],
    ['einen braunen Bären', 'Nimm den braunen Stift.', ['braun']],
    ['eine lila Blume', 'Nimm den lila Stift.', ['lila']],
    ['einen orangen Fisch', 'Nimm den orangen Stift.', ['orange']],
  ],
  // 5: mit zwei Farben
  [
    ['ein Haus mit rotem Dach und blauer Tür', 'Du brauchst den roten und den blauen Stift.', ['rot', 'blau']],
    ['einen Baum mit braunem Stamm und grünen Blättern', 'Du brauchst den braunen und den grünen Stift.', ['braun', 'gruen']],
    ['eine Blume mit gelber Blüte und grünem Stiel', 'Du brauchst den gelben und den grünen Stift.', ['gelb', 'gruen']],
    ['ein blaues Auto mit schwarzen Rädern', 'Du brauchst den blauen und den schwarzen Stift.', ['blau', 'schwarz']],
    ['eine gelbe Sonne am blauen Himmel', 'Du brauchst den gelben und den blauen Stift.', ['gelb', 'blau']],
    ['einen grünen Apfel mit braunem Stiel', 'Du brauchst den grünen und den braunen Stift.', ['gruen', 'braun']],
  ],
  // 6: eine bestimmte Anzahl
  [
    ['drei Bälle', 'Zähle beim Malen mit: eins, zwei, drei.', [], 3],
    ['vier Blumen', 'Zähle beim Malen mit: eins, zwei, drei, vier.', [], 4],
    ['zwei Häuser', 'Zähle beim Malen mit: eins, zwei.', [], 2],
    ['fünf Sterne', 'Zähle beim Malen mit: eins, zwei, drei, vier, fünf.', [], 5],
    ['drei Fische', 'Zähle beim Malen mit: eins, zwei, drei.', [], 3],
    ['vier Äpfel', 'Zähle beim Malen mit: eins, zwei, drei, vier.', [], 4],
    ['sechs Luftballons', 'Zähle beim Malen mit: eins, zwei, drei, vier, fünf, sechs.', [], 6],
  ],
  // 7: zwei Dinge an der richtigen Stelle
  [
    ['ein Haus und daneben einen Baum', 'Male erst das Haus. Der Baum kommt an die Seite.'],
    ['ein Haus und darüber eine Sonne', 'Male erst das Haus. Die Sonne kommt nach oben.'],
    ['einen Tisch und darunter eine Katze', 'Male erst den Tisch. Die Katze kommt nach unten.'],
    ['einen Tisch und darauf einen Ball', 'Male erst den Tisch. Der Ball liegt oben drauf.'],
    ['einen Baum und darauf einen Vogel', 'Male erst den Baum. Der Vogel sitzt oben drauf.'],
    ['ein Haus und davor ein Auto', 'Male erst das Haus. Das Auto steht davor.'],
    ['Wasser mit einem Fisch und darüber ein Boot', 'Male erst das Wasser. Der Fisch schwimmt unten, das Boot oben.'],
  ],
  // 8: aus dem eigenen Leben
  [
    ['dich selbst', 'Denke an deinen Kopf, deine Haare, Arme, Beine und deine Kleider.'],
    ['deine Familie', 'Wer gehört alles dazu? Male jeden einzeln.'],
    ['dein Lieblingstier', 'Wie viele Beine hat es? Hat es Fell, Federn oder Schuppen?'],
    ['dein Zimmer', 'Was steht in deinem Zimmer? Ein Bett, ein Schrank, deine Spielsachen.'],
    ['einen Spielplatz', 'Auf einem Spielplatz gibt es eine Rutsche, eine Schaukel und einen Sandkasten.'],
    ['einen Bauernhof', 'Auf einem Bauernhof gibt es einen Stall, Tiere und einen Traktor.'],
    ['dein Lieblingsessen', 'Was isst du am liebsten? Male es auf einen Teller.'],
  ],
  // 9: ganze Bilder mit mehreren Dingen
  [
    ['einen Regentag mit Wolken und einem Regenschirm', 'Male graue Wolken, viele Tropfen und jemanden mit Schirm.'],
    ['einen Schneemann im Winter', 'Ein Schneemann hat drei Kugeln, eine Möhre als Nase und einen Hut.'],
    ['einen Strand mit Meer und Sonne', 'Male unten den Sand, dahinter das Meer und oben die Sonne.'],
    ['eine Wiese mit Blumen und Schmetterlingen', 'Male unten das Gras, dann viele Blumen und oben die Schmetterlinge.'],
    ['die Nacht mit Mond und Sternen', 'Male den Mond, viele Sterne und unten ein Haus mit hellen Fenstern.'],
    ['einen Wald mit Tieren', 'Male viele Bäume und dazwischen Tiere, zum Beispiel ein Reh und einen Fuchs.'],
    ['eine Straße mit Häusern und Autos', 'Male unten die Straße, darauf Autos und dahinter die Häuser.'],
  ],
  // 10: aus der eigenen Fantasie
  [
    ['ein Tier, das es gar nicht gibt', 'Mische zwei Tiere: zum Beispiel einen Hund mit Flügeln.'],
    ['ein Raumschiff, das zum Mond fliegt', 'Male das Raumschiff, den Mond und viele Sterne.'],
    ['was du heute erlebt hast', 'Was war heute schön? Wer war dabei?'],
    ['einen Drachen, der eine Burg bewacht', 'Male die Burg mit Türmen und davor den Drachen mit Flügeln.'],
    ['ein Haus unter Wasser', 'Male das Haus, viele Fische und Luftblasen.'],
    ['deinen größten Wunsch', 'Was wünschst du dir? Male es groß in die Mitte.'],
    ['eine Stadt in den Wolken', 'Male große Wolken und darauf Häuser und Brücken.'],
  ],
];

export const laenge = (punkte) => {
  let summe = 0;
  for (let i = 1; i < punkte.length; i++) summe += Math.hypot(punkte[i][0] - punkte[i - 1][0], punkte[i][1] - punkte[i - 1][1]);
  return summe;
};

// Gilt das Bild als fertig? Liefert null oder den Grund: 'wenig', 'anzahl' oder { farbe }.
// striche: [{ farbe: Stift-Id, punkte: [[x, y], …] }]
export function pruefe(aufgabe, striche) {
  if (striche.reduce((s, st) => s + laenge(st.punkte), 0) < aufgabe.mindestens) return 'wenig';
  for (const farbe of aufgabe.farben) {
    const inFarbe = striche.filter(st => st.farbe === farbe).reduce((s, st) => s + laenge(st.punkte), 0);
    if (inFarbe < FARBE_MINDESTENS) return { farbe };
  }
  if (striche.length < aufgabe.anzahl) return 'anzahl';
  return null;
}

function neueAufgabe(stufe, zufall) {
  const [was, tipp, farben = [], anzahl = 1] = zufall.wahl(STUFEN[stufe - 1]);
  return {
    art: 'malen', was, farben, anzahl, mindestens: MINDESTENS[stufe - 1],
    ansage: `Male ${was}. ${FERTIG}`,
    tipp,
    // Rückmeldungen, wenn der Haken zu früh kommt.
    warum: [ZU_WENIG, ...(anzahl > 1 ? [ZU_WENIGE] : []), ...farben.map(f => STIFTE.find(s => s.id === f).nimm)],
  };
}

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, eigenschaften = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(eigenschaften)) e.setAttribute(k, v);
  return e;
};

function zeige(aufgabe, flaeche, runde) {
  const breite = BLATT[0];
  let hoehe = BLATT[1];
  const blatt = svg('svg', { viewBox: `0 0 ${breite} ${hoehe}`, class: 'malblatt' });
  const striche = []; // { farbe, punkte, linie }
  let stift = STIFTE[0], finger = null, aktuell = null, fertig = false;

  const zeichne = (s) => {
    // Ein einzelner Tupfer braucht zwei Punkte, damit er zu sehen ist.
    const p = s.punkte.length === 1 ? [s.punkte[0], [s.punkte[0][0] + 0.1, s.punkte[0][1]]] : s.punkte;
    s.linie.setAttribute('points', p.map(q => q.join(',')).join(' '));
  };
  const punktVon = (e) => {
    const r = blatt.getBoundingClientRect();
    const einheit = Math.min(r.width / breite, r.height / hoehe);
    const x = (e.clientX - r.left - (r.width - breite * einheit) / 2) / einheit;
    const y = (e.clientY - r.top - (r.height - hoehe * einheit) / 2) / einheit;
    return [Math.round(Math.max(0, Math.min(breite, x))), Math.round(Math.max(0, Math.min(hoehe, y)))];
  };

  const haken = knopf('malknopf gruen malfertig', '✅', () => {
    if (fertig) return;
    const grund = pruefe(aufgabe, striche);
    if (grund === null) { fertig = true; blatt.classList.add('fertig'); runde.richtig(); return; }
    if (grund === 'wenig') { ton('tipp'); wackle(haken); sprich(ZU_WENIG); return; }
    if (grund === 'anzahl') { runde.fehler(haken, ZU_WENIGE); return; }
    const s = STIFTE.find(st => st.id === grund.farbe);
    runde.fehler(farbknoepfe[STIFTE.indexOf(s)], s.nimm);
  });
  const zeigeHaken = () => haken.classList.toggle('bereit', pruefe(aufgabe, striche) === null);

  blatt.addEventListener('pointerdown', (e) => {
    if (finger !== null || fertig) return;
    finger = e.pointerId;
    try { blatt.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    aktuell = { farbe: stift.id, punkte: [punktVon(e)], linie: svg('polyline', { class: 'malstrich', stroke: stift.farbe }) };
    striche.push(aktuell);
    blatt.append(aktuell.linie);
    zeichne(aktuell);
  });
  blatt.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger || !aktuell) return;
    const p = punktVon(e), letzter = aktuell.punkte.at(-1);
    if (Math.hypot(p[0] - letzter[0], p[1] - letzter[1]) < 4) return;
    aktuell.punkte.push(p);
    zeichne(aktuell);
  });
  for (const ereignis of ['pointerup', 'pointercancel']) {
    blatt.addEventListener(ereignis, (e) => {
      if (e.pointerId !== finger) return;
      finger = null; aktuell = null;
      zeigeHaken();
    });
  }

  const farbknoepfe = STIFTE.map((s) => {
    const k = knopf('malknopf malfarbe', '', () => {
      stift = s;
      farbknoepfe.forEach(f => f.classList.toggle('gewaehlt', f === k));
    });
    k.style.setProperty('--stift', s.farbe);
    return k;
  });
  farbknoepfe[0].classList.add('gewaehlt');
  // Zurück nimmt den letzten Strich weg.
  const zurueck = knopf('malknopf', '↩️', () => {
    if (fertig || finger !== null) return;
    striche.pop()?.linie.remove();
    zeigeHaken();
  });

  flaeche.append(el('div', 'malfeld', [
    el('div', 'malrahmen', blatt),
    el('div', 'malleiste', [el('div', 'malstifte', farbknoepfe), zurueck, haken]),
  ]));

  // Das Blatt füllt den ganzen Platz, quer wie hochkant: Die Höhe richtet sich nach dem Bildschirm.
  const platz = blatt.getBoundingClientRect();
  if (platz.width > 0 && platz.height > 0) {
    hoehe = Math.round(breite * platz.height / platz.width);
    blatt.setAttribute('viewBox', `0 0 ${breite} ${hoehe}`);
  }

  return {
    // Der Tipp sagt, woraus das Bild besteht. Gezeigt wird nichts: Paul malt selbst.
    hilfe: () => sprich(aufgabe.tipp),
    // Für Prüfungen von außen: die bisher gemalten Striche.
    striche: () => striche.map(({ farbe, punkte }) => ({ farbe, punkte })),
  };
}

export default {
  id: 'malen', symbol: '🖌️', farbe: '#ffb86b', neueAufgabe, zeige,
  nachRunde: 'Male jetzt eines davon mit Stiften auf Papier.',
};
