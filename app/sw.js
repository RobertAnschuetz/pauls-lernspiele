// Hält alle Dateien vor, damit die App ohne Internet läuft.
// Mit Internet kommt jede Datei frisch aus dem Netz, damit eine neue Fassung sofort da ist –
// niemand muss die App dafür löschen und neu einrichten (dabei ginge Pauls Spielstand verloren).
// Ohne Internet oder bei lahmem Netz antwortet der Zwischenspeicher.
// Wer Dateien hinzufügt oder entfernt, zählt VERSION hoch und pflegt DATEIEN.
const VERSION = 'lernspiele-14';
const NETZ_WARTEN = 2500; // Millisekunden, dann antwortet der Zwischenspeicher
const DATEIEN = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-512.png',
  'js/main.js',
  'js/ansicht/album.js',
  'js/ansicht/eltern.js',
  'js/ansicht/start.js',
  'js/kern/auswahl.js',
  'js/kern/bereiche.js',
  'js/kern/daten.js',
  'js/kern/dom.js',
  'js/kern/formen.js',
  'js/kern/fortschritt.js',
  'js/kern/glyphen.js',
  'js/kern/lernstand.js',
  'js/kern/reise.js',
  'js/kern/aufnahmen.js',
  'js/kern/rueckmeldung.js',
  'js/kern/runde.js',
  'js/kern/rundenlogik.js',
  'js/kern/saetze.js',
  'js/kern/speicher.js',
  'js/kern/sprache.js',
  'js/kern/sprechen.js',
  'js/kern/stimme.js',
  'js/kern/woerter.js',
  'js/kern/ziehen.js',
  'js/kern/zufall.js',
  'js/spiele/index.js',
  'js/spiele/anlaut.js',
  'js/spiele/buchstaben.js',
  'js/spiele/farben.js',
  'js/spiele/formpuzzle.js',
  'js/spiele/labyrinth.js',
  'js/spiele/malen.js',
  'js/spiele/memory.js',
  'js/spiele/messen.js',
  'js/spiele/nachfahren.js',
  'js/spiele/nachtippen.js',
  'js/spiele/paare.js',
  'js/spiele/passtnicht.js',
  'js/spiele/reihe.js',
  'js/spiele/reihenfolge.js',
  'js/spiele/reime.js',
  'js/spiele/schatten.js',
  'js/spiele/silben.js',
  'js/spiele/sortieren.js',
  'js/spiele/sudoku.js',
  'js/spiele/wege.js',
  'js/spiele/wuerfel.js',
  'js/spiele/zaehlen.js',
  'js/spiele/zahlenreihe.js',
  'js/spiele/zahlsymbole.js'
];

self.addEventListener('install', (ereignis) => {
  ereignis.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ereignis) => {
  ereignis.waitUntil(
    caches.keys()
      .then(namen => Promise.all(namen.filter(n => n !== VERSION && n !== 'lernspiele-ton').map(n => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (ereignis) => {
  const anfrage = ereignis.request;
  const adresse = new URL(anfrage.url);
  if (anfrage.method !== 'GET' || adresse.origin !== self.location.origin) return;
  if (adresse.pathname.includes('/audio/')) { ereignis.respondWith(ton(anfrage, adresse)); return; }
  ereignis.respondWith(
    caches.open(VERSION).then(async (speicher) => {
      const vorhanden = await speicher.match(anfrage, { ignoreSearch: true });
      const frisch = fetch(anfrage)
        .then((antwort) => { if (antwort.ok) speicher.put(anfrage, antwort.clone()); return antwort; })
        .catch(() => vorhanden);
      if (!vorhanden) return frisch;
      // Das Auffrischen darf zu Ende laufen, auch wenn die Antwort schon raus ist.
      ereignis.waitUntil(frisch);
      const zuLangsam = new Promise(gut => setTimeout(() => gut(vorhanden), NETZ_WARTEN));
      return Promise.race([frisch.then(a => (a && a.ok ? a : vorhanden)), zuLangsam]);
    }),
  );
});

// Die aufgenommene Stimme ist groß und ändert sich selten: Sie liegt in einem eigenen Speicher,
// der einen Versionswechsel der App übersteht. Pakete tragen ihren Inhalt im Namen und werden
// deshalb nie aufgefrischt; das Verzeichnis kommt frisch aus dem Netz, wenn es eins gibt.
async function ton(anfrage, adresse) {
  const speicher = await caches.open('lernspiele-ton');
  if (adresse.pathname.endsWith('.bin')) {
    const vorhanden = await speicher.match(anfrage);
    if (vorhanden) return vorhanden;
  }
  try {
    const antwort = await fetch(anfrage);
    if (antwort.ok) speicher.put(anfrage, antwort.clone());
    return antwort;
  } catch (fehler) {
    const vorhanden = await speicher.match(anfrage);
    if (vorhanden) return vorhanden;
    throw fehler;
  }
}
