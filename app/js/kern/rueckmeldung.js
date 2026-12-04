// Töne und kleine Bewegungen als Rückmeldung. Beim Import wird nichts angefasst.

let tonAn = true;
let ac = null;

export function setzeTon(an) {
  tonAn = Boolean(an);
}

// Muss einmal aus einer Berührung heraus aufgerufen werden, sonst bleibt das iPad stumm.
export function weckeTon() {
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    if (!ac) ac = new AC();
    if (ac.state !== 'running') ac.resume(); // iOS: auch 'interrupted' nach App-Wechsel
  } catch { /* kein Ton möglich */ }
}

// Für die aufgenommene Stimme: derselbe, schon geweckte Tonausgang.
export const tonAusgang = () => ac;

const TOENE = {
  richtig: { noten: [[660, 0, 0.12], [880, 0.11, 0.22]], art: 'triangle', laut: 0.22 },
  teil: { noten: [[740, 0, 0.1]], art: 'triangle', laut: 0.16 },
  daneben: { noten: [[250, 0, 0.16], [210, 0.1, 0.2]], art: 'sine', laut: 0.14 },
  tipp: { noten: [[520, 0, 0.1], [620, 0.09, 0.14]], art: 'sine', laut: 0.14 },
  runde: { noten: [[523, 0, 0.14], [659, 0.13, 0.14], [784, 0.26, 0.14], [1047, 0.39, 0.4]], art: 'triangle', laut: 0.22 },
};

export function ton(name) {
  const t = TOENE[name];
  if (!tonAn || !ac || !t) return;
  try {
    const jetzt = ac.currentTime;
    for (const [frequenz, start, dauer] of t.noten) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = t.art;
      o.frequency.value = frequenz;
      g.gain.setValueAtTime(0.0001, jetzt + start);
      g.gain.exponentialRampToValueAtTime(t.laut, jetzt + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, jetzt + start + dauer);
      o.connect(g).connect(ac.destination);
      o.start(jetzt + start);
      o.stop(jetzt + start + dauer + 0.05);
    }
  } catch { /* kein Ton möglich */ }
}

// Ein einzelner Ton in beliebiger Höhe (für das Nachtippen: jedes Tier hat seinen Ton).
export function klang(frequenz, dauer = 0.3) {
  if (!tonAn || !ac) return;
  try {
    const jetzt = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle';
    o.frequency.value = frequenz;
    g.gain.setValueAtTime(0.0001, jetzt);
    g.gain.exponentialRampToValueAtTime(0.22, jetzt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, jetzt + dauer);
    o.connect(g).connect(ac.destination);
    o.start(jetzt);
    o.stop(jetzt + dauer + 0.05);
  } catch { /* kein Ton möglich */ }
}

function einmal(element, klasse, dauer) {
  if (!element) return;
  element.classList.remove(klasse);
  void element.offsetWidth; // Animation neu starten
  element.classList.add(klasse);
  setTimeout(() => element.classList.remove(klasse), dauer);
}

export const wackle = (element) => einmal(element, 'wackelt', 500);
export const blinke = (element) => einmal(element, 'blinkt', 2400);
export const huepfe = (element) => einmal(element, 'huepft', 600);

const KONFETTI_FARBEN = ['#ff7a59', '#ffd45c', '#57c785', '#4aa8ff', '#b07cf7', '#ff8fc7'];

export function konfetti(buehne) {
  const schicht = document.createElement('div');
  schicht.className = 'konfetti';
  for (let i = 0; i < 70; i++) {
    const s = document.createElement('i');
    s.style.left = `${Math.random() * 100}%`;
    s.style.background = KONFETTI_FARBEN[i % KONFETTI_FARBEN.length];
    s.style.animationDelay = `${Math.random() * 0.6}s`;
    s.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    s.style.setProperty('--dreh', `${Math.random() * 720 - 360}deg`);
    s.style.setProperty('--drift', `${Math.random() * 30 - 15}vw`);
    schicht.append(s);
  }
  buehne.append(schicht);
  setTimeout(() => schicht.remove(), 3600);
}

// Eine Hand zeigt, was zu tun ist. Verschwindet bei der ersten Berührung.
export function zeigeHand(element, geste = 'tippen', zielElement = null) {
  if (!element?.isConnected) return () => {};
  const hand = document.createElement('div');
  hand.className = `zeigehand ${geste}`;
  hand.textContent = '👆';
  document.body.append(hand);
  const mitte = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const [x, y] = mitte(element);
  hand.style.left = `${x}px`;
  hand.style.top = `${y}px`;
  if (geste === 'ziehen' && zielElement) {
    const [zx, zy] = mitte(zielElement);
    hand.style.setProperty('--dx', `${zx - x}px`);
    hand.style.setProperty('--dy', `${zy - y}px`);
  }
  const weg = () => { hand.remove(); document.removeEventListener('pointerdown', weg, true); };
  document.addEventListener('pointerdown', weg, true);
  setTimeout(weg, 9000);
  return weg;
}
