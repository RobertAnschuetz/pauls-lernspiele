// Sterne, Stufen und Sticker. Alle Funktionen geben einen neuen Stand zurück.
import { ALLE_SPIEL_IDS } from './bereiche.js';

export const STICKER_JE_SEITE = 60;
export const HOECHSTE_STUFE = 10;
const RUNDEN_BIS_AUFSTIEG = 3;
const SCHWACHE_BIS_ABSTIEG = 2;

export function leererStand() {
  return {
    version: 1,
    sterne: 0,
    album: { seiten: [[]] },
    spiele: {},
    einstellungen: { ton: true, vorlesen: true, punkte: true },
    statistik: {}, // je Spiel: { runden, ohneHilfe, zuletzt }
    reise: null, // Tagesreise: { tag, spiele: [id, id, id], erledigt }
    lernstand: { buchstaben: {}, zahlen: {} }, // je Buchstabe/Zahl: { kasten, r, f }
    gesehen: {}, // 'spiel:art' → true, sobald die Aufgabenart einmal vorgemacht wurde
    sprache: { stimme: '', tempo: 0.85 }, // gewünschte Vorlesestimme ('' = beste verfügbare) und Tempo
  };
}

const begrenze = (n) => Math.min(HOECHSTE_STUFE, Math.max(1, Math.round(Number(n)) || 1));
const spielStand = (stand, id) => stand.spiele[id] ?? { stufe: 1, aufstieg: 0, schwach: 0 };

export function stufeVon(stand, spielId) {
  return spielStand(stand, spielId).stufe;
}

export function aufgabeGeloest(stand) {
  return { ...stand, sterne: stand.sterne + 1 };
}

export function setzeStufe(stand, spielId, stufe) {
  return { ...stand, spiele: { ...stand.spiele, [spielId]: { stufe: begrenze(stufe), aufstieg: 0, schwach: 0 } } };
}

export function setzeEinstellung(stand, name, wert) {
  return { ...stand, einstellungen: { ...stand.einstellungen, [name]: wert } };
}

// Legt einen neuen Sticker auf die aktuelle Albumseite. Ist sie damit voll, gibt es den Pokal.
export function stickerDazu(stand, zufall) {
  const seiten = stand.album.seiten.map(s => [...s]);
  const letzte = seiten[seiten.length - 1];
  const frei = [];
  for (let i = 0; i < STICKER_JE_SEITE; i++) if (!letzte.includes(i)) frei.push(i);
  const sticker = zufall.wahl(frei);
  letzte.push(sticker);
  const pokal = letzte.length === STICKER_JE_SEITE;
  if (pokal) seiten.push([]);
  return { stand: { ...stand, album: { ...stand.album, seiten } }, sticker, pokal };
}

// tag (JJJJ-MM-TT) ist freiwillig und wird nur für die Statistik gebraucht.
export function rundeBeendet(stand, spielId, ohneHilfe, zufall, tag = null) {
  let { stufe, aufstieg, schwach } = spielStand(stand, spielId);
  let wechsel = 'gleich';

  // Eine Runde ganz ohne Hilfe reicht zum Aufstieg, sonst drei Runden mit mindestens vier.
  if (ohneHilfe >= 5) aufstieg = RUNDEN_BIS_AUFSTIEG;
  else if (ohneHilfe >= 4) aufstieg += 1;
  schwach = ohneHilfe <= 1 ? schwach + 1 : 0;

  if (aufstieg >= RUNDEN_BIS_AUFSTIEG) {
    aufstieg = 0;
    if (stufe < HOECHSTE_STUFE) { stufe += 1; schwach = 0; wechsel = 'hoch'; }
  } else if (schwach >= SCHWACHE_BIS_ABSTIEG) {
    schwach = 0;
    if (stufe > 1) { stufe -= 1; aufstieg = 0; wechsel = 'runter'; }
  }

  const bisher = stand.statistik?.[spielId] ?? { runden: 0, ohneHilfe: 0, zuletzt: null };
  const mitSticker = stickerDazu(stand, zufall);

  return {
    stand: {
      ...mitSticker.stand,
      spiele: { ...stand.spiele, [spielId]: { stufe, aufstieg, schwach } },
      statistik: {
        ...stand.statistik,
        [spielId]: { runden: bisher.runden + 1, ohneHilfe: bisher.ohneHilfe + ohneHilfe, zuletzt: tag ?? bisher.zuletzt },
      },
    },
    sticker: mitSticker.sticker,
    stufe: wechsel,
    pokal: mitSticker.pokal,
  };
}

// Macht aus beliebigen gespeicherten Daten einen gültigen Stand.
export function ergaenzeStand(roh) {
  const leer = leererStand();
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return leer;

  const sterne = Number.isInteger(roh.sterne) && roh.sterne >= 0 ? roh.sterne : 0;

  let seiten = Array.isArray(roh.album?.seiten)
    ? roh.album.seiten.filter(Array.isArray).map(s =>
        [...new Set(s.filter(i => Number.isInteger(i) && i >= 0 && i < STICKER_JE_SEITE))])
    : [];
  if (seiten.length === 0) seiten = [[]];
  if (seiten[seiten.length - 1].length >= STICKER_JE_SEITE) seiten.push([]);

  const spiele = {};
  if (roh.spiele && typeof roh.spiele === 'object' && !Array.isArray(roh.spiele)) {
    for (const [id, s] of Object.entries(roh.spiele)) {
      if (!s || typeof s !== 'object') continue;
      spiele[id] = {
        stufe: begrenze(s.stufe),
        aufstieg: Number.isInteger(s.aufstieg) ? Math.min(2, Math.max(0, s.aufstieg)) : 0,
        schwach: Number.isInteger(s.schwach) ? Math.min(1, Math.max(0, s.schwach)) : 0,
      };
    }
  }

  const einstellungen = { ...leer.einstellungen };
  if (roh.einstellungen && typeof roh.einstellungen === 'object') {
    for (const name of Object.keys(einstellungen)) {
      if (typeof roh.einstellungen[name] === 'boolean') einstellungen[name] = roh.einstellungen[name];
    }
  }

  const istTag = (t) => typeof t === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(t);
  const ganz = (n) => Number.isInteger(n) && n >= 0;

  const statistik = {};
  if (roh.statistik && typeof roh.statistik === 'object' && !Array.isArray(roh.statistik)) {
    for (const [id, s] of Object.entries(roh.statistik)) {
      if (!s || typeof s !== 'object' || !ganz(s.runden) || !ganz(s.ohneHilfe) || s.ohneHilfe > s.runden * 5) continue;
      statistik[id] = { runden: s.runden, ohneHilfe: s.ohneHilfe, zuletzt: istTag(s.zuletzt) ? s.zuletzt : null };
    }
  }

  const r = roh.reise;
  const reise = r && typeof r === 'object' && istTag(r.tag) && Array.isArray(r.spiele) && r.spiele.length === 3
    && r.spiele.every(id => ALLE_SPIEL_IDS.includes(id)) && ganz(r.erledigt) && r.erledigt <= 3
    ? { tag: r.tag, spiele: [...r.spiele], erledigt: r.erledigt,
      // Auftrag für die echte Welt vom Ende der Reise: bleibt abrufbar, bis die nächste Reise beginnt.
      ...(typeof r.auftrag === 'string' && r.auftrag.length > 0 && r.auftrag.length <= 200 ? { auftrag: r.auftrag } : {}) }
    : null;

  const lernstand = { buchstaben: {}, zahlen: {} };
  for (const art of Object.keys(lernstand)) {
    const quelle = roh.lernstand?.[art];
    if (!quelle || typeof quelle !== 'object' || Array.isArray(quelle)) continue;
    for (const [ding, e] of Object.entries(quelle)) {
      if (!e || typeof e !== 'object' || !ganz(e.kasten) || e.kasten > 3 || !ganz(e.r) || !ganz(e.f)) continue;
      lernstand[art][ding] = { kasten: e.kasten, r: e.r, f: e.f };
    }
  }

  const sprache = {
    stimme: typeof roh.sprache?.stimme === 'string' && roh.sprache.stimme.length <= 120 ? roh.sprache.stimme : '',
    tempo: typeof roh.sprache?.tempo === 'number' && roh.sprache.tempo >= 0.5 && roh.sprache.tempo <= 1.2 ? roh.sprache.tempo : 0.85,
  };
  if (typeof roh.sprache?.stimme === 'string' && roh.sprache.stimme.length > 120) sprache.tempo = 0.85;

  const gesehen = {};
  if (roh.gesehen && typeof roh.gesehen === 'object' && !Array.isArray(roh.gesehen)) {
    for (const [schluessel, wert] of Object.entries(roh.gesehen)) if (wert === true) gesehen[schluessel] = true;
  }

  return { version: 1, sterne, album: { seiten }, spiele, einstellungen, statistik, reise, lernstand, gesehen, sprache };
}
