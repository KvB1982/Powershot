// „Fehler verstehen“ prüfen (js/fehler.js): Stimmt der Grund, den das Spiel nach einem verlorenen Punkt nennt?
// 1. Texte vollständig  2. Rechnung an ausgedachten Schlägen  3. künstliche Spieler, von denen wir wissen, was sie falsch machen
// Aufruf: node tools/fehler.mjs [Matches je Spieler]
import { Match } from '../js/match.js';
import { PLAYERS } from '../js/data.js';
import { Rekorder } from '../js/rekorder.js';
import { URSACHEN, ursache, schlagGrund, auswerten } from '../js/fehler.js';
let fehler = 0;
const pruefe = (ok, text) => { if (!ok) { fehler++; console.log('  FEHLER:', text); } };
const N = +process.argv[2] || 6, feld = { W: 4.115, L: 11.885 };

for (const [id, u] of Object.entries(URSACHEN)) {
  pruefe(u.kurz && u.name && u.bild && typeof u.eigen === 'boolean', `${id}: Eintrag unvollständig`);
  pruefe(!u.eigen === !u.tipp, `${id}: Tipp gibt es genau dann, wenn man selbst etwas ändern kann`);
  pruefe(u.kurz.length <= 62, `${id}: Satz zu lang zum schnellen Lesen (${u.kurz.length})`);
}

const S = (o) => ({ x: 0, d: 9, kraft: 0.5, streck: 0, muede: 0, q: null, grund: '', druck: 0, nerven: 0, ...o });
for (const [s, fehl, soll] of [
  [S({ x: 3.6 }), 'breit', 'linie'], [S({ x: -3.6 }), 'breit', 'linie'], [S({ x: 3.6 }), 'netz', 'pech'], [S({ d: 11 }), 'lang', 'lang'],
  [S({ d: 11, kraft: 0.9 }), 'lang', 'hart'], [S({ kraft: 0.9 }), 'netz', 'hart'], [S({ streck: 0.8, kraft: 0.9 }), 'netz', 'gestreckt'],
  [S({ q: 0.4, grund: 'Zu nah am Körper', kraft: 1 }), 'lang', 'stellung'], [S({ q: 0.9 }), 'netz', 'pech'], [S({ muede: 0.8 }), 'netz', 'muede'],
  [S({ nerven: 0.2 }), 'netz', 'nerven'], [S({ druck: 0.8 }), 'breit', 'druck'], [S({}), 'breit', 'pech'],
]) pruefe(schlagGrund(s, fehl, feld) === soll, `Schlag ${JSON.stringify(s)} ${fehl}: ${schlagGrund(s, fehl, feld)} statt ${soll}`);
for (const [f, soll] of [
  [{ reason: 'doppelfehler' }, 'doppel'], [{ reason: 'ass' }, 'stark'], [{ reason: 'winner', chance: true }, 'chance'], [{ reason: 'winner', fehlte: 2 }, 'weg'],
  [{ reason: 'winner', verpasst: 'zu_frueh', chance: true }, 'zu_frueh'], [{ reason: 'winner', verpasst: 'keine_eingabe' }, 'kein_schlag'], [{ reason: 'aus', hilfe: true }, 'hilfe'],
]) pruefe(ursache({ fehl: null, schlag: null, verpasst: null, fehlte: 0, feld, ...f }) === soll, `Punkt ${JSON.stringify(f)}: nicht ${soll}`);
const a = auswerten(['pech', 'pech', 'pech', 'hart', 'hart', 'linie']);
pruefe(a.zeilen[0].id === 'pech' && a.tipp.id === 'hart', 'Auswertung: Der Tipp gehört zum häufigsten Grund, an dem man etwas ändern kann');
pruefe(auswerten(['hart']).tipp === null && auswerten([]).zeilen.length === 0, 'Auswertung: ein einzelner Fehler gibt noch keinen Tipp');

// Künstliche Spieler: soll = dieser Grund muss unter den eigenen Gründen vorn liegen
const spieler = {
  schlaeft: { soll: 'kein_schlag', schlag: () => null },
  haut_drauf: { soll: 'hart', schlag: () => ({ type: 'flach', aimMode: 'abs', aim: 0, power: 1 }) },
  an_die_linie: { soll: 'linie', schlag: () => ({ type: 'drive', aimMode: 'abs', aim: 0.97, power: 0.55 }) },
  sicher: { soll: null, schlag: () => ({ type: 'drive', aimMode: 'abs', aim: 0, power: 0.45 }) },
};
console.log('Spieler        verlorene Punkte und ihre Gründe');
for (const [name, sp] of Object.entries(spieler)) {
  const alle = []; let verloren = 0;
  for (let k = 0; k < N; k++) {
    const players = [PLAYERS[20], PLAYERS[30 + k]];
    const cfg = { players, human: 0, surface: 'hard', difficulty: 'mittel', sets: 1, games: 3, mode: 'match', assist: 'voll', controlMode: 'klassik', changeover: false };
    cfg.rekorder = new Rekorder({ namen: players.map((p) => p.name) });
    const m = new Match(cfg, new Proxy({}, { get: (_, was) => (x) => {
      if (was !== 'point' || x.winner !== 1) { if (was === 'point') pruefe(!x.grund, 'gewonnener Punkt hat einen Grund'); return; }
      verloren++; alle.push(x.grund); pruefe(URSACHEN[x.grund], `Grund „${x.grund}“ gibt es nicht`);
    } }), { begin() {}, peek: () => null, move: () => ({ x: 0, f: 0 }), takeNetz: () => null, takeServe: () => ({ power: 0.6, aim: 0 }), consume: sp.schlag });
    let t = 0; while (m.score.winner === null && t++ < 600000) m.update(1 / 60);
    pruefe(m.score.winner !== null, 'Match kam nicht zum Ende');
  }
  const { zeilen, tipp } = auswerten(alle);
  pruefe(alle.length === verloren, 'nicht jeder verlorene Punkt hat einen Grund');
  if (sp.soll) pruefe((zeilen.find((z) => z.eigen && !['chance', 'gestreckt', 'doppel'].includes(z.id)) || {}).id === sp.soll, `${name}: „${sp.soll}“ sollte vorn liegen`);
  console.log(name.padEnd(14), zeilen.map((z) => `${z.id} ${z.n}`).join(', '), tipp ? ` → Tipp: ${tipp.id}` : '');
}
console.log(fehler ? `\n${fehler} Fehler` : '\nAlles in Ordnung.');
process.exit(fehler ? 1 : 0);
