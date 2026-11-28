// Kleine Helfer zum Bauen der Oberfläche.

export function el(tag, klasse, inhalt) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (typeof inhalt === 'string') e.textContent = inhalt;
  else if (Array.isArray(inhalt)) e.append(...inhalt);
  else if (inhalt) e.append(inhalt);
  return e;
}

// Ein Emoji als Bild. Merkmale: gespiegelt, gedreht (Grad), klein, schatten.
export function bild(emoji, merkmale = {}) {
  const e = el('span', 'emoji', emoji);
  const teile = [];
  if (merkmale.gespiegelt) teile.push('scaleX(-1)');
  if (merkmale.gedreht) teile.push(`rotate(${merkmale.gedreht}deg)`);
  if (merkmale.klein) teile.push('scale(0.55)');
  if (teile.length) e.style.transform = teile.join(' ');
  if (merkmale.schatten) e.classList.add('schatten');
  return e;
}

// Ein großer runder Knopf, der sofort auf den Finger reagiert.
export function knopf(klasse, inhalt, beiTipp) {
  const k = el('button', `knopf ${klasse}`, inhalt);
  k.type = 'button';
  k.addEventListener('click', beiTipp);
  return k;
}
