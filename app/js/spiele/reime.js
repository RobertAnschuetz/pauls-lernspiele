// Spiel: Reime. Was reimt sich? Was reimt sich nicht?
import { WOERTER, REIMGRUPPEN, reimgruppe, fastReime } from '../kern/woerter.js';
import { el, bild } from '../kern/dom.js';
import { wortkarte, eineRichtige, alleRichtigen, aufzaehlung, nur } from '../kern/auswahl.js';

const ANZAHL = [2, 3, 3, 4, 0, 5, 6, 5]; // Karten bei „Was reimt sich auf …?" (Stufe 5 ist „Was passt nicht?")
const GROSSE_GRUPPEN = REIMGRUPPEN.filter(g => reimgruppe(g).length >= 3);

function reim(stufe, zufall) {
  const [ziel, partner] = zufall.stichprobe(reimgruppe(zufall.wahl(REIMGRUPPEN)), 2);
  const andere = WOERTER.filter(w => w.reim !== ziel.reim && !fastReime(ziel.reim).includes(w.wort));
  const n = ANZAHL[stufe - 1] - 1;
  let falsche = zufall.stichprobe(andere, n);
  if (stufe >= 6) {
    // Zwei falsche Bilder fangen genauso an wie das Zielwort. Ab Stufe 8 reimen sich dazu zwei falsche
    // Bilder aufeinander (aber nicht auf das Zielwort): Das verführt zum falschen Paar.
    const fallen = zufall.stichprobe(andere.filter(w => w.anlaut === ziel.anlaut), 2);
    const gruppen = REIMGRUPPEN.filter(g => g !== ziel.reim && reimgruppe(g).filter(w => andere.includes(w) && !fallen.includes(w)).length >= 2);
    const paar = stufe >= 8 && gruppen.length ? zufall.stichprobe(reimgruppe(zufall.wahl(gruppen)).filter(w => andere.includes(w) && !fallen.includes(w)), 2) : [];
    const fest = [...fallen, ...paar];
    falsche = [...fest, ...zufall.stichprobe(andere.filter(w => !fest.includes(w)), n - fest.length)];
  } else if (stufe >= 3) {
    // Schwerer: ein falsches Bild fängt genauso an wie das Zielwort.
    const gleicherAnfang = andere.filter(w => w.anlaut === ziel.anlaut);
    if (gleicherAnfang.length) {
      const falle = zufall.wahl(gleicherAnfang);
      falsche = [falle, ...zufall.stichprobe(andere.filter(w => w !== falle), n - 1)];
    }
  }
  const richtig = zufall.ganz(0, n);
  const auswahl = zufall.mische(falsche);
  auswahl.splice(richtig, 0, partner);
  return {
    art: 'reim', ziel: nur(ziel), auswahl: auswahl.map(nur), richtig,
    ansage: `${ziel.wort}. Was reimt sich auf ${ziel.wort}? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: `${ziel.wort}, |${partner.wort}. Das reimt sich.`,
    warum: auswahl.map(w => `${w.wort}, |${ziel.wort}. Das reimt sich nicht.`),
  };
}

function fremd(zufall) {
  const gruppe = zufall.wahl(GROSSE_GRUPPEN);
  const reimer = zufall.stichprobe(reimgruppe(gruppe), 3);
  const anders = zufall.wahl(WOERTER.filter(w => w.reim !== gruppe && !fastReime(gruppe).includes(w.wort)));
  const richtig = zufall.ganz(0, 3);
  const auswahl = [...reimer];
  auswahl.splice(richtig, 0, anders);
  return {
    art: 'fremd', ziel: null, auswahl: auswahl.map(nur), richtig,
    ansage: `Drei Wörter reimen sich. Welches passt nicht dazu? ${aufzaehlung(auswahl.map(w => w.wort))}?`,
    erklaerung: `${aufzaehlung(reimer.map(w => w.wort), 'und')}. Die reimen sich. ${anders.wort} passt nicht dazu.`,
    warum: auswahl.map(w => `${w.wort} reimt sich mit den anderen.`),
  };
}

// Beide Bilder finden, die sich auf das Zielwort reimen (aus sechs). Unter den falschen reimen sich
// zwei aufeinander.
function beide(zufall) {
  const gruppe = zufall.wahl(GROSSE_GRUPPEN);
  const [ziel, ...partner] = zufall.stichprobe(reimgruppe(gruppe), 3);
  const andere = WOERTER.filter(w => w.reim !== gruppe && !fastReime(gruppe).includes(w.wort));
  const gruppen = REIMGRUPPEN.filter(g => g !== gruppe && reimgruppe(g).filter(w => andere.includes(w)).length >= 2);
  // Gibt es keine zweite Reimgruppe, bleibt das falsche Paar weg; dafür kommen zwei fremde Wörter mehr.
  const paar = gruppen.length ? zufall.stichprobe(reimgruppe(zufall.wahl(gruppen)).filter(w => andere.includes(w)), 2) : [];
  const rest = zufall.stichprobe(andere.filter(w => !paar.includes(w) && w.reim !== paar[0]?.reim), 4 - paar.length);
  const auswahl = zufall.mische([...partner, ...paar, ...rest]);
  return {
    art: 'beide', ziel: nur(ziel), auswahl: auswahl.map(nur), treffer: partner.map(p => auswahl.indexOf(p)).sort((a, b) => a - b),
    ansage: `${ziel.wort}. Zwei Bilder reimen sich auf ${ziel.wort}. Finde beide: ${aufzaehlung(auswahl.map(w => w.wort), 'und')}.`,
    erklaerung: `${ziel.wort}, |${partner[0].wort} |und ${partner[1].wort}. Das reimt sich.`,
    warum: auswahl.map(w => `${w.wort}, |${ziel.wort}. Das reimt sich nicht.`),
  };
}

function neueAufgabe(stufe, zufall) {
  if (stufe === 5) return fremd(zufall);
  if (stufe <= 8) return reim(stufe, zufall);
  if (stufe === 9) return beide(zufall);
  return zufall.zahl() < 0.4 ? fremd(zufall) : beide(zufall);
}

function zeige(aufgabe, flaeche, runde) {
  const knoepfe = aufgabe.auswahl.map(w => wortkarte(w));
  const zeile = el('div', `kartenzeile n${knoepfe.length}`, knoepfe);
  flaeche.append(el('div', 'spalte', aufgabe.ziel ? [el('div', 'vorbild', bild(aufgabe.ziel.emoji)), zeile] : [zeile]));
  if (aufgabe.art === 'beide') return { hilfe: alleRichtigen(knoepfe, aufgabe.treffer, runde, aufgabe.warum) };
  return { hilfe: eineRichtige(knoepfe, aufgabe.richtig, runde, null, aufgabe.warum) };
}

export default { id: 'reime', symbol: '🎵', farbe: '#b6e36b', neueAufgabe, zeige };
