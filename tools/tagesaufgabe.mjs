// Prüft die Herausforderung des Tages (js/tagesaufgabe.js).
//   node tools/tagesaufgabe.mjs        Kalender, Serie, Abzeichen, Spielstände am Anfang – und künstliche Spieler (wie in kind.mjs) spielen
//                                      jede Platz-Aufgabe: Wie viele Sterne gibt es? (N als zweite Zahl, sonst 12)
//   node tools/tagesaufgabe.mjs liste  zeigt die nächsten 30 Tage
import * as TG from '../js/tagesaufgabe.js';
import { PLAYERS, TOURNAMENTS } from '../js/data.js';
import { MatchScore } from '../js/rules.js';
import { Spannung, AUFGABEN as MA } from '../js/spannung.js';
import { AUFGABEN as TA } from '../js/aufgaben.js';
import { Match } from '../js/match.js';
import { Rekorder } from '../js/rekorder.js';
import { Wiedergabe } from '../js/wiedergabe.js';

let fehler = 0;
const ok = (was, gut, mehr = '') => { if (!gut) fehler++; console.log(`${gut ? 'ok    ' : 'FALSCH'} ${was}${mehr ? ' · ' + mehr : ''}`); };
const spieler = (id) => PLAYERS.find((p) => p.id === id);

if (process.argv[2] === 'liste') {
  const h = TG.nummer(TG.tagVon());
  for (let i = 0; i < 30; i++) { const A = TG.aufgabeVon(TG.tagAus(h + i)); console.log(A.tag, A.bild, A.name.padEnd(24), A.art === 'match' ? `${spieler(A.ich).short} gegen ${spieler(A.gegner).short}` : '', A.art === 'mini' ? '' : A.ort); }
  process.exit(0);
}

// 1. Die Liste ist vollständig
ok('jeder Eintrag vollständig', TG.IDS.every((id) => { const a = TG.LISTE[id]; return a.name && a.bild && a.text && a.sterne.length === 3 && typeof a.stand === 'function' && ['training', 'match', 'mini'].includes(a.art); }), TG.IDS.length + ' Aufgaben');
ok('Mini-Spiele und Match-Aufgaben gibt es wirklich', TG.IDS.every((id) => { const a = TG.LISTE[id]; return (!a.spiel || (TA[a.spiel] && TA[a.spiel].spiel !== 'platz')) && (!a.aufgabe || MA[a.aufgabe]); }));

// 2. Kalender über drei Jahre
const start = TG.nummer('2026-12-28'), zaehl = {}; let doppelt = 0, falsch = 0, selbst = 0;
for (let i = 0; i < 1100; i++) {
  const A = TG.aufgabeVon(TG.tagAus(start + i)), V = TG.aufgabeVon(TG.tagAus(start + i - 1)), B = TG.aufgabeVon(TG.tagAus(start + i));
  zaehl[A.id] = (zaehl[A.id] || 0) + 1;
  if (A.gruppe === V.gruppe) doppelt++;
  if (JSON.stringify(A) !== JSON.stringify(B) || !spieler(A.ich) || !spieler(A.gegner) || !TOURNAMENTS.some((t) => t.id === A.ort)) falsch++;
  if (A.ich === A.gegner) selbst++;
}
ok('gleicher Tag = gleiche Aufgabe, Spieler und Ort gibt es', !falsch);
ok('nie zwei ähnliche Aufgaben hintereinander', !doppelt, doppelt + ' von 1100');
ok('nie gegen sich selbst', !selbst);
const w = Object.values(zaehl); ok('alle Aufgaben etwa gleich oft', w.length === TG.IDS.length && Math.max(...w) - Math.min(...w) <= 2, `${Math.min(...w)} bis ${Math.max(...w)}`);
ok('28.12.2026 ist ein Montag', TG.wochentag(start) === 0);
ok('Sommerzeit: jeder Tag kommt genau einmal', (() => { for (let i = 0; i < 800; i++) { const t = TG.tagAus(start + i); if (TG.nummer(t) !== start + i) return false; } return true; })());

// 3. Serie und Joker. x = gespielt, . = gefehlt; der letzte Buchstabe ist heute
const bau = (muster) => { const s = TG.pruefeStand(null); [...muster].forEach((c, i) => { if (c === 'x') s.tage[TG.tagAus(start + i)] = 1; }); return TG.serie(s, TG.tagAus(start + muster.length - 1)); };
for (const [m, l, was] of [['x', 1, 'erster Tag'], ['.', 0, 'noch nie'], ['xxx', 3, 'drei Tage'], ['xx.', 2, 'heute noch offen'], ['xx.x', 3, 'ein Tag gefehlt, Joker'], ['xx..', 2, 'gestern gefehlt, heute zu retten'],
  ['xx...', 0, 'zwei Tage gefehlt'], ['xx..x', 1, 'neu angefangen'], ['xx.x.x', 1, 'Joker schon weg'], ['xx.xxxxxxx.x', 10, 'Joker nach einer Woche wieder da'], ['xx.x..', 0, 'kein Joker mehr zum Retten']]) {
  const S = bau(m); ok(`Serie ${m.padEnd(13)} = ${l}`, S.laenge === l, was + (S.laenge === l ? '' : `, ist ${S.laenge}`));
}

// 4. Eintragen und Abzeichen
{
  const s = TG.pruefeStand({ tage: { quatsch: 9, '2026-01-01': 7 }, arten: { gibtsnicht: 3 }, beste: 'x' });
  ok('kaputter Spielstand wird sauber', !Object.keys(s.tage).length && !Object.keys(s.arten).length && s.beste === 0);
  const a = TG.eintragen(s, '2026-12-28', 'ziele', 2), b = TG.eintragen(s, '2026-12-28', 'ziele', 1), c = TG.eintragen(s, '2026-12-28', 'ziele', 3);
  ok('der beste Versuch zählt', a.neu === 2 && b.neu === 0 && c.neu === 1 && s.tage['2026-12-28'] === 3);
  ok('Abzeichen kommen genau einmal', a.abzeichen.map((x) => x.id).join() === 't1' && !b.abzeichen.length && c.abzeichen.map((x) => x.id).join() === 'v1');
  for (let i = 1; i < 120; i++) { const A = TG.aufgabeVon(TG.tagAus(start + i)); TG.eintragen(s, A.tag, A.id, 3); }
  ok('nach 120 Tagen sind alle Abzeichen da', TG.abzeichen(s).every((x) => x.da), TG.abzeichen(s).filter((x) => !x.da).map((x) => x.name).join());
  const W = TG.woche(s, '2026-12-30');
  ok('Woche: Mo bis So, heute ist Mittwoch', W.length === 7 && W[2].heute && W[3].spaeter && !W[1].spaeter);
}

// 5. Matches, die mittendrin anfangen
const wichtig = (id) => { const sc = new MatchScore({ sets: 1, games: 3, start: TG.LISTE[id].start }); return { sc, w: sc.wichtigerPunkt() }; };
{ const { w: x, sc } = wichtig('matchball'); ok('15:40 beim 1:2 sind zwei Matchbälle gegen dich', x && x.art === 'match' && x.wer === 1 && x.anzahl === 2 && sc.server === 1); }
{ const { sc } = wichtig('tiebreak'); for (let i = 0; i < 7; i++) sc.pointTo(0); ok('Tiebreak: 7 Punkte gewinnen', sc.winner === 0 && sc.sets[0].join(':') === '4:3'); }
{ const { sc } = wichtig('aufholjagd'); const S = new Spannung(sc); let m = null; for (let i = 0; i < 8; i++) { const r = S.punkt({ winner: 0, reason: 'winner', events: sc.pointTo(0), rally: 3 }); if (r) m = r; } ok('0:2 aufgeholt wird gemeldet', S.z.aufgeholt === 1 && /Aufgeholt/.test(m.text)); }

// 6. Künstliche Spieler: So viele Sterne gibt es auf Mittel
const N = +process.argv[2] || 12;
const steuerung = (art, match) => ({
  begin() {}, peek() { return null; }, move() { return { x: 0, f: 0 }; }, takeNetz() { return null; },
  takeServe() { return { power: 0.6, aim: art === 'zielt' ? (Math.random() < 0.5 ? -0.9 : 0.9) : 0 }; },
  consume() {
    if (art === 'drueckt') return { type: 'drive', aimMode: 'abs', aim: 0, power: 0.45 };
    const m = match(), g = m.mode === 'match' ? m.P[1].x : Math.random() - 0.5;
    return { type: 'drive', aimMode: 'abs', aim: g >= 0 ? -0.75 : 0.75, power: 0.75 };
  },
});
console.log(`\nSterne auf Stufe „Mittel“, je ${N} Versuche (Anzahl mit 0 / 1 / 2 / 3 Sternen, Minuten im Spiel)`);
let wiederFalsch = 0, summe = { drueckt: 0, zielt: 0 }, anz = 0, laengste = 0;
for (const id of TG.IDS.filter((i) => TG.LISTE[i].art !== 'mini')) {
  const A = TG.LISTE[id], zeile = []; anz++;
  for (const art of ['drueckt', 'zielt']) {
    const st = [0, 0, 0, 0]; let zeit = 0;
    for (let k = 0; k < N; k++) {
      const T = TG.aufgabeVon(TG.tagAus(start + k * 5)), rek = new Rekorder({ titel: 'Probe' });
      let m, S = null;
      m = new Match({ players: [spieler(T.ich), spieler(T.gegner)], human: 0, surface: 'hard', difficulty: 'mittel', sets: 1, games: 3, mode: A.modus || 'match', balls: A.baelle, start: A.start, assist: 'voll', controlMode: 'klassik', ohneHilfe: A.art === 'training', rekorder: rek },
        new Proxy({}, { get: (_, key) => (x) => { if (key === 'point' && S) S.punkt(x); } }), steuerung(art, () => m));
      if (A.art === 'match') S = new Spannung(m.score, A.aufgabe);
      let t = 0; while (m.state !== 'over' && m.score.winner === null && t++ < 200000) m.update(1 / 60);
      zeit += t / 3600;
      const r = A.art === 'training' ? { drin: m.training.drin || 0, treffer: m.training.treffer || 0 }
        : { won: m.score.winner === 0, spiele: m.score.sets[0], z: S.z, geschafft: S.geschafft };
      st[A.stand(r)]++;
      // Die Aufnahme muss beim selben Stand anfangen und beim selben Ergebnis ankommen
      if (S) { const w = new Wiedergabe(JSON.parse(JSON.stringify(rek.aufnahme ? rek.aufnahme() : { kopf: rek.kopf, punkte: rek.punkte })), new Proxy({}, { get: () => () => {} })); for (const p of rek.punkte) w.zaehle(p); if (JSON.stringify(w.score.sets) !== JSON.stringify(m.score.sets)) wiederFalsch++; }
    }
    summe[art] += (st[1] + 2 * st[2] + 3 * st[3]) / N; laengste = Math.max(laengste, zeit / N);
    zeile.push(`${art} ${st.join(' / ').padEnd(16)} ${(zeit / N).toFixed(1)} min`);
  }
  console.log('  ' + (A.bild + ' ' + A.name).padEnd(26), zeile.join('   '));
}
ok('die Aufnahme (Punkt des Matches) zählt vom selben Anfang', !wiederFalsch);
ok('wer zielt, bekommt mehr Sterne', summe.zielt > summe.drueckt, `${(summe.zielt / anz).toFixed(1)} statt ${(summe.drueckt / anz).toFixed(1)} im Schnitt`);
ok('keine Aufgabe dauert im Schnitt länger als 10 Minuten', laengste <= 10, `längste ${laengste.toFixed(1)}`);
console.log(fehler ? `\n${fehler} Fehler` : '\nAlles in Ordnung');
process.exit(fehler ? 1 : 0);
