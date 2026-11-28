// Ziehen mit einem Finger. Die Regeln (wer zieht gerade?) sind reine Funktionen.

export const ziehZustand = () => ({ aktiv: null });
export const start = (z, zeiger) => (z.aktiv === null ? { aktiv: zeiger } : z);
export const bewege = (z, zeiger) => ({ z, folgen: z.aktiv !== null && z.aktiv === zeiger });
export const ende = (z, zeiger) =>
  (z.aktiv !== null && z.aktiv === zeiger ? { z: { aktiv: null }, ablegen: true } : { z, ablegen: false });
export const abbruch = () => ({ aktiv: null });

const trifft = (ziel, x, y, rand = 12) => {
  const r = ziel.getBoundingClientRect();
  return x >= r.left - rand && x <= r.right + rand && y >= r.top - rand && y <= r.bottom + rand;
};

// Macht element ziehbar. ziele() liefert die möglichen Ablageflächen (frisch gemessen
// beim Loslassen, damit Drehen des Geräts nichts kaputt macht).
// beiAblage(ziel | null) gibt true zurück, wenn das Element dort bleiben darf.
export function macheZiehbar(element, { ziele, beiAblage }) {
  let z = ziehZustand();
  let x0 = 0, y0 = 0;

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
    x0 = e.clientX; y0 = e.clientY;
    try { element.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    element.classList.remove('gleitet');
    element.classList.add('gezogen');
    e.preventDefault();
  };
  const weiter = (e) => {
    if (!bewege(z, e.pointerId).folgen) return;
    element.style.translate = `${e.clientX - x0}px ${e.clientY - y0}px`;
    markiere(unterFinger(e));
  };
  const hoch = (e) => {
    const ergebnis = ende(z, e.pointerId);
    z = ergebnis.z;
    if (!ergebnis.ablegen) return;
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

  return () => {
    element.removeEventListener('pointerdown', runter);
    element.removeEventListener('pointermove', weiter);
    element.removeEventListener('pointerup', hoch);
    element.removeEventListener('pointercancel', weg);
  };
}
