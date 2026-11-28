// Zufall mit Startwert (mulberry32): gleicher Startwert ergibt dieselbe Folge.
export function erzeugeZufall(startwert) {
  let a = (startwert >>> 0) || 1;
  const zahl = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const ganz = (min, max) => min + Math.floor(zahl() * (max - min + 1));
  const wahl = (liste) => liste[ganz(0, liste.length - 1)];
  const mische = (liste) => {
    const m = [...liste];
    for (let i = m.length - 1; i > 0; i--) {
      const j = ganz(0, i);
      [m[i], m[j]] = [m[j], m[i]];
    }
    return m;
  };
  const stichprobe = (liste, n) => mische(liste).slice(0, n);
  return { zahl, ganz, wahl, mische, stichprobe };
}
