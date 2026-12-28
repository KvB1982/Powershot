// Powershot – die Geschichte im Saison-Modus: ein Tennisjahr in sechs Kapiteln und eine Wette.
//   Bruno       = dein Betreuer. Er plant deine Reisen, macht Mut und stellt die Match-Aufgaben.
//   Rudi Feder  = Reporter vom „Tennis-Blatt“. Er glaubt nicht an dich und wettet darauf.
//   Die Wette   = In jedem Kapitel kannst du drei Sterne holen. Hast du am Jahresende genug, muss Rudi Ballkind spielen.
// Anders als in der Karriere (geschichte.js) wartet ein Kapitel hier nicht auf dich: Das Tennisjahr läuft weiter.
// Ist die Zeit um, zählt, was du geschafft hast. Wer nichts davon beachtet, wird nicht bestraft.
// Bruno und Rudi sind erfunden. Echte Spieler sagen hier nie etwas – wir würden ihnen sonst Sätze in den Mund legen.
// Diese Datei rechnet nur (ohne three.js). Alles liegt im Spielstand unter s.profi.story. Alle Zahlen sind geschätzt.

import { playerById, tournamentById } from './data.js';
import { AUFGABEN, LOHN } from './spannung.js';
import { addXp } from './career.js';
import { bei, erwartung, weltPlatz, RUNDE_TEXT, MUT_MAX } from './profisaison.js';
import * as SE from './season.js';

export const BRUNO = { name: 'Bruno', bild: '🧔', text: 'Betreuer Bruno' };
export const RUDI = { name: 'Rudi Feder, Tennis-Blatt', bild: '🎙️' };
export const LOHN_MAL = 0.5;            // ein fertiger Profi lernt langsamer dazu: halb so viel Erfahrung wie in der Karriere
export const STERN_XP = 15;             // Erfahrung für jeden Stern am Ende eines Kapitels
export const VOLL_GELD = 25000;         // Prämie, wenn du alle drei Sterne eines Kapitels hast
export const WETTE_JE_KAPITEL = 2;      // so viele Sterne je Kapitel braucht es, um die Wette zu gewinnen
const WETTE_FANS = 3;                   // gewonnene Wette: so viele Fan-Sterne
const FAN_GRENZE = 8;                   // mehr Fan-Sterne aus dem Turnieralltag gibt es nicht (wie beim Tennistag für Kinder)

export const aufgabenLohn = (id) => Math.round(LOHN[AUFGABEN[id].stufe] * LOHN_MAL);
const einer = (l) => l[Math.floor(Math.random() * l.length)];
const begrenzen = (x, a, b) => Math.max(a, Math.min(b, x));
const RUNDEN = ['RR', 'R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'F', 'W'];
const weit = (label) => RUNDEN.indexOf(label);

// ---------------------------------------------------------------
// Die Kapitel. Ein neues Kapitel oder Ziel ist ein Eintrag hier.
//   bis   = letzte Woche des Kapitels (Wochen wie in kalender.js, 0 = Anfang Januar)
//   ziele = [vorn, weiter hinten] sind zwei Zahlen: für die besten 40 der Welt / für alle anderen (die spielen weniger Matches)
//   art   = 'runde' (Turniere tids: so weit wie erwartet, mindestens eine Runde gewinnen) · 'finals' (dabei sein oder am Jahresende weiter vorn stehen)
//           oder ein Zähler aus S.z (siehe nachMatch); {n} im Text ist die Zahl
// ---------------------------------------------------------------
export const KAPITEL = [
  { name: 'Alles auf Anfang', bild: '🦘', bis: 3,
    text: 'Ein neues Jahr, alle Punkte im Race stehen auf null. Bruno hat die Koffer gepackt. In der Zeitung steht: „Dieses Jahr wird er scheitern. Darauf wette ich! Rudi Feder.“ Bruno faltet die Zeitung zusammen. „Die Wette nehmen wir an. Verliert Rudi, spielt er einen Tag lang Ballkind.“',
    ziele: [{ art: 'runde', tids: ['ao'] }, { art: 'aufgaben', n: [2, 1], text: 'Schaffe {n} von Brunos Match-Aufgaben' }, { art: 'abgewehrt', n: [3, 1], text: 'Wehre {n} Breakbälle oder Satzbälle ab' }] },
  { name: 'Wüste und Palmen', bild: '🌴', bis: 11,
    text: 'Erst die kalten Hallen, dann die Sonne von Kalifornien. Rudi schreibt: „Ein guter Januar ist noch kein gutes Jahr.“ Bruno sagt: „Er hat recht. Also machen wir auch einen guten März.“',
    ziele: [{ art: 'runde', tids: ['iw', 'mia'] }, { art: 'siege', n: [6, 2], text: 'Gewinne {n} Matches' }, { art: 'breaks', n: [6, 2], text: 'Schaffe {n} Breaks' }] },
  { name: 'Roter Staub', bild: '🧱', bis: 21,
    text: 'Zehn Wochen Sand. Der Ball wird langsamer, die Ballwechsel werden länger, und die Socken werden nie wieder weiß. Bruno hat drei Paar Ersatzschuhe dabei. „Hier gewinnt, wer Geduld hat“, sagt er.',
    ziele: [{ art: 'runde', tids: ['rg'] }, { art: 'langeMatches', n: [3, 2], text: 'Gewinne in {n} Matches einen Ballwechsel mit mindestens 8 Schlägen' }, { art: 'siege', n: [8, 3], text: 'Gewinne {n} Matches auf dem Weg durch den Sand' }] },
  { name: 'Fünf Wochen Gras', bild: '🌱', bis: 26,
    text: 'Fünf Wochen im Jahr wird auf Rasen gespielt. Alles geht schnell, der Ball bleibt flach. In Wimbledon tragen alle Weiß, und es gibt Erdbeeren. Rudi schreibt: „Auf Rasen ist er verloren.“ Bruno isst eine Erdbeere und schweigt.',
    ziele: [{ art: 'runde', tids: ['wim'] }, { art: 'winner', n: [10, 4], text: 'Schlag {n} Gewinnschläge oder Asse' }, { art: 'zuNull', n: [1, 1], text: 'Gewinne {n} zu null' }] },
  { name: 'Der laute Sommer', bild: '🗽', bis: 35,
    text: 'Amerika ist heiß und laut, und nachts leuchtet das größte Tennisstadion der Welt. Vor dem Hotel steht Rudi mit seinem Notizblock. Er sieht müde aus. „Du machst mir Arbeit“, brummt er. Bruno grinst.',
    ziele: [{ art: 'runde', tids: ['uso'] }, { art: 'aufgaben', n: [4, 2], text: 'Schaffe {n} von Brunos Match-Aufgaben' }, { art: 'grosse', n: [1, 1], text: '' }] },
  { name: 'Der Weg nach Turin', bild: '🏟️', bis: 99,
    text: 'Die Tage werden kurz, die Beine schwer. Jetzt zählt jeder Punkt: Nur die besten acht fahren nach Turin. Rudi zählt nachts heimlich deine Sterne. Bruno hat schon ein Ballkind-Hemd in seiner Größe bestellt.',
    ziele: [{ art: 'finals' }, { art: 'siege', n: [5, 2], text: 'Gewinne {n} Matches' }, { art: 'aufgaben', n: [3, 1], text: 'Schaffe {n} von Brunos Match-Aufgaben' }] },
];
// Was am Ende eines Kapitels passiert – je nachdem, wie viele Sterne du hast (0 bis 3)
const ENDE = [
  'Rudi schreibt: „Ich habe es ja gesagt.“ Bruno klebt den Artikel an deinen Kühlschrank. „Den reißen wir am Jahresende zusammen ab.“',
  'Ein Stern ist besser als keiner. Rudi schreibt nur drei Zeilen über dich. Bruno sagt: „Drei Zeilen. Beim nächsten Mal wird es eine ganze Seite.“',
  'Zwei Sterne! Rudi schreibt: „Nicht schlecht.“ Bruno liest es dir zweimal vor. „So etwas Nettes hat er noch nie geschrieben.“',
  'Alle drei Sterne! Heute ist die Seite im Tennis-Blatt leer. Darunter steht klein: „Dem Autor fehlen die Worte. R. Feder“',
];

// Aus einem Eintrag oben wird ein festes Ziel für genau diesen Spieler. Es ändert sich nicht mehr, auch wenn der Platz sich ändert.
function zielBauen(s, z) {
  const platz = weltPlatz(s), n = z.n ? z.n[platz <= 40 ? 0 : 1] : 1;
  if (z.art === 'runde') {
    // So weit, wie alle es erwarten. Wer „nur“ die erste Runde erreichen soll, muss ein Match gewinnen.
    const def = tournamentById(z.tids[0]), stufen = RUNDEN.filter((l) => def.points[l] != null);
    const label = stufen[Math.max(1, stufen.indexOf(erwartung(s, def, platz).label))];
    return { art: 'runde', tids: z.tids, label, n: 1, text: `Erreiche ${z.tids.map((t) => bei(tournamentById(t))).join(' oder ')} ${RUNDE_TEXT[label]}` };
  }
  if (z.art === 'finals') return platz <= 12 ? { art: 'finals', n: 1, text: 'Spiele bei den ATP Finals in Turin mit' } : { art: 'platz', n: 1, bis: platz - 1, text: `Beende das Jahr weiter vorn als jetzt (Platz ${platz})` };
  if (z.art === 'grosse') return platz <= 20 ? { art: 'grosse', bis: 20, n, text: 'Schlage einen Spieler aus den besten 20' } : { art: 'grosse', bis: platz - 1, n, text: 'Schlage einen Spieler, der in der Weltrangliste vor dir steht' };
  return { art: z.art, n, text: z.text.replace('{n} zu null', n === 1 ? 'ein Spiel zu null' : n + ' Spiele zu null').replace('{n} Breakbälle oder Satzbälle', n === 1 ? 'einen Breakball oder Satzball' : '{n} Breakbälle oder Satzbälle')
    .replace('{n} von Brunos Match-Aufgaben', n === 1 ? 'eine von Brunos Match-Aufgaben' : '{n} von Brunos Match-Aufgaben').replace('{n}', n) };
}

// ---------------------------------------------------------------
// Einrichten: neues Jahr, neuer Spieler oder ein Spielstand von früher
// ---------------------------------------------------------------
// frisch = auf jeden Fall neu beginnen (am 1. Januar, wenn der Startplatz des neuen Jahres feststeht)
export function einrichten(s, frisch = false) {
  const P = s.profi;
  if (P.story && P.story.jahr === s.year && !frisch) return s;
  const alt = P.story, kap = s.over ? KAPITEL.length : KAPITEL.findIndex((K) => (P.kw || 0) <= K.bis);
  P.story = {
    jahr: s.year, kap, start: kap, sterne: [], ziele: [], z: {}, karten: [], wahl: null, nach: null, wette: null,
    aufgaben: alt ? alt.aufgaben : 0, gewonnen: alt ? alt.gewonnen : 0, verloren: alt ? alt.verloren : 0,
    alt: !alt && !!(P.kw || s.history.length),           // diese Saison lief schon, bevor es die Geschichte gab
  };
  if (kap < KAPITEL.length) beginne(s);
  return s;
}
function beginne(s) {
  const S = s.profi.story;
  S.z = { siege: 0, aufgaben: 0, abgewehrt: 0, breaks: 0, winner: 0, zuNull: 0, langeMatches: 0, grosse: 0 };
  S.ziele = KAPITEL[S.kap].ziele.map((z) => zielBauen(s, z));
  S.karten.push({ art: 'anfang', kap: S.kap });
}
export const wetteZiel = (s) => (KAPITEL.length - s.profi.story.start) * WETTE_JE_KAPITEL;
export const sterneGesamt = (s) => s.profi.story.sterne.reduce((a, n) => a + n, 0);

// ---------------------------------------------------------------
// Ziele des laufenden Kapitels: [{ text, fertig, stand }]
// ---------------------------------------------------------------
export function ziele(s) {
  const P = s.profi, S = P.story;
  return S.ziele.map((z) => {
    let ist = S.z[z.art] || 0, stand = '';
    if (z.art === 'runde') {
      const h = s.history.filter((x) => z.tids.includes(x.tid));
      ist = h.some((x) => x.label && weit(x.label) >= weit(z.label)) ? 1 : 0;
      if (!ist && h.length === z.tids.length) stand = 'diesmal nicht geschafft';
    } else if (z.art === 'finals') {
      const h = s.history.find((x) => x.tid === 'fin');
      ist = (h && h.label) || (s.tournament && s.tournament.defId === 'fin' && s.tournament.humanId) ? 1 : 0;
      if (!ist) stand = `gerade Platz ${SE.myRace(s).rank} im Race`;
    } else if (z.art === 'platz') { ist = s.over && weltPlatz(s) <= z.bis ? 1 : 0; if (!ist) stand = `gerade Platz ${weltPlatz(s)}`; }
    const fertig = ist >= z.n;
    return { text: z.text, fertig, stand: fertig ? '' : stand || (z.n > 1 ? `${ist} von ${z.n}` : '') };
  });
}

// ---------------------------------------------------------------
// Nach dem Match und nach jeder Woche
// ---------------------------------------------------------------
const SIEG = ['Stark! Ich habe auf der Tribüne so laut geklatscht, dass mir die Hände wehtun.', 'Das war erste Klasse. Jetzt essen, dann schlafen.', 'Genau so. Ein Match nach dem anderen.'];
const KNAPP = ['Zwei, drei Punkte haben gefehlt. Die holen wir uns beim nächsten Mal.', 'So ein knappes Match tut weh. Morgen schauen wir es uns in Ruhe an.'];
const KLAR = ['Heute war er einfach besser. Das passiert auch den Größten.', 'Abhaken. Nächste Woche beginnt alles wieder bei null zu null.'];
const RUDI_SIEG = ['Ein Sieg. Na gut. Einer.', 'Glück gehabt! Oder war das etwa Können?', 'Ich habe meinen Artikel schon geschrieben. Jetzt muss ich ihn ändern.'];
const RUDI_NIEDERLAGE = ['Meine Wette sieht gut aus.', 'Ich will ja nichts sagen. Aber ich schreibe es auf.'];
const RUDI_OFT = 0.35;                  // so oft meldet sich Rudi nach einem Match

// Dein Match ist vorbei. zaehler = Spannung.z (null, wenn aufgegeben). Gibt { ups } zurück: neue Level durch die Aufgabe.
export function nachMatch(s, { gewonnen, gegner, knapp = false, zaehler = null, geschafft = false, aufgabe = null }) {
  const P = s.profi, S = P.story, vorher = ziele(s).map((z) => z.fertig), Z = S.z, g = playerById(gegner), A = AUFGABEN[aufgabe];
  const welt = g ? weltPlatz({ ...s, playerId: g.id }) : 999;
  if (gewonnen) { Z.siege++; const G = S.ziele.find((z) => z.art === 'grosse'); if (G && welt <= G.bis) Z.grosse++; }
  if (zaehler) {
    Z.abgewehrt += zaehler.abgewehrt; Z.breaks += zaehler.breaks; Z.winner += zaehler.winner; Z.zuNull += zaehler.zuNull;
    if (zaehler.laengster >= 8) Z.langeMatches++;
  }
  const xp = A && geschafft ? aufgabenLohn(aufgabe) : 0;
  if (xp) { Z.aufgaben++; S.aufgaben++; }
  let text = einer(gewonnen ? SIEG : knapp ? KNAPP : KLAR);
  if (gewonnen && zaehler && zaehler.matchball) text = 'Matchball gegen dich, und du gewinnst noch! Ich brauche jetzt einen Kamillentee.';
  else if (gewonnen && zaehler && zaehler.aufgeholt) text = 'Du lagst hinten und bist ruhig geblieben. Das können nur die ganz Großen.';
  S.nach = {
    clara: text, duell: null, rudi: Math.random() < RUDI_OFT ? einer(gewonnen ? RUDI_SIEG : RUDI_NIEDERLAGE) : '',
    aufgabe: A ? { text: A.kurz, geschafft: !!xp, xp } : null,
    ziele: ziele(s).filter((z, i) => z.fertig && !vorher[i]).map((z) => z.text),
  };
  const ups = xp ? addXp(P, xp) : 0;
  SE.saveSeason(s);
  return { ups };
}

// Ist die Zeit des Kapitels um? Dann Sterne zählen, Lohn geben, nächstes Kapitel beginnen (gerufen nach jedem Turnier und jeder Woche)
export function weiter(s) {
  const P = s.profi, S = P.story;
  S.nach = null;            // was nach dem letzten Match gesagt wurde, ist jetzt vorbei
  while (S.kap < KAPITEL.length && (s.over || P.kw > KAPITEL[S.kap].bis)) {
    const Z = ziele(s), n = Z.filter((z) => z.fertig).length;
    S.sterne.push(n);
    if (n) addXp(P, n * STERN_XP);
    if (n === 3) { P.money += VOLL_GELD; P.bilanz.praemie += VOLL_GELD; P.mut = begrenzen(P.mut + 1, -MUT_MAX, MUT_MAX); }
    S.karten.push({ art: 'ende', kap: S.kap, sterne: n, ziele: Z });
    S.kap++;
    if (S.kap < KAPITEL.length) beginne(s);
  }
  if (S.kap >= KAPITEL.length && !S.wette && S.sterne.length) {
    S.wette = sterneGesamt(s) >= wetteZiel(s) ? 'gewonnen' : 'verloren';
    S[S.wette]++;
    if (S.wette === 'gewonnen') { P.tagFans = Math.max(P.tagFans || 0, Math.min(FAN_GRENZE, (P.tagFans || 0) + WETTE_FANS)); P.gunst = begrenzen(P.gunst + 5, 0, 100); }
    S.karten.push({ art: 'wette' });
  }
}

// Der Text einer Karte: { bild, oben, kopf, text, gold, lohn }
export function karte(s, K) {
  const S = s.profi.story, C = KAPITEL[K.kap];
  if (K.art === 'wette') {
    const ja = S.wette === 'gewonnen', st = `${sterneGesamt(s)} Sterne, gebraucht hast du ${wetteZiel(s)}`;
    return { bild: ja ? '🎉' : '🤝', oben: `Die Wette ${S.jahr} · ${st}`, kopf: ja ? 'Rudi ist Ballkind!' : 'Rudi gewinnt die Wette', gold: ja,
      text: ja ? 'Rudi Feder steht im viel zu kleinen Ballkind-Hemd am Netz und hebt keuchend Bälle auf. Die Kinder lachen, Rudi irgendwann auch. „Ich habe mich geirrt“, sagt er ins Mikrofon. „Und ich habe mich noch nie so gern geirrt.“'
        : 'Du trägst Rudi einen Tag lang die Tasche mit den Notizblöcken. Sie ist erstaunlich schwer. Am Abend gibt er dir die Hand. „Knapper, als ich dachte. Nächstes Jahr wieder?“ Bruno ruft von hinten: „Und ob!“',
      lohn: ja ? 'Mehr Fan-Sterne ⭐ und zufriedene Sponsoren' : '' };
  }
  if (K.art === 'ende') return { bild: C.bild, oben: `Kapitel ${K.kap + 1} von ${KAPITEL.length} ist vorbei`, kopf: '⭐'.repeat(K.sterne) + '☆'.repeat(3 - K.sterne), gold: K.sterne === 3, text: ENDE[K.sterne],
    lohn: K.sterne ? `${K.sterne * STERN_XP} Erfahrung${K.sterne === 3 ? ` · ${VOLL_GELD.toLocaleString('de-DE')} $ · mehr Selbstvertrauen` : ''}` : '' };
  return { bild: C.bild, oben: `Kapitel ${K.kap + 1} von ${KAPITEL.length}`, kopf: C.name, text: C.text, lohn: '' };
}
