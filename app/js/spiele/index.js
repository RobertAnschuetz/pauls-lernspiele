// Alle Spiele. Erst die Kernspiele (Buchstaben, Laute, Zahlen, Schreiben), dann die Knobelspiele.
// Welche Spiele Kern sind, steht in kern/bereiche.js.
import buchstaben from './buchstaben.js';
import anlaut from './anlaut.js';
import reime from './reime.js';
import silben from './silben.js';
import zahlsymbole from './zahlsymbole.js';
import zaehlen from './zaehlen.js';
import wuerfel from './wuerfel.js';
import zahlenreihe from './zahlenreihe.js';
import messen from './messen.js';
import nachfahren from './nachfahren.js';
import malen from './malen.js';
import passtnicht from './passtnicht.js';
import schatten from './schatten.js';
import reihe from './reihe.js';
import sudoku from './sudoku.js';
import labyrinth from './labyrinth.js';
import wege from './wege.js';
import sortieren from './sortieren.js';
import paare from './paare.js';
import reihenfolge from './reihenfolge.js';
import formpuzzle from './formpuzzle.js';
import farben from './farben.js';
import memory from './memory.js';
import nachtippen from './nachtippen.js';

export const SPIELE = [
  buchstaben, anlaut, reime, silben, zahlsymbole, zaehlen, wuerfel, zahlenreihe, messen, nachfahren, malen,
  passtnicht, schatten, reihe, sudoku, labyrinth, wege, sortieren, paare, reihenfolge, formpuzzle, farben, memory, nachtippen,
];
