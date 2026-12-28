// Prüft die Steuerung „Stellungsspiel“ (js/stellung.js) ohne Browser: künstliche Finger tippen auf den Platz und halten den Schlag-Knopf.
// Aufruf: node tools/stellung.mjs [Matches je Zeile]
//   1. Rechnung: Ladezone (früh = cross, spät = longline, Rückhand gespiegelt), Knopf-Richtungen, Stellung zum Ball
//   2. Tempo: Zeit von Schlag zu Schlag, Tempo je Schlagart (Vorbild: 1,22 bis 1,35 s, Vorhand etwa 121 km/h)
//   3. Künstliche Spieler auf jeder Stufe: steht = tippt nie und drückt nie, laeuft = tippt nur, spielt = tippt gut und hält den Knopf,
//      daneben = hält den Knopf auch, stellt sich aber schlecht hin
globalThis.window = { addEventListener() {}, removeEventListener() {} };
globalThis.document = { addEventListener() {}, pointerLockElement: null };
globalThis.navigator ??= {};
const stil = () => ({ style: {}, firstElementChild: { style: {} } });
const flaeche = { ...stil(), addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1180, height: 820 }), setPointerCapture() {} };
const { Controls } = await import('../js/controls.js');
const { Match } = await import('../js/match.js');
const { PLAYERS } = await import('../js/data.js');
const ST = await import('../js/stellung.js');

const N = +process.argv[2] || 6;
let fehler = 0;
const pruefe = (name, ok, was = '') => { if (!ok) fehler++; console.log(`  ${ok ? '✓' : '✗ FEHLER'} ${name}${was ? '  (' + was + ')' : ''}`); };
const zufall = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random(); return (s - 2) * 1.2; };
const mittel = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);

console.log('Rechnung:');
const F = ST.fenster(ST.NORMAL);
pruefe('Vorhand: lange gehalten = links (cross), kurz = rechts (longline)', ST.richtung(0.8, F, 1) === -1 && ST.richtung(0.1, F, 1) === 1 && Math.abs(ST.richtung(F.mitte, F, 1)) < 1e-9);
pruefe('Rückhand: genau andersherum', ST.richtung(0.8, F, -1) === 1 && ST.richtung(0.1, F, -1) === -1);
pruefe('cross wird weiter vorn getroffen als longline', ST.vornAus(0.8, F) > ST.vornAus(0.1, F) + 0.3);
pruefe('Knopf-Richtungen', [[0, 0, 'drive'], [0, 1, 'topspin'], [1, 0.2, 'flach'], [0.6, -0.8, 'slice'], [-0.6, -0.8, 'drop'], [-1, 0.2, 'lob']].every(([x, y, t]) => ST.schlagAus(x, y).type === t));
const Q = (o) => ST.qualitaet({ abstand: 0.75, y: 1, seit: 0.4, lauf: 0, volley: false, ...o });
pruefe('gut gestellt = perfekt', Q({}).q > 0.95, Q({}).q.toFixed(2));
for (const [o, wort] of [[{ abstand: 0.15 }, 'Zu nah'], [{ abstand: 1.4 }, 'Zu weit'], [{ y: 0.25 }, 'tief'], [{ seit: 0.05 }, 'Aufprall'], [{ y: 1.95 }, 'hoch']]) pruefe('schlechte Stellung: ' + wort, Q(o).q < 0.7 && Q(o).grund.includes(wort), Q(o).q.toFixed(2));

// Ein künstlicher Spieler: Finger auf dem Platz und auf dem Knopf, mit Schrecksekunde und Ungenauigkeit
function spiele(art, cfg, fx = {}, lang = 3000) {
  const c = new Controls(flaeche, stil());
  c.setMode('stellung'); c.enabled = true;
  c.aufPlatz = (x, y) => ({ x: x / 1000, z: y / 1000 });      // im Test: Bildschirm = Platz in Millimetern
  c.knopfOrt = { x: -1e6, y: -1e6, r: 90 };                     // der Knopf liegt weit weg vom Platz
  const f = (n, id, x, y) => c[{ pointerdown: 'onDown', pointermove: 'onMove', pointerup: 'onUp' }[n]]({ pointerId: id, clientX: x, clientY: y, button: 0, pointerType: 'touch', type: n, preventDefault() {}, timeStamp: 0 });
  const tipp = (p) => { f('pointerdown', 1, p.x * 1000, p.z * 1000); f('pointerup', 1, p.x * 1000, p.z * 1000); };
  const streu = art === 'daneben' ? 1.6 : 0.5;
  let zustand = {}, schlag = null;
  const m = new Match({ human: 0, sets: 1, games: 3, mode: 'match', assist: 'voll', controlMode: 'stellung', changeover: false, surface: 'hard', ...cfg },
    new Proxy({}, { get: (_, k) => (x) => { if (k === 'hit' && x.side === 0 && x.type !== 'serve') { schlag = { ...m.stellErgebnis, wunsch: zustand.wunsch, landet: m.pred.first, hand: m.P[0].stroke }; } if (fx[k]) fx[k](x, schlag); } }), c);
  let t = 0, serveT = 0, ballNr = null, dt = 1 / 60;
  while (m.state !== 'over' && m.score.winner === null && t < lang) {
    if (m.state === 'serveReady' && m.server === 0) {
      serveT += dt;
      if (serveT > 0.8 && !c.knopf) f('pointerdown', 2, -1e6, -1e6);
      if (serveT > 1.4 && c.knopf) { f('pointerup', 2, -1e6, -1e6); serveT = 0; }
    } else serveT = 0;
    if (m.state === 'rally' && m.ball.lastHitter === 1) {
      if (ballNr !== m.pred) { ballNr = m.pred; zustand = { reakt: 0.3 + 0.1 * Math.random(), wunsch: m.P[1].x >= 0 ? -1 : 1, fehlt: zufall() * 0.06 }; if (c.knopf) f('pointerup', 2, -1e6, -1e6); }
      if (art !== 'steht' && !zustand.los && m.sinceHit > zustand.reakt && m.beste) { zustand.los = true; tipp({ x: m.beste.x + zufall() * streu, z: m.beste.z + zufall() * streu }); }
      const s = m.stellInfo();
      if ((art === 'spielt' || art === 'daneben') && !c.knopf && !zustand.gedrueckt && s.bis != null && m.sinceHit > 0.25) {
        // Richtung → wie lange halten? (die Umkehrung von ST.richtung)
        const r = -zustand.wunsch * -s.seite, lang = r < 0 ? s.fenster.mitte - r * (s.fenster.frueh - s.fenster.mitte) : s.fenster.mitte - r * (s.fenster.mitte - s.fenster.spaet);
        if (s.bis <= lang + zustand.fehlt) { zustand.gedrueckt = true; f('pointerdown', 2, -1e6, -1e6); }
      }
    } else if (c.knopf && !(m.state === 'serveReady' && m.server === 0)) f('pointerup', 2, -1e6, -1e6);
    c.update(dt); m.update(dt); t += dt;
  }
  return m;
}

console.log('\nFinger auf Knopf und Platz:');
{
  const c = new Controls(flaeche, stil());
  c.setMode('stellung'); c.enabled = true; c.aufPlatz = (x, y) => ({ x, z: y }); c.knopfOrt = { x: 1000, y: 700, r: 90 };
  const e = (id, x, y, type = '') => ({ pointerId: id, clientX: x, clientY: y, type, preventDefault() {} });
  c.onDown(e(1, 300, 600)); pruefe('Tipp auf den Platz = Laufziel', c.laufZiel && c.laufZiel.x === 300 && !c.knopf);
  c.onDown(e(2, 1010, 690)); pruefe('zweiter Finger auf den Knopf = Topspin, Laufziel bleibt', c.knopfStand().wahl.type === 'drive' && c.laufZiel.x === 300);
  c.onMove(e(1, 340, 600)); pruefe('Finger auf dem Platz ziehen = Laufziel wandert', c.laufZiel.x === 340 && c.knopfStand().wahl.type === 'drive');
  c.onMove(e(2, 1060, 745)); pruefe('Knopf nach rechts unten ziehen = Slice', c.knopfStand().wahl.type === 'slice');
  c.onUp(e(2, 1060, 745)); pruefe('loslassen = kein Schlag-Knopf mehr, kein Aufschlag', !c.knopfStand() && c.takeServe() === null);
  c.lage = 'aufschlag'; c.feldMitte = -2; c.onUp(e(1, 0, 0)); c.onDown(e(1, -3, -5)); c.onDown(e(2, 1000, 700)); c.onMove(e(2, 1000, 620)); c.update(0.8); c.onUp(e(2, 1000, 620));
  const r = c.takeServe(); pruefe('Aufschlag: gezielt, voller Kraftbalken, Kick', r && r.art === 'kick' && r.aim < -0.3 && r.power > 0.98, r && `${r.art} ${r.aim.toFixed(2)} ${r.power.toFixed(2)}`);
}

console.log('\nTraining und andere Beläge laufen durch:');
for (const [name, cfg] of [['Ballmaschine', { mode: 'ballmaschine', balls: 8 }], ['Aufschlag-Training', { mode: 'aufschlag', balls: 6 }], ['Spielzug-Training', { lernen: 'aufschlag1' }], ['Sand', { surface: 'clay' }], ['Rasen, Linkshänder, Laufhilfe aus', { surface: 'grass', assist: 'aus', players: [PLAYERS.find((p) => p.hand === -1), PLAYERS[3]] }]]) {
  let n = 0, knopf = 0;
  try { spiele('spielt', { players: [PLAYERS[0], PLAYERS[3]], difficulty: 'mittel', ...cfg }, { hit(h, s) { if (h.side === 0) { n++; if (s && s.knopf && h.type !== 'serve') knopf++; } } }, 200); pruefe(name, n > 4, `${n} eigene Schläge, ${knopf} mit Knopf`); } catch (e) { pruefe(name, false, e.stack.split('\n').slice(0, 3).join(' ')); }
}

// Flugzeiten: von Grundlinie zu Grundlinie, Spieler wie die Top 10, cross, ohne Streuung. Links die anderen Steuerungen, rechts „Stellungsspiel“.
console.log('\nBallflug je Schlagart und Stärke (Tempo am Schläger, Zeit bis zum Aufprall, Zeit bis zur Grundlinie des Gegners):');
{
  const { predict, COURT } = await import('../js/physics.js');
  const echtZufall = Math.random;
  const flug = (steuerung, type, power) => {
    const m = new Match({ players: [PLAYERS[4], PLAYERS[5]], human: 0, surface: 'hard', difficulty: 'schwer', sets: 1, games: 3, mode: 'match', controlMode: steuerung }, new Proxy({}, { get: () => () => {} }), null);
    const p = m.P[0], from = { x: 1, y: type === 'smash' ? 2.6 : 1, z: type === 'smash' || type === 'volley' ? 3 : COURT.L + 0.5 };
    p.x = 0.3; p.z = from.z; p.stroke = 'fh'; m.sinceHit = 1;
    Math.random = () => 0.5;
    const s = m.buildShot(p, m.humanIntent(p, { type, aimMode: 'abs', aim: -0.5, depth: 0.8, power, committed: true }, false), { from, stretch: 0, volley: type === 'volley', incoming: 20 });
    m.launch(p, from, s, false);
    const f = m.pred, an = f.pts.find((q) => q.z <= -COURT.L);
    Math.random = echtZufall;
    return `${Math.round(s.speed * 3.6)} km/h ${f.first ? f.first.t.toFixed(2) : '–'} s ${an ? an.t.toFixed(2) : '–'} s`;
  };
  for (const type of ['drive', 'flach', 'topspin', 'slice', 'lob', 'drop', 'volley', 'smash']) for (const [wort, power] of [['locker', 0.3], ['mittel', 0.65], ['hart', 1]]) console.log('  ', type.padEnd(8), wort.padEnd(7), flug('touch', type, power).padEnd(26), '→  ', flug('stellung', type, power));
}

console.log('\nTempo und Richtung (Stufe Schwer, künstlicher Spieler „spielt“):');
{
  const zeiten = [], art = {}, seiten = { fh: [], bh: [] }, uhr = { t: 0 };
  let letzte = null, m, geh = [];
  for (let k = 0; k < N; k++) m = spiele('spielt', { players: [PLAYERS[k % 8], PLAYERS[(k * 3 + 9) % 20]], difficulty: 'schwer' }, {
    hit(h, s) {
      (art[h.type] ??= []).push(h.speed * 3.6);
      if (h.side === 0 && s && s.knopf && h.type !== 'serve') { geh.push(s.gehalten); if (s.landet && Math.abs(s.ziel) > 0.4) seiten[s.hand].push(Math.sign(s.landet.x) === Math.sign(s.ziel)); }
    } });
  for (const k in art) console.log('  ', k.padEnd(8), String(art[k].length).padStart(5), 'Schläge, im Schnitt', mittel(art[k]).toFixed(0), 'km/h');
  for (const h of ['fh', 'bh']) pruefe(h === 'fh' ? 'Vorhand landet auf der gewählten Seite' : 'Rückhand landet auf der gewählten Seite', mittel(seiten[h].map(Number)) > 0.85, Math.round(100 * mittel(seiten[h].map(Number))) + ' % von ' + seiten[h].length);
  pruefe('Knopf-Schläge kommen an', geh.length > 20, `${geh.length} Schläge, im Schnitt ${mittel(geh).toFixed(2)} s gehalten`);
}

console.log('\nStufe   Spieler   Siege  Punkte  Ø Schläge  nicht erreicht  Ø Stellung  Knopf   so enden deine Punkte / die des Gegners');
for (const difficulty of ['leicht', 'mittel', 'schwer', 'profi']) for (const art of ['steht', 'laeuft', 'daneben', 'spielt']) {
  let siege = 0, n = 0, rally = 0, weg = 0, knopf = 0, q = []; const pts = [0, 0], wie = [{}, {}];
  for (let k = 0; k < N; k++) {
    const m = spiele(art, { players: [PLAYERS[0], PLAYERS[1 + (k * 3) % 19]], difficulty }, {
      point(p) { n++; rally += p.rally; pts[p.winner]++; wie[p.winner][p.reason] = (wie[p.winner][p.reason] || 0) + 1; },
      message(t) { if (/Nicht erreicht|Zu hoch/.test(t)) weg++; },
      hit(h, s) { if (h.side === 0 && h.type !== 'serve' && s) { q.push(s.q); if (s.knopf) knopf++; } } });
    if (m.score.winner === 0) siege++;
  }
  const kurz = (o) => Object.entries(o).map(([k, v]) => k + ' ' + v).join(', ');
  console.log(difficulty.padEnd(7), art.padEnd(8), `${siege}/${N}`.padStart(6), `${Math.round(100 * pts[0] / n)} %`.padStart(7), (rally / n).toFixed(1).padStart(9), `${Math.round(100 * weg / n)} %`.padStart(13), mittel(q).toFixed(2).padStart(12), `${Math.round(100 * knopf / (q.length || 1))} %`.padStart(8), '  ', kurz(wie[0]), ' / ', kurz(wie[1]));
}
console.log(fehler ? `\n${fehler} Fehler!` : '\nAlles in Ordnung.');
process.exit(fehler ? 1 : 0);
