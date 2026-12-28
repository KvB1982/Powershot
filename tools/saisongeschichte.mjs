// Geschichte und Match-Aufgaben im Saison-Modus prüfen (js/saisongeschichte.js): node tools/saisongeschichte.mjs [laut]
// Künstliche Spieler spielen ganze Jahre. Was in einem Match passiert (Breaks, Gewinnschläge …), kommt aus echten
// Matches Computer gegen Computer mit der künstlichen Steuerung „zielt“ – so sieht man, ob die Sterne zu schaffen sind.
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
const D = await import('../js/data.js');
const TN = await import('../js/tournament.js');
const SE = await import('../js/season.js');
const PS = await import('../js/profisaison.js');
const SG = await import('../js/saisongeschichte.js');
const GS = await import('../js/geschichte.js');
const { Match } = await import('../js/match.js');
const { Spannung, AUFGABEN } = await import('../js/spannung.js');
const laut = process.argv[2] === 'laut';
let fehler = 0;
const pruefe = (ok, text) => { if (!ok) { fehler++; console.log('  FEHLER:', text); } };
const einer = (l) => l[Math.floor(Math.random() * l.length)];

// --- 1. Vorrat an Matches (kurzer Satz bis 3) ---
const vorrat = { true: [], false: [] };
for (let k = 0; k < 120; k++) {
  let m, S;
  const power = k % 2 ? 0.75 : 0.45;
  m = new Match({ players: [D.PLAYERS[20], D.PLAYERS[k % 40]], human: 0, surface: 'hard', difficulty: k % 3 ? 'mittel' : 'schwer', sets: 1, games: 3, mode: 'match', assist: 'voll', controlMode: 'klassik', changeover: false },
    new Proxy({}, { get: (_, was) => (x) => { if (was === 'point') S.punkt(x); } }),
    { begin() {}, peek: () => null, move: () => ({ x: 0, f: 0 }), takeNetz: () => null, takeServe: () => ({ power: 0.6, aim: 0 }), consume: () => ({ type: 'drive', aimMode: 'abs', aim: k % 2 ? (m.P[1].x >= 0 ? -0.75 : 0.75) : 0, power }) });
  S = new Spannung(m.score);
  let t = 0; while (m.score.winner === null && t++ < 600000) m.update(1 / 60);
  vorrat[m.score.winner === 0].push(S.z);
}
pruefe(vorrat.true.length > 10 && vorrat.false.length > 5, 'zu wenige gewonnene oder verlorene Matches im Vorrat');

// --- 2. Ganze Jahre ---
let texte = new Set();
function jahr(s, chance) {
  let wache = 0, runden = 0;
  const S = () => s.profi.story;
  while (!s.over && wache++ < 200) {
    const J = PS.jetzt(s), kap = S().kap;
    pruefe(S().ziele.length === 3 && (s.profi.kw <= SG.KAPITEL[kap].bis), `Kapitel ${kap + 1} passt nicht zur Woche ${s.profi.kw}`);
    for (const z of SG.ziele(s)) { pruefe(z.text && !/[{}]|undefined|NaN/.test(z.text + z.stand), `Text kaputt: ${z.text} ${z.stand}`); texte.add(z.text); }
    let T = null, def;
    if (J.art === 'frei') {
      def = J.turniere.find((k) => PS.darfSpielen(s, k).ok);
      if (def && s.profi.frische > 70 && !s.profi.verletzung && Math.random() < 0.35) T = PS.kleinStart(s, def.id); else { PS.wocheFrei(s, 'pause'); continue; }
    } else { def = J.def; T = PS.turnierStart(s); }
    pruefe(!S().nach, 'Vor einem neuen Turnier redet noch jemand vom alten Match');
    let m;
    while (T.humanId && (m = TN.humanMatch(T))) {
      const opp = m.a === s.playerId ? m.b : m.a;
      const stark = Math.min(1.15, Math.max(0.5, 1 - (T.players[opp].ovr - D.overall(SE.seasonPlayer(s).stats)) / 40)), won = Math.random() < chance * stark;
      const W = GS.aufgabenFuer(s.profi, `${s.year}:${s.profi.kw}:${def.id}:${T.rounds.length}`); GS.aufgabeWaehlen(s.profi, W.liste[1]);
      TN.playRound(T, { winner: won ? s.playerId : opp, score: '3:1', setDiff: 1 });
      const z = einer(vorrat[won]), xp = s.profi.xp + 1000 * s.profi.level, A = AUFGABEN[W.gewaehlt], ok = A.stand(z) >= A.ziel;
      PS.matchGespielt(s, won, opp, T.rounds.length);
      SG.nachMatch(s, { gewonnen: won, gegner: opp, aufgabe: W.gewaehlt, geschafft: ok, zaehler: z, knapp: false });
      pruefe(S().nach.clara && S().nach.aufgabe.geschafft === ok, 'Bruno sagt nichts oder die Aufgabe stimmt nicht');
      runden++;
    }
    TN.simulateRest(T); PS.turnierFertig(s);
  }
  return runden;
}
console.log('Platz  Gewinnchance  Matches  Sterne je Kapitel        zusammen (gebraucht)  Wette gewonnen');
const sieg = {};
for (const platz of [1, 8, 30, 90, 180]) for (const chance of [0.35, 0.6, 0.85]) {
  const N = 6; let matches = 0, summe = 0, wetten = 0; const je = Array(6).fill(0);
  for (let i = 0; i < N; i++) {
    const s = PS.einrichten(SE.newSeason(D.PLAYERS[platz - 1].id));
    pruefe(s.profi.story.kap === 0 && s.profi.story.karten.length === 1 && !s.profi.story.alt, 'neue Saison beginnt mit Kapitel 1');
    if (laut && !i && chance === 0.6) console.log('   ' + SG.ziele(s).map((z) => z.text).join(' | '));
    matches += jahr(s, chance);
    const S = s.profi.story;
    pruefe(S.sterne.length === 6 && S.wette && S.karten.at(-1).art === 'wette', 'Am Jahresende fehlt etwas');
    pruefe(S.karten.length === 13, `13 Karten im Jahr, nicht ${S.karten.length}`);
    for (const K of S.karten) { const t = SG.karte(s, K); pruefe(t.kopf && t.text && !/undefined/.test(JSON.stringify(t)), 'Karte unvollständig'); }
    S.sterne.forEach((n, k) => { je[k] += n / N; }); summe += SG.sterneGesamt(s) / N; if (S.wette === 'gewonnen') wetten++;
    pruefe(JSON.stringify(S).length < 9000, 'Geschichte zu groß im Speicher');
    // Speichern, laden, nächstes Jahr
    SE.saveSeason(s);
    pruefe(JSON.stringify(PS.einrichten(SE.loadSeason()).profi.story) === JSON.stringify(S), 'nach dem Laden ist die Geschichte anders');
    const n = PS.naechsteSaison(s), T = n.profi.story;
    pruefe(T.jahr === s.year + 1 && T.kap === 0 && !T.sterne.length && !T.wette && T.karten.length === 1 && T.gewonnen + T.verloren === 1 && T.aufgaben === S.aufgaben, 'neues Jahr beginnt nicht sauber');
  }
  sieg[platz + ':' + chance] = wetten / N;
  console.log(String(platz).padStart(5), `${chance * 100} %`.padStart(11), (matches / N).toFixed(0).padStart(9), '  ', je.map((n) => n.toFixed(1)).join('  '), `${summe.toFixed(1)} (12)`.padStart(16), `${wetten}/${N}`.padStart(16));
}
if (laut) console.log([...texte].map((t) => '   ' + t).join('\n'));

// --- 3. Spielstand von früher, mitten im Jahr ---
{
  const s = PS.einrichten(SE.newSeason(D.PLAYERS[9].id));
  while (s.profi.kw < 23) { const J = PS.jetzt(s); if (J.art === 'frei') PS.wocheFrei(s, 'pause'); else { TN.simulateRest(PS.turnierStart(s, true)); PS.turnierFertig(s); } }
  delete s.profi.story; SE.saveSeason(s);
  const n = PS.einrichten(SE.loadSeason()), S = n.profi.story;
  pruefe(S.kap === 3 && S.alt && SG.wetteZiel(n) === 6 && S.karten.length === 1, 'alter Spielstand: Kapitel nach der Woche, kleinere Wette');
}
console.log(fehler ? `\n${fehler} Fehler` : '\nAlles in Ordnung.');
process.exit(fehler ? 1 : 0);
