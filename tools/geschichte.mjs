// Powershot – prüft die Geschichte der Karriere (js/geschichte.js) und die Spannung im Match (js/spannung.js), ohne Grafik.
//   node tools/geschichte.mjs            alles prüfen
//   node tools/geschichte.mjs laut       dazu den Verlauf jeder Karriere zeigen
// Gespielt wird dabei nicht: Ob du ein Match gewinnst, entscheidet eine feste Gewinnchance. So sieht man das Tempo der
// Geschichte: Wann ist welches Kapitel geschafft, wie oft trifft man den Rivalen?
const speicher = new Map();
globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, String(v)), removeItem: (k) => speicher.delete(k) };
const CA = await import('../js/career.js');
const GS = await import('../js/geschichte.js');
const TN = await import('../js/tournament.js');
const D = await import('../js/data.js');
const { MatchScore } = await import('../js/rules.js');
const { Spannung, AUFGABEN, LOHN, auswahl, besterPunkt } = await import('../js/spannung.js');
const laut = process.argv.includes('laut');
let fehler = 0;
const pruefe = (ok, was) => { if (!ok) { fehler++; console.log('  FEHLER: ' + was); } };

// --- 1. Zählen im Match: Punkte von Hand vorgeben und nachschauen, was gemeldet wird ---
function spiele(folge, aufgabe, opt = { sets: 1, games: 3, firstServer: 0 }) {
  const sc = new MatchScore(opt), S = new Spannung(sc, aufgabe), l = [];
  for (const [w, reason = 'aus', rally = 3] of folge) {
    if (sc.winner !== null) break;
    const events = sc.pointTo(w), m = S.punkt({ winner: w, reason, events, rally });
    l.push(m ? m.text : '');
  }
  return { S, l, sc };
}
const P = (w, n, ...rest) => Array.from({ length: n }, () => [w, ...rest]);
{
  let r = spiele(P(0, 4));
  pruefe(r.S.z.zuNull === 1 && r.S.z.erstes && r.S.z.spiele === 1 && r.S.z.serie === 4, 'Spiel zu null gezählt');
  r = spiele([...P(1, 3), [0]]);                       // 0:40, du schlägst auf: Breakball abgewehrt
  pruefe(r.S.z.abgewehrt === 1 && /Breakball/.test(r.l[3]), 'Breakball abgewehrt');
  r = spiele([...P(1, 4), ...P(0, 4)]);                // erst Break für ihn, dann sofort zurück
  pruefe(r.S.z.breaks === 1 && /Break!/.test(r.l[7]), 'Break gemeldet');
  r = spiele([...P(1, 8), ...P(0, 8)]);                // 0:2 → 2:2
  pruefe(r.S.z.aufgeholt === 1 && r.l.some((t) => /Aufgeholt/.test(t)), 'Aufgeholt gemeldet');
  r = spiele([...P(1, 11), [0], [0], [0]]);            // 0:2 und 40:0 für ihn: Matchbälle abgewehrt
  pruefe(r.S.z.matchball === 3, 'Matchbälle abgewehrt: ' + r.S.z.matchball);
  r = spiele([[0, 'winner', 12]], 'lang2');
  pruefe(r.S.geschafft && /Match-Aufgabe/.test(r.l[0]) && r.S.stand().stand === 8, 'Aufgabe langer Ballwechsel');
  r = spiele([[1, 'winner', 12]], 'lang2');
  pruefe(!r.S.geschafft, 'verlorener Ballwechsel zählt nicht');
  for (const id of Object.keys(AUFGABEN)) {
    const A = AUFGABEN[id];
    pruefe(A.text && A.kurz && LOHN[A.stufe] && A.ziel > 0, 'Aufgabe vollständig: ' + id);
    // Wer in einem kurzen Match alles gewinnt (jeden Punkt mit einem Gewinnschlag nach 13 Schlägen), muss jede Aufgabe schaffen können
    const x = spiele(P(0, 40, 'winner', 13), id, { sets: 1, games: 4, firstServer: 0 });
    pruefe(x.S.geschafft, 'Aufgabe ist schaffbar: ' + id);
  }
  for (let i = 0; i < 200; i++) { const a = auswahl(); pruefe(a.map((k) => AUFGABEN[k].stufe).join('') === '123', 'Auswahl leicht, mittel, schwer'); }
  const pk = (sieger, grund, schlaege, w) => ({ ende: { sieger, grund, schlaege }, wichtig: w ? { art: w, wer: 0 } : null });
  pruefe(besterPunkt({ punkte: [pk(1, 'aus', 3), pk(0, 'winner', 9), pk(1, 'winner', 6)] }) === 1, 'Punkt des Matches');
  pruefe(besterPunkt({ punkte: [] }) === -1 && besterPunkt({ punkte: [pk(1, 'doppelfehler', 1)] }) === -1, 'kein Punkt des Matches');
  console.log('Spannung im Match: geprüft');
}

// --- 2. Karrieren durchspielen ---
const OFFEN = [];
for (const chance of [0.5, 0.6, 0.7, 0.8]) for (let lauf = 0; lauf < 2; lauf++) {
  const c = CA.newCareer({ name: 'Test', country: 'GER', look: {} });
  const verlauf = [], S = c.story;
  let matches = 0, erstesDuell = 0, dabei = 0, turniere = 0;
  pruefe(S.karten.length === 1 && S.kap === 0, 'Neue Karriere beginnt mit Kapitel 1');
  c.money = 1e6;          // ums Geld geht es hier nicht
  for (let w = 0; w < 104; w++) {
    while (c.skillPoints > 0) { const k = Object.keys(c.skills).sort((a, b) => c.skills[a] - c.skills[b]).find((x) => CA.raiseSkill(c, x)); if (!k) break; }
    if (c.verletzung) { CA.wocheOhneTurnier(c, 'reha'); continue; }
    const darf = CA.angebot(c).filter((a) => a.zugang.ok && !CA.fehltFuer(c, a.def).some((f) => f.muss));
    const T = darf.length && c.frische > 45 ? CA.startTournament(c, darf[darf.length - 1].def.id) : null;
    if (!T) { CA.wocheOhneTurnier(c, 'pause'); continue; }
    turniere++;
    const def = D.tournamentById(T.defId);
    if (T.players[S.rivale]) dabei++;
    // Die Auslosung darf niemanden verlieren oder doppelt haben
    const alle = T.rounds[0].flatMap((m) => [m.a, m.b]).filter(Boolean);
    pruefe(new Set(alle).size === alle.length, 'Auslosung ohne doppelte Spieler: ' + def.id);
    if (def.cat !== 'F') pruefe(alle.length === Object.keys(T.players).length, `Auslosung vollständig: ${def.id} ${alle.length}`);
    let m;
    while ((m = TN.humanMatch(T))) {
      const opp = m.a === 'me' ? m.b : m.a, won = Math.random() < chance, runde = T.rounds.length;
      const W = GS.aufgabenFuer(c, `${def.id}:${runde}`);
      pruefe(W.liste.length === 3 && GS.aufgabenFuer(c, `${def.id}:${runde}`) === W, 'Aufgaben bleiben für ein Match gleich');
      GS.aufgabeWaehlen(c, W.liste[1]);
      TN.playRound(T, { winner: won ? 'me' : opp, score: '3:1', setDiff: 1 });
      CA.matchGespielt(c, won, runde);
      CA.geschichteNachMatch(c, { gewonnen: won, gegner: opp, aufgabe: W.gewaehlt, geschafft: Math.random() < 0.45, zaehler: { abgewehrt: Math.random() < 0.4 ? 1 : 0 } });
      matches++;
      if (GS.istRivale(c, opp) && !erstesDuell) erstesDuell = matches;
      pruefe(S.nach && S.nach.clara, 'Clara sagt etwas');
    }
    const s = CA.finishTournament(c);
    for (const K of s.kapitel) verlauf.push(`Woche ${w + 1}: „${K.name}“ geschafft (Platz ${s.rank}, ${matches} Matches)`);
  }
  const R = GS.rivale(c), d = S.duelle;
  pruefe(Math.abs(D.overall(R.stats) - D.overall(c.skills)) <= 6 || D.overall(R.stats) > D.overall(c.skills), 'Rivale ist etwa so stark wie du');
  console.log(`Gewinnchance ${chance * 100} %: nach 2 Jahren Platz ${CA.myRank(c)}, ${matches} Matches, Kapitel ${S.kap + 1} von ${GS.KAPITEL.length} · Rivale ${R.name} (Platz ${CA.ranking(c).find((p) => p.id === R.id).rank}, Stärke ${D.overall(R.stats)}, du ${D.overall(c.skills)}) · bei ${dabei} von ${turniere} Turnieren dabei, ${d[0] + d[1]} Duelle (${d[0]}:${d[1]}), das erste nach ${erstesDuell || '–'} Matches`);
  if (laut) { verlauf.forEach((t) => console.log('   ' + t)); S.zeitung.slice(0, 5).forEach((z) => console.log(`   📰 ${z.kopf} – ${z.text}`)); console.log('   offen: ' + GS.ziele(c).map((z) => `${z.fertig ? '✓' : '○'} ${z.text} ${z.stand}`).join(' | ')); }
  OFFEN.push(S.kap);
  // Speichern und neu laden: Die Geschichte bleibt dieselbe
  CA.saveCareer(c);
  const n = CA.loadCareer();
  pruefe(JSON.stringify(n.story) === JSON.stringify(c.story), 'Geschichte bleibt nach dem Laden gleich');
  pruefe(JSON.stringify(c.story).length < 12000, 'Geschichte bleibt klein im Speicher');
}

// --- 3. Alte Spielstände ohne Geschichte ---
{
  const c = CA.newCareer({ name: 'Alt', country: 'AUT', look: {} });
  delete c.story; c.bestRank = 95; c.siege = 120; c.titles = 6;
  c.history = [{ season: 2027, w: 3, cat: 'CH', label: 'W' }, { season: 2027, w: 5, cat: 'LIGA', label: 'W' }];
  CA.saveCareer(c);
  const n = CA.loadCareer();
  pruefe(n.story.kap === 4 && n.story.beste.CH === 'W' && !n.story.beste.LIGA, `Alter Spielstand auf Platz 95 beginnt bei Kapitel 5 (ist ${n.story.kap + 1})`);
  pruefe(n.story.karten.length === 1, 'nur eine Karte zum Anfang');
}
console.log(fehler ? `${fehler} Fehler` : 'Alles in Ordnung.');
process.exit(fehler ? 1 : 0);
