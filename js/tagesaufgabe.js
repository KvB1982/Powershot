// Powershot – Herausforderung des Tages: jeden Tag eine kleine Aufgabe, in etwa fünf Minuten zu schaffen.
//   - An einem Tag bekommen alle dieselbe Aufgabe. So könnt ihr euch vergleichen: Wer schafft mehr Sterne?
//   - 1 bis 3 Sterne, so viele Versuche wie du willst. Es zählt der beste.
//   - Serie: Tage hintereinander. Einmal in der Woche darf man fehlen (Joker), dann reißt sie nicht.
//   - Abzeichen: Die bleiben für immer. Verpasste Tage kosten nichts.
// Ohne three.js, läuft auch in node (tools/tagesaufgabe.mjs).
import { PLAYERS, TOURNAMENTS } from './data.js';

// Zahlen zum Einstellen (alle geschätzt)
export const JOKER_ALLE = 7;          // nach einem verpassten Tag muss man so viele Tage spielen, bis wieder ein Joker da ist
export const XP_JE_STERN = 15;        // Erfahrung für die Karriere-Figur, für jeden neuen Stern
const STARS = 12, GEGNER = 30;        // du spielst einen der besten 12, dein Gegner kommt aus den besten 30

// ---------------------------------------------------------------
// Alle Aufgaben. Eine neue Aufgabe ist einfach ein neuer Eintrag.
//   gruppe = damit nie zwei ähnliche Aufgaben hintereinander kommen
//   art = 'training' (modus, baelle) · 'match' (start = Spielstand am Anfang, aufgabe = Match-Aufgabe aus spannung.js) · 'mini' (spiel = Mini-Spiel aus aufgaben.js)
//   sterne = was du für 1, 2 und 3 Sterne schaffen musst (Texte), stand(r) = wie viele Sterne sind es geworden?
//   r beim Training: { drin, treffer } · beim Match: { won, spiele: [du, Gegner], z: Zähler aus spannung.js, geschafft } · beim Mini-Spiel: { note } von 0 bis 1
// ---------------------------------------------------------------
const stufen = (wert, a, b, c) => (wert >= c ? 3 : wert >= b ? 2 : wert >= a ? 1 : 0);
const note = (r) => stufen(r.note + 0.001, 0, 0.4, 0.75);          // dieselben Grenzen wie bei den Sternen im Mini-Spiel
const NOTEN = ['bis zum Ende mitmachen', '40 % schaffen', '75 % schaffen'];
export const LISTE = {
  ziele: { name: 'Scharfschütze', bild: '🎯', gruppe: 'training', art: 'training', modus: 'ballmaschine', baelle: 10,
    text: 'Die Ballmaschine spielt dir 10 Bälle zu. Triff die bunten Zielfelder!',
    sterne: ['2 Zielfelder treffen', '4 Zielfelder treffen', '6 Zielfelder treffen'], stand: (r) => stufen(r.treffer, 2, 4, 6) },
  sicher: { name: 'Die Mauer', bild: '🧱', gruppe: 'training', art: 'training', modus: 'ballmaschine', baelle: 12,
    text: '12 Bälle, und heute zählt nur eins: Der Ball muss ins Feld. Egal wohin.',
    sterne: ['7 Bälle im Feld', '9 Bälle im Feld', '11 Bälle im Feld'], stand: (r) => stufen(r.drin, 7, 9, 11) },
  aufschlag: { name: 'Aufschlag-König', bild: '🚀', gruppe: 'training', art: 'training', modus: 'aufschlag', baelle: 10,
    text: '10 Aufschläge. Die Zielfelder liegen ganz außen und ganz innen im Aufschlagfeld.',
    sterne: ['1 Zielfeld treffen', '3 Zielfelder treffen', '5 Zielfelder treffen'], stand: (r) => stufen(r.treffer, 1, 3, 5) },
  aufholjagd: { name: 'Die Aufholjagd', bild: '💪', gruppe: 'krimi', art: 'match', start: { games: [0, 2], server: 0 },
    text: 'Es steht 0:2 gegen dich, noch ein Spiel und alles ist vorbei. Dreh das Match! Gespielt wird bis 3 (mit zwei Spielen Abstand).',
    sterne: ['ein Spiel gewinnen', 'zum 2:2 ausgleichen', 'das Match gewinnen'], stand: (r) => (r.won ? 3 : Math.min(2, r.spiele[0])) },
  matchball: { name: 'Matchball abwehren', bild: '🛡️', gruppe: 'krimi', art: 'match', start: { games: [1, 2], points: [1, 3], server: 1 },
    text: 'Es steht 1:2 und 15:40. Dein Gegner schlägt auf und hat zwei Matchbälle. Rette dich!',
    sterne: ['einen Matchball abwehren', 'das Spiel noch gewinnen', 'das Match gewinnen'], stand: (r) => (r.won ? 3 : r.spiele[0] >= 2 ? 2 : r.z.matchball ? 1 : 0) },
  tiebreak: { name: 'Tiebreak-Krimi', bild: '⚡', gruppe: 'krimi', art: 'match', start: { games: [3, 3], tiebreak: true, server: 0 },
    text: 'Es steht 3:3, der Tiebreak entscheidet. Wer zuerst 7 Punkte hat (mit zwei Punkten Abstand), gewinnt alles.',
    sterne: ['3 Punkte machen', '5 Punkte machen', 'den Tiebreak gewinnen'], stand: (r) => (r.won ? 3 : stufen(r.z.punkte, 3, 5, 99)) },
  einstand: { name: 'Nerven aus Stahl', bild: '🧊', gruppe: 'krimi', art: 'match', start: { games: [2, 2], points: [0, 2], server: 0 },
    text: 'Es steht 2:2, du schlägst auf und liegst 0:30 hinten. Jetzt bloß nicht nervös werden!',
    sterne: ['4 Punkte machen', 'dieses Spiel noch gewinnen', 'das Match gewinnen'], stand: (r) => (r.won ? 3 : r.z.erstes ? 2 : r.z.punkte >= 4 ? 1 : 0) },
  dauer: { name: 'Der lange Ballwechsel', bild: '🔁', gruppe: 'match', art: 'match', aufgabe: 'lang2',
    text: 'Ein kurzes Match bis 3. Heute zählt Geduld: Gewinne einen Ballwechsel mit mindestens 8 Schlägen.',
    sterne: ['das Match zu Ende spielen', 'die Aufgabe schaffen oder gewinnen', 'die Aufgabe schaffen und gewinnen'], stand: (r) => 1 + !!r.geschafft + !!r.won },
  breaker: { name: 'Aufschlag geklaut', bild: '🥷', gruppe: 'match', art: 'match', aufgabe: 'break',
    text: 'Ein kurzes Match bis 3. Nimm deinem Gegner einmal den Aufschlag ab, das nennt man Break.',
    sterne: ['das Match zu Ende spielen', 'die Aufgabe schaffen oder gewinnen', 'die Aufgabe schaffen und gewinnen'], stand: (r) => 1 + !!r.geschafft + !!r.won },
  angriff: { name: 'Voller Angriff', bild: '🔥', gruppe: 'match', art: 'match', aufgabe: 'winner2',
    text: 'Ein kurzes Match bis 3. Heute wird angegriffen: Schlag 5 Gewinnschläge oder Asse.',
    sterne: ['das Match zu Ende spielen', 'die Aufgabe schaffen oder gewinnen', 'die Aufgabe schaffen und gewinnen'], stand: (r) => 1 + !!r.geschafft + !!r.won },
  hoch: { name: 'Ballgefühl', bild: '🎾', gruppe: 'mini', art: 'mini', spiel: 'hochhalten',
    text: 'Halte den Ball mit dem Schläger in der Luft, so lange du kannst.', sterne: NOTEN, stand: note },
  besaiter: { name: 'In der Werkstatt', bild: '🪡', gruppe: 'mini', art: 'mini', spiel: 'saiten',
    text: 'Bespann einen Schläger: erst flechten, dann genau auf das richtige Gewicht ziehen.', sterne: NOTEN, stand: note },
  kraft: { name: 'Im Kraftraum', bild: '🏋️', gruppe: 'mini', art: 'mini', spiel: 'kraft',
    text: 'Drei Übungen, je vier saubere Wiederholungen.', sterne: NOTEN, stand: note },
  quiz: { name: 'Schlaukopf', bild: '❓', gruppe: 'mini', art: 'mini', spiel: 'quiz', anzahl: 5,
    text: 'Fünf Fragen rund ums Tennis.', sterne: ['bis zum Ende mitmachen', '2 Fragen richtig', '4 Fragen richtig'], stand: note },
};
export const IDS = Object.keys(LISTE);

// ---------------------------------------------------------------
// Tage. Ein Tag ist ein Text wie „2026-12-29“ (nach der Uhr des Geräts), zum Rechnen eine Nummer.
// ---------------------------------------------------------------
const zwei = (n) => String(n).padStart(2, '0');
export const tagVon = (d = new Date()) => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
export const nummer = (tag) => { const [j, m, t] = tag.split('-').map(Number); return Math.round(Date.UTC(j, m - 1, t) / 86400000); };
export const tagAus = (nr) => new Date(nr * 86400000).toISOString().slice(0, 10);
export const wochentag = (nr) => (((nr + 3) % 7) + 7) % 7;            // 0 = Montag

// Zufall mit fester Startzahl: gleiche Startzahl → immer dieselben Zahlen
function wuerfel(saat) {
  let a = (saat * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Die Reihenfolge: Alle Aufgaben kommen einmal dran, dann wird neu gemischt. Nie zweimal dieselbe Gruppe hintereinander.
// Jede Runde fängt mit einer Aufgabe aus 'training' an und hört nie damit auf – so passt es auch von Runde zu Runde.
function runde(nr) {
  const z = wuerfel(nr + 101);
  for (let versuch = 0; versuch < 5000; versuch++) {
    const l = IDS.slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    const g = l.map((id) => LISTE[id].gruppe);
    if (g[0] === 'training' && g[l.length - 1] !== 'training' && g.every((x, i) => !i || x !== g[i - 1])) return l;
  }
  return IDS;
}

// Die Herausforderung eines Tages: { id, tag, …Eintrag, ich, gegner, ort } – ich und gegner sind Kennungen aus data.js
export function aufgabeVon(tag) {
  const nr = nummer(tag), N = IDS.length, block = Math.floor(nr / N), id = runde(block)[nr - block * N];
  const z = wuerfel(nr + 7), a = Math.floor(z() * STARS);
  let b = Math.floor(z() * (GEGNER - 1));
  if (b >= a) b++;                    // nicht gegen sich selbst
  return { id, tag, ...LISTE[id], ich: PLAYERS[a].id, gegner: PLAYERS[b].id, ort: TOURNAMENTS[Math.floor(z() * TOURNAMENTS.length)].id };
}

// ---------------------------------------------------------------
// Spielstand: { tage: { '2026-12-29': 0…3 }, arten: { ziele: 2 }, beste: 5 }
//   tage = an welchem Tag wie viele Sterne · arten = beste Sterne je Aufgabe · beste = längste Serie
// ---------------------------------------------------------------
export function pruefeStand(s) {
  const o = s && typeof s === 'object' ? s : {}, gut = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const tage = {}, arten = {};
  for (const [k, v] of Object.entries(gut(o.tage))) if (/^\d{4}-\d\d-\d\d$/.test(k) && v >= 0 && v <= 3) tage[k] = Math.round(v);
  for (const [k, v] of Object.entries(gut(o.arten))) if (LISTE[k] && v >= 0 && v <= 3) arten[k] = Math.round(v);
  return { tage, arten, beste: Math.max(0, +o.beste || 0) };
}

// Die Serie: { laenge, joker: ist gerade einer da?, heute: schon gespielt? }
// Gezählt wird vom ersten Tag an nach vorn. Fehlt genau ein Tag und ist ein Joker da, geht es weiter.
export function serie(s, tag) {
  const bis = nummer(tag), tage = Object.keys(s.tage).map(nummer).filter((n) => n <= bis).sort((a, b) => a - b);
  let laenge = 0, seitJoker = JOKER_ALLE, vor = null;
  for (const n of tage) {
    if (vor === null || n - vor === 1) { laenge++; seitJoker++; }
    else if (n - vor === 2 && seitJoker >= JOKER_ALLE) { laenge++; seitJoker = 1; }
    else { laenge = 1; seitJoker = JOKER_ALLE; }
    vor = n;
  }
  const heute = vor === bis, luecke = vor === null ? 99 : bis - vor;        // 1 = gestern zuletzt gespielt
  let joker = seitJoker >= JOKER_ALLE;
  if (!heute && luecke === 2 && joker) joker = false;                       // gestern gefehlt: Der Joker rettet die Serie, wenn du heute spielst
  else if (!heute && luecke > 1) { laenge = 0; joker = true; }
  return { laenge, joker, heute, gerettet: !heute && luecke === 2 && laenge > 0 };
}

// Ein Versuch ist fertig. Gibt zurück, was sich geändert hat:
// { sterne, vorher (null = heute noch nicht gespielt), neu: neue Sterne, serie, abzeichen: [neue Abzeichen] }
export function eintragen(s, tag, id, sterne) {
  sterne = Math.max(0, Math.min(3, Math.round(sterne) || 0));
  const hatte = new Set(abzeichen(s).filter((a) => a.da).map((a) => a.id)), vorher = s.tage[tag] ?? null;
  s.tage[tag] = Math.max(vorher ?? 0, sterne);
  s.arten[id] = Math.max(s.arten[id] ?? 0, sterne);
  const S = serie(s, tag);
  s.beste = Math.max(s.beste, S.laenge);
  return { sterne, vorher, neu: Math.max(0, sterne - (vorher ?? 0)), serie: S.laenge, abzeichen: abzeichen(s).filter((a) => a.da && !hatte.has(a.id)) };
}

// Abzeichen: stand(s) = wie weit bist du? ziel = so viel brauchst du
const zahl = (s) => Object.keys(s.tage).length, volle = (s) => Object.values(s.tage).filter((x) => x === 3).length;
const ABZEICHEN = [
  { id: 't1', bild: '🐣', name: 'Erster Tag', text: '1 Tag mitgemacht', ziel: 1, stand: zahl },
  { id: 's3', bild: '🔥', name: 'Warmgelaufen', text: 'Serie von 3 Tagen', ziel: 3, stand: (s) => s.beste },
  { id: 'v1', bild: '⭐', name: 'Volltreffer', text: 'einmal 3 Sterne', ziel: 1, stand: volle },
  { id: 's7', bild: '📅', name: 'Eine ganze Woche', text: 'Serie von 7 Tagen', ziel: 7, stand: (s) => s.beste },
  { id: 'v7', bild: '🌟', name: 'Sternensammler', text: '7-mal 3 Sterne', ziel: 7, stand: volle },
  { id: 'alle', bild: '🎒', name: 'Alles probiert', text: 'jede Aufgabe einmal gespielt', ziel: IDS.length, stand: (s) => Object.keys(s.arten).length },
  { id: 't20', bild: '🥉', name: 'Stammgast', text: '20 Tage mitgemacht', ziel: 20, stand: zahl },
  { id: 's21', bild: '🚂', name: 'Nicht zu stoppen', text: 'Serie von 21 Tagen', ziel: 21, stand: (s) => s.beste },
  { id: 'meister', bild: '👑', name: 'Alleskönner', text: 'jede Aufgabe mit 3 Sternen', ziel: IDS.length, stand: (s) => Object.values(s.arten).filter((x) => x === 3).length },
  { id: 't50', bild: '🥈', name: 'Halbe Hundert', text: '50 Tage mitgemacht', ziel: 50, stand: zahl },
  { id: 't100', bild: '🥇', name: 'Hundert Tage', text: '100 Tage mitgemacht', ziel: 100, stand: zahl },
  { id: 'v50', bild: '💎', name: 'Diamant', text: '50-mal 3 Sterne', ziel: 50, stand: volle },
];
export const abzeichen = (s) => ABZEICHEN.map((a) => { const n = Math.min(a.ziel, a.stand(s)); return { id: a.id, bild: a.bild, name: a.name, text: a.text, ziel: a.ziel, stand: n, da: n >= a.ziel }; });

// Die Woche von Montag bis Sonntag: [{ tag, kurz, sterne: null | 0…3, heute, spaeter }]
export function woche(s, tag) {
  const nr = nummer(tag), mo = nr - wochentag(nr);
  return ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((kurz, i) => { const t = tagAus(mo + i); return { tag: t, kurz, sterne: s.tage[t] ?? null, heute: mo + i === nr, spaeter: mo + i > nr }; });
}
