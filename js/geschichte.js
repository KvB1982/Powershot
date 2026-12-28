// Powershot – die Geschichte deiner Karriere: dein Trainer aus dem Verein, dein Rivale, die Kapitel und die Zeitung.
//   Kalle       = dein erster Trainer aus dem Verein. Er ruft an, macht Mut und stellt die Match-Aufgaben.
//                 Wer lieber eine Trainerin möchte, wählt im Reiter „Geschichte“ Clara (TRAINER, mitTrainer).
//   Der Rivale  = ein (erfundener) Nachwuchsspieler, der mit dir zusammen nach oben kommt. Er wird immer
//                 ungefähr so stark wie du, spielt oft bei denselben Turnieren und nimmt Niederlagen persönlich.
//   Kapitel     = der Weg vom Vereinsplatz bis zur Nummer 1: je drei Ziele, dafür gibt es eine Belohnung.
// Alles liegt im Spielstand unter c.story. Man muss nichts davon beachten: Ohne geschaffte Ziele fehlt nur die Belohnung.
// Diese Datei rechnet nur (ohne three.js, ohne career.js). Alle Personen sind erfunden, alle Zahlen geschätzt.

import { NACHWUCHS } from './kleinetour.js';
import { overall } from './data.js';
import { STAT_NAMES } from './faehigkeiten.js';
import { AUFGABEN, LOHN, auswahl } from './spannung.js';

// Wer trainiert dich? In den Texten steht {T} für den Namen und {er|sie} für das passende Wort (vorn Trainer, hinten Trainerin).
export const TRAINER = { m: { name: 'Kalle', bild: '👨‍🏫', text: 'Trainer Kalle' }, w: { name: 'Clara', bild: '👩‍🏫', text: 'Trainerin Clara' } };
export const trainer = (c) => TRAINER[c && c.story && c.story.trainer] || TRAINER.m;
export const mitTrainer = (c, text) => { const T = trainer(c); return text.replace(/\{T\}/g, T.name).replace(/\{([^|}]*)\|([^}]*)\}/g, T === TRAINER.w ? '$2' : '$1'); };
export const RIVALE_DABEI = 0.5;        // so oft fährt dein Rivale zu demselben kleinen Turnier wie du
const RIVALE_PLATZ = [700, 1150];       // in diesem Bereich der Rangliste beginnt er
const ZEITUNG_MAX = 14;                 // so viele Meldungen bleiben in der Zeitung

const einer = (l) => l[Math.floor(Math.random() * l.length)];
const RUNDEN = ['R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'F', 'W'];       // je weiter hinten, desto besser
const weit = (label) => RUNDEN.indexOf(label);

// ---------------------------------------------------------------
// Die Kapitel
// ---------------------------------------------------------------
// fertigAb = Mit diesem besten Platz ist das Kapitel längst vorbei (für Spielstände, die es vor der Geschichte schon gab).
// ziele: stand(l) = wie weit bist du? l = die Lage (siehe lage()) · ziel = so viel brauchst du
// lohn: geld in Dollar, xp = Erfahrung, fans = Fan-Sterne
const erreicht = (cats, label) => (l) => (l.beste.some((h) => (!cats || cats.includes(h.cat)) && weit(h.label) >= weit(label)) ? 1 : 0);
const TOUR = ['A250', 'A500', 'M', 'GS', 'F'];
export const KAPITEL = [
  { name: 'Der alte Vereinsplatz', bild: '🏡', fertigAb: 700,
    text: 'Hier hat alles angefangen: vier rote Plätze, ein klappriger Zaun und {T}, {der|die} sagt: „Noch zehn Bälle.“ Jetzt willst du Profi werden. {T} lacht nicht. {Er|Sie} sagt: „Dann fang an.“',
    ende: '{T} hängt einen Zettel ans Vereinsheim: „Einer von uns spielt jetzt auf der Tour!“',
    ziele: [
      { text: 'Gewinne dein erstes Match', ziel: 1, stand: (l) => l.siege },
      { text: 'Schaffe eine Match-Aufgabe von {T}', ziel: 1, stand: (l) => l.aufgaben },
      { text: 'Spiele zwei Turniere', ziel: 2, stand: (l) => l.turniere },
    ], lohn: { geld: 500, xp: 60 } },
  { name: 'Koffer, Bahnhof, Turnhalle', bild: '🧳', fertigAb: 500,
    text: 'Kleine Turniere, kleine Hotels, kaum Zuschauer. Ein Spieler fällt dir auf: Er trainiert noch, wenn alle anderen schon essen. Er schaut herüber und nickt. Das wird kein Freundschaftsspiel.',
    ende: 'Zum ersten Mal kennt dich jemand, den du nicht kennst. Ein Kind will ein Autogramm.',
    ziele: [
      { text: 'Gewinne 8 Matches', ziel: 8, stand: (l) => l.siege },
      { text: 'Komm bei einem Turnier ins Viertelfinale', ziel: 1, stand: erreicht(null, 'QF') },
      { text: 'Spiele gegen deinen Rivalen', ziel: 1, stand: (l) => l.duelle },
    ], lohn: { geld: 1000, xp: 80 } },
  { name: 'Der erste Pokal', bild: '🥇', fertigAb: 250,
    text: '{T} hat im Vereinsheim ein Regal frei geräumt. „Nur zum Staubwischen“, sagt {er|sie}. Es ist genau so breit wie ein Pokal.',
    ende: 'Das Regal ist nicht mehr leer. {T} hat ein kleines Licht darüber gehängt.',
    ziele: [
      { text: 'Gewinne ein Turnier', ziel: 1, stand: (l) => l.titel },
      { text: 'Schlage deinen Rivalen', ziel: 1, stand: (l) => l.duellSiege },
      { text: 'Schaffe 5 Match-Aufgaben', ziel: 5, stand: (l) => l.aufgaben },
    ], lohn: { geld: 2500, xp: 120, fans: 1 } },
  { name: 'Klopf, klopf, Challenger', bild: '🚪', fertigAb: 130,
    text: 'Größere Tribünen, härtere Aufschläge. Hier spielen Leute, die schon in Wimbledon waren – und andere, die unbedingt dorthin wollen. So wie du. Und so wie dein Rivale.',
    ende: '{T} ruft an: „Ich habe dich im Internet gesehen. Du hast vergessen zu lächeln!“',
    ziele: [
      { text: 'Komm bei einem Challenger ins Halbfinale', ziel: 1, stand: erreicht(['CH', ...TOUR], 'SF') },
      { text: 'Wehre 10 Breakbälle oder Satzbälle ab', ziel: 10, stand: (l) => l.abgewehrt },
      { text: 'Komm unter die besten 200', ziel: 200, platz: true, stand: (l) => l.platz },
    ], lohn: { geld: 6000, xp: 150, fans: 1 } },
  { name: 'Unter den besten 100', bild: '💯', fertigAb: 60,
    text: 'Die besten 100 dürfen bei den ganz großen Turnieren mitspielen. Dein Rivale hat es im Fernsehen angekündigt: „Ich bin zuerst dort.“ {T} sagt nur: „Dann beeil dich.“',
    ende: 'Eine Zahl weniger auf der Tafel, und die Welt sieht anders aus. Dein Telefon klingelt den ganzen Tag.',
    ziele: [
      { text: 'Komm unter die besten 100', ziel: 100, platz: true, stand: (l) => l.platz },
      { text: 'Komm bei einem ATP-Turnier ins Achtelfinale', ziel: 1, stand: erreicht(TOUR, 'R16') },
      { text: 'Gewinne 3 Duelle gegen deinen Rivalen', ziel: 3, stand: (l) => l.duellSiege },
    ], lohn: { geld: 20000, xp: 200, fans: 1 } },
  { name: 'Die große Bühne', bild: '🏟️', fertigAb: 15,
    text: 'Der Tunnel ist lang und dunkel. Vorn ist Licht, und es ist laut. So laut war es auf dem Vereinsplatz nie. In der ersten Reihe sitzt {T}.',
    ende: '{T} hat vom Anfeuern {seine|ihre} Stimme verloren. {Er|Sie} schreibt dir einen Zettel: „WEITER!“',
    ziele: [
      { text: 'Komm bei einem Grand Slam ins Achtelfinale', ziel: 1, stand: erreicht(['GS'], 'R16') },
      { text: 'Gewinne ein ATP-Turnier', ziel: 1, stand: erreicht(TOUR, 'W') },
      { text: 'Komm unter die besten 30', ziel: 30, platz: true, stand: (l) => l.platz },
    ], lohn: { geld: 80000, xp: 300, fans: 2 } },
  { name: 'Ganz nach oben', bild: '👑', fertigAb: 0,
    text: 'Es fehlt nicht mehr viel, und es ist das schwerste Stück. Dein Rivale hat dir eine Nachricht geschickt: „Wir sehen uns im Finale.“',
    ende: 'Vier rote Plätze, ein klappriger Zaun. Am Tor hängt jetzt ein Schild mit deinem Namen. {T} steht darunter und sagt: „Noch zehn Bälle?“',
    ziele: [
      { text: 'Gewinne einen Grand Slam', ziel: 1, stand: erreicht(['GS'], 'W') },
      { text: 'Werde die Nummer 1 der Welt', ziel: 1, platz: true, stand: (l) => l.platz },
      { text: 'Spiele bei den ATP Finals mit', ziel: 1, stand: (l) => (l.beste.some((h) => h.cat === 'F') ? 1 : 0) },
    ], lohn: { geld: 500000, xp: 500, fans: 3 } },
];

// ---------------------------------------------------------------
// Einrichten (neue Karriere oder alter Spielstand)
// ---------------------------------------------------------------
export function einrichten(c) {
  if (!c) return c;
  const neu = !c.story;
  const S = c.story = c.story || {};
  S.kap = S.kap || 0;
  S.duelle = S.duelle || [0, 0];                 // Bilanz gegen den Rivalen: [Siege, Niederlagen]
  S.aufgaben = S.aufgaben || 0;                  // geschaffte Match-Aufgaben
  S.abgewehrt = S.abgewehrt || 0;                // abgewehrte Break-, Satz- und Matchbälle
  S.beste = S.beste || {};                       // bestes Ergebnis je Turnier-Stufe: { CH: 'SF' }
  S.zeitung = S.zeitung || [];
  S.karten = S.karten || [];                     // Kapitel-Karten, die noch gezeigt werden: [{ art: 'anfang' | 'ende', kap }]
  S.turniere = S.turniere || 0;
  if (!NACHWUCHS.some((p) => p.id === S.rivale)) S.rivale = rivaleSuchen(c).id;
  if (neu) {
    for (const h of c.history || []) if (h.label && h.cat !== 'LIGA') ergebnisMerken(S, h.cat, h.label);
    S.alt = !!(c.siege || (c.history || []).length);       // diese Karriere gab es schon, bevor es die Geschichte gab
    // Wer schon weit ist, beginnt nicht wieder auf dem Vereinsplatz
    while (S.kap < KAPITEL.length - 1 && (c.bestRank || 2000) <= KAPITEL[S.kap].fertigAb) S.kap++;
    S.karten.push({ art: 'anfang', kap: S.kap });
  }
  return c;
}
function ergebnisMerken(S, cat, label) {
  S.turniere++;
  if (!S.beste[cat] || weit(label) > weit(S.beste[cat])) S.beste[cat] = label;
}
// Dein Rivale: kommt nicht aus deinem Land und beginnt in deiner Nähe
function rivaleSuchen(c) {
  const passt = NACHWUCHS.filter((p) => p.rank >= RIVALE_PLATZ[0] && p.rank <= RIVALE_PLATZ[1] && p.country !== c.country);
  return einer(passt.length ? passt : NACHWUCHS);
}

// ---------------------------------------------------------------
// Der Rivale
// ---------------------------------------------------------------
// So stark ist er gerade: ungefähr wie du ohne Ausrüstung. Hast du oft gegen ihn gewonnen, hat er mehr trainiert –
// hast du oft verloren, ist er etwas übermütig. So bleiben die Duelle spannend. Schwächer als am Anfang wird er nie.
export function rivale(c) {
  const S = c.story, p = S && NACHWUCHS.find((x) => x.id === S.rivale);
  if (!p) return null;
  const vor = Math.max(-2, Math.min(3, S.duelle[0] - S.duelle[1]));
  const plus = Math.max(0, Math.round(overall(c.skills) + vor - overall(p.stats)));
  if (!plus) return p;
  const stats = {};
  for (const k in p.stats) stats[k] = STAT_NAMES[k] ? Math.min(95, p.stats[k] + plus) : p.stats[k];
  return { ...p, stats };
}
export const istRivale = (c, id) => !!(c && c.story && c.story.rivale === id);

// Nach der Auslosung: Ist er beim selben Turnier, sorgt das Spiel dafür, dass ihr euch früh begegnen könnt –
// sonst träfe man sich in einem Feld mit 32 Spielern fast nie. Er muss seine Matches bis dahin trotzdem selbst gewinnen.
// Getauscht wird nur mit einem Spieler, der auch gesetzt (oder auch nicht gesetzt) ist. Die Setzliste bleibt also richtig.
export function auslosung(c, T) {
  const S = c.story, id = S && S.rivale, r = T.rounds[0];
  if (!T.players[id] || T.format !== 'ko' || T.rounds.length > 1) return;
  const wo = (x) => r.findIndex((m) => m.a === x || m.b === x), ich = wo('me'), er = wo(id);
  if (ich < 0 || er < 0) return;
  // Das erste Duell kommt gleich am Anfang, spätere in Runde 2 bis 4
  const runde = S.duelle[0] + S.duelle[1] === 0 ? einer([0, 1]) : einer([1, 1, 2, 3]);
  const nachbarn = [];
  for (let i = 0; i < r.length; i++) {
    const treffen = i === ich ? 0 : Math.floor(Math.log2(i ^ ich)) + 1;       // in welcher Runde treffen sich diese zwei Teile des Baums?
    if (treffen !== runde || r[i].bye) continue;
    for (const s of ['a', 'b']) {
      const x = r[i][s];
      if (x && x !== 'me' && !T.players[x].seed === !T.players[id].seed) nachbarn.push([i, s]);
    }
  }
  if (!nachbarn.length || nachbarn.some(([i, s]) => r[i][s] === id) || r[er].bye) return;
  const [i, s] = einer(nachbarn), sein = r[er].a === id ? 'a' : 'b';
  [r[i][s], r[er][sein]] = [r[er][sein], r[i][s]];
}

// Was er vor dem Duell sagt. Kommt darauf an, wie es zwischen euch steht.
export function rivaleSpruch(c) {
  const [s, n] = c.story.duelle;
  if (!s && !n) return 'Endlich. Ich wollte schon lange wissen, wie gut du wirklich bist.';
  if (s > n + 1) return 'Ich habe jeden Ball von unserem letzten Match noch einmal angeschaut. Heute wird es anders.';
  if (s > n) return 'Du liegst vorn? Zähl nach dem Match noch einmal nach.';
  if (s === n) return `Es steht ${s}:${n}. Einer von uns geht heute in Führung.`;
  if (n > s + 1) return 'Du gibst nicht auf. Das mag ich an dir. Gewinnen werde ich trotzdem.';
  return 'Ich liege vorn. Und das soll auch so bleiben.';
}
const NACH_SIEG = ['Gut gespielt. Aber freu dich nicht zu lange.', 'Heute warst du besser. Heute.', 'Ich gehe jetzt trainieren. Du solltest das auch tun.'];
const NACH_NIEDERLAGE = ['Das war knapper, als es aussieht. Bis bald!', 'Du wirst besser. Ich aber auch.', 'Starkes Match. Nächstes Mal machst du es mir noch schwerer, oder?'];
// Was der Trainer nach dem Match sagt
const TRAINER_SIEG = ['Ich habe es bis in den Verein gehört! Weiter so.', 'Siehst du? Ruhig bleiben, Beine bewegen, dann kommt der Rest.', 'Schön gespielt. Und jetzt trink etwas.'];
const TRAINER_KNAPP = ['Da fehlten zwei, drei Punkte. Das nächste Mal holst du sie.', 'So ein Match tut weh. Aber genau daraus lernt man am meisten.'];
const TRAINER_KLAR = ['Der war heute einfach stark. Schlaf eine Nacht darüber, dann üben wir.', 'Jeder verliert mal so ein Match. Auch die Nummer 1. Kopf hoch!'];

// ---------------------------------------------------------------
// Vor und nach dem Match
// ---------------------------------------------------------------
// Die drei Aufgaben zur Auswahl für dieses Match. kennung = welches Match (Turnier und Runde), damit nicht neu gewürfelt wird.
export function aufgabenFuer(c, kennung) {
  const S = c.story;
  if (!S.wahl || S.wahl.kennung !== kennung) {
    const liste = auswahl(Math.random, S.wahl ? S.wahl.liste : []);
    S.wahl = { kennung, liste, gewaehlt: liste[0] };        // wer nichts auswählt, bekommt die leichte
  }
  return S.wahl;
}
export function aufgabeWaehlen(c, id) {
  if (c.story.wahl && c.story.wahl.liste.includes(id)) c.story.wahl.gewaehlt = id;
}

// Dein Match ist vorbei. zaehler = Spannung.z (oder null, wenn aufgegeben), geschafft = Aufgabe geschafft?
// Gibt { xp } zurück: so viel Erfahrung bringt die Aufgabe. Was der Trainer und der Rivale sagen, steht danach in S.nach.
export function nachMatch(c, { gewonnen, gegner, knapp = false, zaehler = null, geschafft = false, aufgabe = null }) {
  const S = c.story, duell = istRivale(c, gegner), R = rivale(c);
  if (duell) S.duelle[gewonnen ? 0 : 1]++;
  if (zaehler) S.abgewehrt += zaehler.abgewehrt;
  const A = AUFGABEN[aufgabe], xp = A && geschafft ? LOHN[A.stufe] : 0;
  if (xp) S.aufgaben++;
  let clara = einer(gewonnen ? TRAINER_SIEG : knapp ? TRAINER_KNAPP : TRAINER_KLAR);
  if (zaehler && gewonnen && zaehler.matchball) clara = 'Du hattest schon verloren – und hast einfach weitergespielt. Das war dein bestes Match!';
  else if (zaehler && gewonnen && zaehler.aufgeholt) clara = 'Nach dem Rückstand noch gewonnen! Ich habe vor Aufregung meinen Tee verschüttet.';
  S.nach = {
    clara, duell: duell ? { name: R.name, text: einer(gewonnen ? NACH_SIEG : NACH_NIEDERLAGE), bilanz: [...S.duelle] } : null,
    aufgabe: A ? { text: A.kurz, geschafft: !!xp, xp } : null,
  };
  if (duell) melden(c, gewonnen ? 'gut' : 'schlecht', gewonnen ? `${c.name} schlägt ${R.name}` : `${R.name} gewinnt das Duell`, `In den Duellen der beiden steht es jetzt ${S.duelle[0]}:${S.duelle[1]} aus Sicht von ${c.name}.`);
  return { xp };
}

// Ein Turnier ist vorbei: Zeitung schreiben, bestes Ergebnis merken.
// s = Zusammenfassung aus finishTournament (name, cat, label …), R = { runde } wie weit der Rivale kam (oder null)
export function nachTurnier(c, s, rivaleRunde) {
  const S = c.story;
  if (s.cat === 'LIGA' || !s.label) return;
  ergebnisMerken(S, s.cat, s.label);
  const R = rivale(c), wo = s.name;
  if (s.label === 'W') melden(c, 'gut', einer([`${c.name} gewinnt ${wo}!`, `Pokal für ${c.name}!`]), `Nach dem letzten Ball flog der Schläger in die Luft. Es ist Titel Nummer ${c.titles}.`);
  else if (s.label === 'F') melden(c, 'info', `${c.name} erst im Finale gestoppt`, `Bei ${wo} fehlte nur ein einziger Sieg zum Pokal.`);
  else if (s.label === 'SF' || s.label === 'QF') melden(c, 'info', `${c.name} spielt sich nach vorn`, `Bei ${wo} ging es bis ins ${s.label === 'SF' ? 'Halbfinale' : 'Viertelfinale'}.`);
  if (rivaleRunde === 'W' && R) melden(c, 'schlecht', `${R.name} holt den Pokal`, `Ausgerechnet der Rivale von ${c.name} gewinnt ${wo}.`);
}
export function melden(c, art, kopf, text) {
  const S = c.story;
  S.zeitung.unshift({ jahr: c.season, woche: c.week, art, kopf, text });
  S.zeitung.length = Math.min(S.zeitung.length, ZEITUNG_MAX);
}

// ---------------------------------------------------------------
// Kapitel prüfen
// ---------------------------------------------------------------
// Alles, was die Ziele wissen müssen
export function lage(c) {
  const S = c.story;
  return {
    siege: c.siege || 0, titel: c.titles || 0, platz: c.bestRank || 2000, aufgaben: S.aufgaben, abgewehrt: S.abgewehrt, turniere: S.turniere,
    duelle: S.duelle[0] + S.duelle[1], duellSiege: S.duelle[0], beste: Object.entries(S.beste).map(([cat, label]) => ({ cat, label })),
  };
}
const zielFertig = (z, l) => (z.platz ? z.stand(l) <= z.ziel : z.stand(l) >= z.ziel);
// Die Ziele des laufenden Kapitels: [{ text, fertig, stand }]
export function ziele(c, kap = c.story.kap) {
  const K = KAPITEL[kap], l = lage(c);
  if (!K) return [];
  return K.ziele.map((z) => {
    const fertig = zielFertig(z, l);
    return { text: mitTrainer(c, z.text), fertig, stand: fertig ? '' : z.platz ? `bester Platz bisher: ${z.stand(l)}` : z.ziel > 1 ? `${Math.min(z.ziel, z.stand(l))} von ${z.ziel}` : '' };
  });
}
export const allesGeschafft = (c) => c.story.kap >= KAPITEL.length;

// Ist das Kapitel fertig? Dann gibt es die Belohnung, und das nächste beginnt. Gibt die fertigen Kapitel zurück.
// Geld und Fans werden hier gutgeschrieben, die Erfahrung (xp) trägt career.js ein.
export function pruefen(c) {
  const S = c.story, neu = [];
  while (S.kap < KAPITEL.length && ziele(c).every((z) => z.fertig)) {
    const K = KAPITEL[S.kap];
    c.money += K.lohn.geld;
    S.fans = (S.fans || 0) + (K.lohn.fans || 0);
    S.karten.push({ art: 'ende', kap: S.kap });
    neu.push(K);
    S.kap++;
    if (S.kap < KAPITEL.length) S.karten.push({ art: 'anfang', kap: S.kap });
  }
  return neu;
}
