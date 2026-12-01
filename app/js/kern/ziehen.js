// Ziehen mit einem Finger – oder antippen: erst die Karte, dann den Platz.
// Antippen ist für Kinder unter sieben leichter als Ziehen. Die Regeln sind reine Funktionen.

export const ziehZustand = () => ({ aktiv: null });
export const start = (z, zeiger) => (z.aktiv === null ? { aktiv: zeiger } : z);
export const bewege = (z, zeiger) => ({ z, folgen: z.aktiv !== null && z.aktiv === zeiger });
export const ende = (z, zeiger) =>
  (z.aktiv !== null && z.aktiv === zeiger ? { z: { aktiv: null }, ablegen: true } : { z, ablegen: false });
export const abbruch = () => ({ aktiv: null });

const TIPP_WEG = 12; // weniger Bewegung als das gilt als Antippen
export const istTipp = (dx, dy) => Math.hypot(dx, dy) < TIPP_WEG;

// Welche Karte ist nach einem Tipp gewählt? Dieselbe noch einmal antippen hebt die Wahl auf.
export const tippWahl = (gewaehlt, karte) => (gewaehlt === karte ? null : karte);

const trifft = (ziel, x, y, rand = 12) => {
  const r = ziel.getBoundingClientRect();
  return x >= r.left - rand && x <= r.right + rand && y >= r.top - rand && y <= r.bottom + rand;
};

function setzeWahl(gruppe, eintrag) {
  gruppe.gewaehlt?.element.classList.remove('gewaehlt');
  gruppe.gewaehlt = eintrag;
  eintrag?.element.classList.add('gewaehlt');
}

// Macht element ziehbar. ziele() liefert die möglichen Ablageflächen (frisch gemessen
// beim Loslassen, damit Drehen des Geräts nichts kaputt macht).
// beiAblage(ziel | null) gibt true zurück, wenn das Element dort bleiben darf.
// gruppe = { gewaehlt: null } teilen sich alle Karten einer Aufgabe (für das Antippen).
export function macheZiehbar(element, { ziele, beiAblage, gruppe = { gewaehlt: null } }) {
  let z = ziehZustand();
  let x0 = 0, y0 = 0, weit = false;
  const eintrag = { element, beiAblage };

  const unterFinger = (e) => ziele().find(ziel => trifft(ziel, e.clientX, e.clientY)) ?? null;
  const markiere = (ziel) => ziele().forEach(k => k.classList.toggle('nah', k === ziel));
  const zurueck = () => {
    element.classList.remove('gezogen');
    element.classList.add('gleitet');
    element.style.translate = '0px 0px';
    markiere(null);
  };

  const runter = (e) => {
    const vorher = z;
    z = start(z, e.pointerId);
    if (z === vorher) return;
    x0 = e.clientX; y0 = e.clientY; weit = false;
    try { element.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    element.classList.remove('gleitet');
    e.preventDefault();
  };
  const weiter = (e) => {
    if (!bewege(z, e.pointerId).folgen) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!weit && istTipp(dx, dy)) return; // noch kein Ziehen
    if (!weit) {
      weit = true;
      setzeWahl(gruppe, null); // wer zieht, hat nichts mehr angetippt
      element.classList.add('gezogen');
    }
    element.style.translate = `${dx}px ${dy}px`;
    markiere(unterFinger(e));
  };
  const hoch = (e) => {
    const ergebnis = ende(z, e.pointerId);
    z = ergebnis.z;
    if (!ergebnis.ablegen) return;
    if (!weit) {
      // Angetippt statt gezogen: Karte wählen, der nächste Tipp auf einen Platz legt sie ab.
      const neu = tippWahl(gruppe.gewaehlt?.element ?? null, element);
      setzeWahl(gruppe, neu ? eintrag : null);
      return;
    }
    const ziel = unterFinger(e);
    markiere(null);
    element.classList.remove('gezogen');
    if (!beiAblage(ziel)) zurueck();
  };
  const weg = (e) => {
    if (!bewege(z, e.pointerId).folgen) return;
    z = abbruch();
    zurueck();
  };

  element.addEventListener('pointerdown', runter);
  element.addEventListener('pointermove', weiter);
  element.addEventListener('pointerup', hoch);
  element.addEventListener('pointercancel', weg);
}

// Ein Tipp auf einen Platz legt die gewählte Karte dort ab.
export function tippZiele(gruppe, ziele) {
  for (const ziel of ziele) {
    ziel.addEventListener('click', () => {
      const gewaehlt = gruppe.gewaehlt;
      if (!gewaehlt) return;
      setzeWahl(gruppe, null);
      gewaehlt.beiAblage(ziel);
    });
  }
}
