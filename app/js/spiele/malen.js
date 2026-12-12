// Spiel 24: Malen. Es beginnt mit Bildern, denen etwas fehlt (dem Haus das Dach), dann fehlt die halbe
// Seite, und ab Stufe 4 malt Paul ganz allein, ohne Vorlage. Die App sagt nur, was.
// Ein freies Bild lässt sich nicht bewerten. Geprüft wird nur, was sicher zu sehen ist:
// das Fehlende an der richtigen Stelle, genug gemalt, die genannten Farben, bei Mengen genug Striche.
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
const MINDESTENS = [80, 80, 150, 250, 250, 300, 350, 400, 600, 700];
const FARBE_MINDESTENS = 60; // so lang muss der Strich in einer verlangten Farbe mindestens sein

// Bilder zum Ergänzen liegen in einem Feld von 600 mal 500, mitten auf dem Blatt.
export const BILD = [600, 500];
const FEHLT_NOCH = 'Schau genau hin: Da fehlt noch etwas.';
const HAELFTE = 'Male die andere Hälfte dazu.';
const HAELFTE_TIPP = 'Die andere Hälfte sieht genauso aus, nur umgedreht.';
// So nah muss ein Strich am Fehlenden liegen, und so viel davon muss getroffen sein.
const NAEHE = [75, 65, 65], ANTEIL = [0.6, 0.6, 0.55];

const runde2 = (p) => p.map(([x, y]) => [Math.round(x), Math.round(y)]);
// Kreis, Ei oder Bogen als Punktfolge. Winkel in Grad, 0 zeigt nach rechts, 90 nach unten.
const bogen = (mx, my, rx, ry = rx, von = 0, bis = 360) => {
  const p = [];
  for (let w = von; w <= bis; w += 12) p.push([mx + rx * Math.cos(w * Math.PI / 180), my + ry * Math.sin(w * Math.PI / 180)]);
  return runde2(p);
};
const kasten = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]];
const gespiegelt = (linien) => linien.map(p => p.map(([x, y]) => [BILD[0] - x, y]));
const strahl = (grad, innen, aussen) => runde2([innen, aussen].map(r => [300 + r * Math.cos(grad * Math.PI / 180), 250 + r * Math.sin(grad * Math.PI / 180)]));
const KOPF = bogen(300, 250, 180), NASE = [[300, 225], [285, 275], [305, 275]];
const AUGEN = [bogen(235, 195, 20), bogen(365, 195, 20)], MUND = bogen(300, 290, 85, 60, 20, 160);
const WAENDE = kasten(150, 220, 450, 460), DACH = [[130, 225], [300, 70], [470, 225]];
const STERN = Array.from({ length: 10 }, (_, i) => strahl(-90 + i * 36, 0, i % 2 ? 80 : 190)[1]);

// Stufe 1 und 2: [was, Satz, Fürwort, Tipp, Vorgabe, Fehlendes]. Paul malt nur das Fehlende.
const ERGAENZEN = [
  [
    ['haus-dach', 'Dem Haus fehlt das Dach.', 'es', 'Das Dach sitzt oben auf dem Haus und ist spitz.',
      [WAENDE, kasten(270, 340, 330, 460), kasten(180, 260, 240, 320), kasten(360, 260, 420, 320)], [DACH]],
    ['sonne-strahlen', 'Der Sonne fehlen die Strahlen.', 'sie', 'Die Strahlen sind viele Striche rund um die Sonne.',
      [bogen(300, 250, 85)], [0, 45, 90, 135, 180, 225, 270, 315].map(g => strahl(g, 115, 185))],
    ['gesicht-mund', 'Dem Gesicht fehlt der Mund.', 'ihn', 'Der Mund ist unter der Nase.', [KOPF, ...AUGEN, NASE], [MUND]],
    ['auto-raeder', 'Dem Auto fehlen die Räder.', 'sie', 'Die Räder sind zwei Kreise unten am Auto.',
      [[[70, 370], [70, 280], [170, 280], [220, 200], [390, 200], [440, 280], [530, 280], [530, 370], [70, 370]]],
      [bogen(180, 385, 45), bogen(420, 385, 45)]],
    ['blume-stiel', 'Der Blume fehlt der Stiel.', 'ihn', 'Der Stiel ist ein langer Strich nach unten.',
      [bogen(300, 130, 30), ...[0, 60, 120, 180, 240, 300].map(g => bogen(300 + 55 * Math.cos(g * Math.PI / 180), 130 + 55 * Math.sin(g * Math.PI / 180), 28))],
      [[[300, 215], [300, 470]]]],
    ['tisch-beine', 'Dem Tisch fehlen die Beine.', 'sie', 'Die Beine sind Striche nach unten, links und rechts.',
      [kasten(90, 170, 510, 215)], [[[130, 215], [130, 450]], [[470, 215], [470, 450]]]],
    ['ballon-schnur', 'Dem Luftballon fehlt die Schnur.', 'sie', 'Die Schnur hängt unten am Ballon.',
      [bogen(300, 170, 110, 130), [[290, 300], [300, 315], [310, 300]]], [[[300, 315], [300, 480]]]],
  ],
  [
    ['gesicht-augen', 'Dem Gesicht fehlen die Augen und der Mund.', 'sie', 'Die Augen sind oben, der Mund ist unter der Nase.', [KOPF, NASE], [...AUGEN, MUND]],
    ['mensch-arme', 'Dem Menschen fehlen die Arme.', 'sie', 'Die Arme sind zwei Striche links und rechts am Bauch.',
      [bogen(300, 90, 55), [[300, 145], [300, 330]], [[300, 330], [230, 470]], [[300, 330], [370, 470]]],
      [[[300, 200], [190, 270]], [[300, 200], [410, 270]]]],
    ['katze-ohren', 'Der Katze fehlen die Ohren.', 'sie', 'Die Ohren sind zwei spitze Dreiecke oben am Kopf.',
      [bogen(300, 290, 170, 150), bogen(235, 255, 18), bogen(365, 255, 18), [[285, 310], [315, 310], [300, 330], [285, 310]],
        [[250, 335], [150, 320]], [[250, 350], [150, 365]], [[350, 335], [450, 320]], [[350, 350], [450, 365]]],
      [[[175, 190], [165, 70], [265, 150]], [[425, 190], [435, 70], [335, 150]]]],
    ['baum-krone', 'Dem Baum fehlt die Krone.', 'sie', 'Die Krone ist oben auf dem Stamm, groß und rund.',
      [[[270, 470], [270, 300]], [[330, 470], [330, 300]], [[180, 470], [420, 470]]], [bogen(300, 180, 150, 135)]],
    ['haus-tuer', 'Dem Haus fehlen die Tür und ein Fenster.', 'sie', 'Die Tür ist unten in der Mitte, das Fenster daneben.',
      [WAENDE, DACH], [kasten(265, 330, 335, 460), kasten(180, 260, 240, 320)]],
    ['fisch-schwanz', 'Dem Fisch fehlt der Schwanz.', 'ihn', 'Der Schwanz ist hinten am Fisch, wie ein Dreieck.',
      [bogen(260, 250, 170, 100), bogen(170, 225, 12)], [[[430, 250], [540, 170], [540, 330], [430, 250]]]],
    ['leiter-sprossen', 'Der Leiter fehlen die Sprossen.', 'sie', 'Die Sprossen sind Striche von links nach rechts.',
      [[[220, 40], [220, 470]], [[380, 40], [380, 470]]], [100, 190, 280, 370].map(y => [[220, y], [380, y]])],
  ],
];
// Stufe 3: Die linke Hälfte ist da, die rechte malt Paul.
const HALBE = [
  ['herz', 'Das ist ein halbes Herz.', [[[300, 140], [260, 95], [200, 85], [150, 115], [130, 170], [150, 240], [210, 320], [300, 420]]]],
  ['tanne', 'Das ist eine halbe Tanne.', [[[300, 60], [210, 180], [260, 180], [170, 300], [240, 300], [140, 420], [280, 420], [280, 470], [300, 470]]]],
  ['haus', 'Das ist ein halbes Haus.', [[[300, 70], [130, 220], [150, 220], [150, 460], [300, 460]]]],
  ['schmetterling', 'Das ist ein halber Schmetterling.',
    [[[300, 220], [220, 110], [130, 110], [110, 200], [200, 260], [300, 250]], [[300, 260], [200, 280], [150, 350], [210, 400], [300, 300]]]],
  ['stern', 'Das ist ein halber Stern.', [[0, 9, 8, 7, 6, 5].map(i => STERN[i])]],
  ['pilz', 'Das ist ein halber Pilz.', [[...bogen(300, 230, 200, 160, 180, 270), [300, 70]], [[100, 230], [300, 230]], [[255, 230], [245, 440], [300, 440]]]],
];

// Ab Stufe 4 ganz allein. Je Stufe: [was, Tipp, verlangte Farben, verlangte Anzahl]. Der Tipp sagt, woraus das Bild besteht.
const FREI = [
  // 4: einfache Formen und Dinge aus wenigen Strichen
  [
    ['ein Dreieck', 'Ein Dreieck hat drei Ecken und drei gerade Striche.'],
    ['einen Kreis', 'Ein Kreis ist rund wie ein Ball.'],
    ['ein Viereck', 'Ein Viereck hat vier Ecken und vier gerade Striche.'],
    ['ein Haus', 'Ein Haus hat Wände, ein Dach, eine Tür und Fenster.'],
    ['eine Sonne', 'Die Sonne ist ein Kreis mit vielen Strahlen.'],
    ['einen Ball', 'Ein Ball ist rund.'],
  ],
  // 5: Gesicht, Mensch und einfache Dinge
  [
    ['ein Gesicht', 'Ein Gesicht hat zwei Augen, eine Nase und einen Mund.'],
    ['einen Menschen', 'Ein Mensch hat einen Kopf, einen Bauch, zwei Arme und zwei Beine.'],
    ['einen Baum', 'Ein Baum hat einen Stamm und oben viele Blätter.'],
    ['eine Blume', 'Eine Blume hat einen Stiel, Blätter und eine Blüte.'],
    ['einen Apfel', 'Ein Apfel ist rund und hat oben einen kleinen Stiel.'],
    ['eine Wolke', 'Eine Wolke hat viele runde Bögen.'],
    ['ein Herz', 'Ein Herz hat oben zwei Bögen und unten eine Spitze.'],
  ],
  // 6: Tiere und Fahrzeuge
  [
    ['eine Katze', 'Eine Katze hat spitze Ohren, Schnurrhaare und einen langen Schwanz.'],
    ['einen Hund', 'Ein Hund hat vier Beine, zwei Ohren und einen Schwanz.'],
    ['einen Fisch', 'Ein Fisch hat Flossen, ein Auge und einen Schwanz.'],
    ['ein Auto', 'Ein Auto hat Räder, Fenster und Türen.'],
    ['ein Schiff', 'Ein Schiff schwimmt auf dem Wasser und hat oft ein Segel.'],
    ['einen Vogel', 'Ein Vogel hat zwei Flügel, einen Schnabel und zwei Beine.'],
    ['einen Schmetterling', 'Ein Schmetterling hat vier bunte Flügel und zwei Fühler.'],
  ],
  // 7: mit einer oder zwei bestimmten Farben
  [
    ['einen roten Apfel', 'Nimm den roten Stift.', ['rot']],
    ['eine gelbe Sonne', 'Nimm den gelben Stift.', ['gelb']],
    ['einen grünen Frosch', 'Nimm den grünen Stift.', ['gruen']],
    ['ein blaues Auto', 'Nimm den blauen Stift.', ['blau']],
    ['einen braunen Bären', 'Nimm den braunen Stift.', ['braun']],
    ['eine lila Blume', 'Nimm den lila Stift.', ['lila']],
    ['einen orangen Fisch', 'Nimm den orangen Stift.', ['orange']],
    ['ein Haus mit rotem Dach und blauer Tür', 'Du brauchst den roten und den blauen Stift.', ['rot', 'blau']],
    ['einen Baum mit braunem Stamm und grünen Blättern', 'Du brauchst den braunen und den grünen Stift.', ['braun', 'gruen']],
    ['eine Blume mit gelber Blüte und grünem Stiel', 'Du brauchst den gelben und den grünen Stift.', ['gelb', 'gruen']],
    ['ein blaues Auto mit schwarzen Rädern', 'Du brauchst den blauen und den schwarzen Stift.', ['blau', 'schwarz']],
    ['eine gelbe Sonne am blauen Himmel', 'Du brauchst den gelben und den blauen Stift.', ['gelb', 'blau']],
    ['einen grünen Apfel mit braunem Stiel', 'Du brauchst den grünen und den braunen Stift.', ['gruen', 'braun']],
  ],
  // 8: eine bestimmte Anzahl oder zwei Dinge an der richtigen Stelle
  [
    ['drei Bälle', 'Zähle beim Malen mit: eins, zwei, drei.', [], 3],
    ['vier Blumen', 'Zähle beim Malen mit: eins, zwei, drei, vier.', [], 4],
    ['zwei Häuser', 'Zähle beim Malen mit: eins, zwei.', [], 2],
    ['fünf Sterne', 'Zähle beim Malen mit: eins, zwei, drei, vier, fünf.', [], 5],
    ['drei Fische', 'Zähle beim Malen mit: eins, zwei, drei.', [], 3],
    ['vier Äpfel', 'Zähle beim Malen mit: eins, zwei, drei, vier.', [], 4],
    ['sechs Luftballons', 'Zähle beim Malen mit: eins, zwei, drei, vier, fünf, sechs.', [], 6],
    ['ein Haus und daneben einen Baum', 'Male erst das Haus. Der Baum kommt an die Seite.'],
    ['ein Haus und darüber eine Sonne', 'Male erst das Haus. Die Sonne kommt nach oben.'],
    ['einen Tisch und darunter eine Katze', 'Male erst den Tisch. Die Katze kommt nach unten.'],
    ['einen Tisch und darauf einen Ball', 'Male erst den Tisch. Der Ball liegt oben drauf.'],
    ['einen Baum und darauf einen Vogel', 'Male erst den Baum. Der Vogel sitzt oben drauf.'],
    ['ein Haus und davor ein Auto', 'Male erst das Haus. Das Auto steht davor.'],
    ['Wasser mit einem Fisch und darüber ein Boot', 'Male erst das Wasser. Der Fisch schwimmt unten, das Boot oben.'],
  ],
  // 9: aus dem eigenen Leben und ganze Bilder mit mehreren Dingen
  [
    ['dich selbst', 'Denke an deinen Kopf, deine Haare, Arme, Beine und deine Kleider.'],
    ['deine Familie', 'Wer gehört alles dazu? Male jeden einzeln.'],
    ['dein Lieblingstier', 'Wie viele Beine hat es? Hat es Fell, Federn oder Schuppen?'],
    ['dein Zimmer', 'Was steht in deinem Zimmer? Ein Bett, ein Schrank, deine Spielsachen.'],
    ['einen Spielplatz', 'Auf einem Spielplatz gibt es eine Rutsche, eine Schaukel und einen Sandkasten.'],
    ['einen Bauernhof', 'Auf einem Bauernhof gibt es einen Stall, Tiere und einen Traktor.'],
    ['dein Lieblingsessen', 'Was isst du am liebsten? Male es auf einen Teller.'],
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

// Alle Punkte einer Linie, so dicht, dass keine Lücke größer als der Schritt ist.
const dicht = (punkte, schritt = 15) => {
  const p = [punkte[0]];
  for (let i = 1; i < punkte.length; i++) {
    const [ax, ay] = punkte[i - 1], [bx, by] = punkte[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / schritt));
    for (let k = 1; k <= n; k++) p.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
  }
  return p;
};

// Welcher Anteil des Fehlenden ist gemalt? Ein Punkt gilt, wenn ein Strich höchstens radius entfernt liegt.
export function abdeckung(fehlt, striche, radius) {
  const ziel = fehlt.flatMap(l => dicht(l, 20)), gemalt = striche.flatMap(s => dicht(s.punkte));
  if (!ziel.length) return 1;
  const nah = ziel.filter(([x, y]) => gemalt.some(([gx, gy]) => Math.hypot(gx - x, gy - y) <= radius));
  return nah.length / ziel.length;
}

// Gilt das Bild als fertig? Liefert null oder den Grund: 'wenig', 'fehlt', 'anzahl' oder { farbe }.
// striche: [{ farbe: Stift-Id, punkte: [[x, y], …] }]. versatz: wo das Bild zum Ergänzen auf dem Blatt liegt.
export function pruefe(aufgabe, striche, versatz = [0, 0]) {
  if (striche.reduce((s, st) => s + laenge(st.punkte), 0) < aufgabe.mindestens) return 'wenig';
  if (aufgabe.fehlt) {
    const imBild = striche.map(s => ({ ...s, punkte: s.punkte.map(([x, y]) => [x - versatz[0], y - versatz[1]]) }));
    if (abdeckung(aufgabe.fehlt, imBild, aufgabe.naehe) < aufgabe.anteil) return 'fehlt';
    // Fehlen mehrere Teile (zwei Arme, acht Strahlen), muss von den meisten jedes für sich gemalt sein.
    const teile = aufgabe.fehlt.filter(l => abdeckung([l], imBild, aufgabe.naehe) >= 0.6).length;
    if (teile < Math.ceil(aufgabe.fehlt.length * 0.75)) return 'fehlt';
  }
  for (const farbe of aufgabe.farben) {
    const inFarbe = striche.filter(st => st.farbe === farbe).reduce((s, st) => s + laenge(st.punkte), 0);
    if (inFarbe < FARBE_MINDESTENS) return { farbe };
  }
  if (striche.length < aufgabe.anzahl) return 'anzahl';
  return null;
}

function neueAufgabe(stufe, zufall) {
  const mindestens = MINDESTENS[stufe - 1];
  if (stufe <= 3) {
    const grund = { farben: [], anzahl: 1, mindestens, naehe: NAEHE[stufe - 1], anteil: ANTEIL[stufe - 1], warum: [ZU_WENIG, FEHLT_NOCH] };
    if (stufe === 3) {
      const [was, satz, vorgabe] = zufall.wahl(HALBE);
      return { art: 'haelfte', was, vorgabe, fehlt: gespiegelt(vorgabe), ...grund, ansage: `${satz} ${HAELFTE} ${FERTIG}`, tipp: HAELFTE_TIPP };
    }
    const [was, satz, fuerwort, tipp, vorgabe, fehlt] = zufall.wahl(ERGAENZEN[stufe - 1]);
    return { art: 'ergaenzen', was, vorgabe, fehlt, ...grund, ansage: `${satz} Male ${fuerwort} dazu. ${FERTIG}`, tipp };
  }
  const [was, tipp, farben = [], anzahl = 1] = zufall.wahl(FREI[stufe - 4]);
  return {
    art: 'malen', was, farben, anzahl, mindestens,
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
  let versatz = [0, 0];
  const linie = (punkte, klasse) => svg('polyline', { class: klasse, points: punkte.map(q => q.join(',')).join(' ') });
  // Das Bild zum Ergänzen: was schon da ist, und (nur als Hilfe, gestrichelt) was fehlt.
  const vorgabe = svg('g', { class: 'malvorgabe' }), zeigtFehlendes = svg('g', { class: 'malfehlt' });
  for (const l of aufgabe.vorgabe ?? []) vorgabe.append(linie(l, 'malstrich'));
  for (const l of aufgabe.fehlt ?? []) zeigtFehlendes.append(linie(l, 'malstrich'));
  if (aufgabe.art === 'haelfte') vorgabe.append(linie([[BILD[0] / 2, 20], [BILD[0] / 2, BILD[1] - 20]], 'malmitte'));
  blatt.append(vorgabe, zeigtFehlendes);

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
    const grund = pruefe(aufgabe, striche, versatz);
    if (grund === null) { fertig = true; blatt.classList.add('fertig'); runde.richtig(); return; }
    if (grund === 'wenig') { ton('tipp'); wackle(haken); sprich(ZU_WENIG); return; }
    if (grund === 'anzahl') { runde.fehler(haken, ZU_WENIGE); return; }
    if (grund === 'fehlt') { runde.fehler(haken, FEHLT_NOCH); return; }
    const s = STIFTE.find(st => st.id === grund.farbe);
    runde.fehler(farbknoepfe[STIFTE.indexOf(s)], s.nimm);
  });
  const zeigeHaken = () => haken.classList.toggle('bereit', pruefe(aufgabe, striche, versatz) === null);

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
  versatz = [Math.round((breite - BILD[0]) / 2), Math.round((hoehe - BILD[1]) / 2)];
  for (const g of [vorgabe, zeigtFehlendes]) g.setAttribute('transform', `translate(${versatz[0]} ${versatz[1]})`);

  return {
    // Der Tipp sagt, woraus das Bild besteht. Beim Ergänzen blitzt das Fehlende kurz gestrichelt auf;
    // beim freien Malen wird nichts gezeigt: Paul malt selbst.
    hilfe: () => {
      sprich(aufgabe.tipp);
      if (!aufgabe.fehlt) return;
      zeigtFehlendes.classList.add('zeigen');
      setTimeout(() => zeigtFehlendes.classList.remove('zeigen'), 3000);
    },
    versatz: () => versatz,
    // Für Prüfungen von außen: die bisher gemalten Striche.
    striche: () => striche.map(({ farbe, punkte }) => ({ farbe, punkte })),
  };
}

export default {
  id: 'malen', symbol: '🖌️', farbe: '#ffb86b', neueAufgabe, zeige,
  nachRunde: 'Male jetzt eines davon mit Stiften auf Papier.',
  // Ein freies Bild kann nicht falsch sein: Ohne diese Bremse ginge es nach jeder Runde eine Stufe höher.
  langsamerAufstieg: true,
};
