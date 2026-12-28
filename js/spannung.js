// Powershot – Spannung im Match: schaut bei jedem Punkt zu und merkt, wenn etwas Besonderes passiert.
//   - Meldungen wie „Breakball abgewehrt!“ oder „4 Punkte in Folge!“
//   - der Schwung-Streifen auf der Anzeigetafel (wer hat die letzten Punkte gemacht?)
//   - die Aufgabe fürs Match: „Gewinne einen Ballwechsel mit 6 Schlägen“ (AUFGABEN)
//   - der Punkt des Matches: welchen Ballwechsel lohnt es sich noch einmal anzuschauen? (besterPunkt)
// Hier wird nur gezählt. Ball und Spieler werden davon nicht schneller, langsamer oder besser.
// Ohne three.js und ohne andere Dateien, läuft auch in node (tools/geschichte.mjs).

// Zahlen zum Einstellen (alle geschätzt)
export const LANG_AB = 9;             // ab so vielen Schlägen ist ein Ballwechsel „lang“
export const SERIE_AB = 4;            // so viele Punkte hintereinander sind eine Serie
export const STREIFEN = 8;            // so viele Punkte zeigt der Schwung-Streifen
const RUECKSTAND = 2;                 // so viele Spiele muss man zurückliegen, damit der Ausgleich „Aufgeholt!“ heißt

export class Spannung {
  // score = der Spielstand des Matches (MatchScore). Du bist immer Seite 0.
  constructor(score, aufgabe = null) {
    this.score = score;
    this.aufgabe = AUFGABEN[aufgabe] ? aufgabe : null;
    this.geschafft = false;           // Aufgabe geschafft?
    this.letzte = [];                 // wer hat die letzten Punkte gemacht? [0, 0, 1, …]
    this.serie = [0, 0];              // Punkte hintereinander
    this.hinten = Math.max(0, score.games[1] - score.games[0]);     // größter Rückstand in Spielen in diesem Satz, der noch nicht aufgeholt ist
    this.spielPunkte = [...score.points];     // Punkte im laufenden Spiel (für „zu null“)
    this.z = { punkte: 0, winner: 0, asse: 0, laengster: 0, serie: 0, breaks: 0, abgewehrt: 0, matchball: 0, zuNull: 0, spiele: 0, saetze: 0, erstes: false, aufgeholt: 0 };
    this.vorher();
  }

  // Merken, wie es VOR dem nächsten Punkt steht
  vorher() {
    this.wichtig = this.score.wichtigerPunkt();
    this.auf = this.score.server;
    this.tb = this.score.tiebreak;
  }

  // Ein Punkt ist vorbei. info = { winner, reason, events, rally } wie im Match.
  // Gibt höchstens EINE Meldung zurück: { text, art } oder null – sonst wird es zu viel.
  punkt(info) {
    const ich = info.winner === 0, ev = info.events || [], Z = this.z, w = this.wichtig, meldungen = [];
    const sag = (rang, text, art = 'info') => meldungen.push({ rang, text, art });
    this.letzte.push(info.winner);
    if (this.letzte.length > STREIFEN) this.letzte.shift();
    this.serie[info.winner]++;
    this.serie[1 - info.winner] = 0;
    this.spielPunkte[info.winner]++;
    if (ich) {
      Z.punkte++;
      if (info.reason === 'winner') Z.winner++;
      if (info.reason === 'ass') { Z.asse++; Z.winner++; }
      if (info.rally > Z.laengster) Z.laengster = info.rally;
      if (this.serie[0] > Z.serie) Z.serie = this.serie[0];
      // Der Gegner hatte eine große Chance – und du hast sie ihm weggenommen
      if (w && w.wer === 1) {
        if (w.art === 'match') { Z.matchball++; Z.abgewehrt++; sag(9, '😮 Matchball abgewehrt – du bist noch da!', 'wichtig'); }
        else { Z.abgewehrt++; sag(7, w.art === 'satz' ? '🛡️ Satzball abgewehrt!' : '🛡️ Breakball abgewehrt!', 'wichtig'); }
      }
      if (info.rally >= LANG_AB) sag(6, `🎾 Was für ein Ballwechsel! ${info.rally} Schläge`);
      if (this.serie[0] >= SERIE_AB && this.serie[0] % 2 === 0) sag(5, `🔥 ${this.serie[0]} Punkte in Folge!`);
    } else if (this.serie[1] === SERIE_AB + 1) sag(2, '💨 Tief durchatmen. Spiel den nächsten Ball sicher in die Mitte.');
    if (ev.includes('game')) {
      const gewonnen = info.winner === 0;
      if (gewonnen) {
        Z.spiele++;
        if (!this.spielErst) Z.erstes = true;
        if (this.spielPunkte[1] === 0 && !this.tb) { Z.zuNull++; sag(4, '✨ Spiel zu null!'); }
        if (this.auf === 1 && !this.tb) { Z.breaks++; if (!ev.includes('set')) sag(8, '⚡ Break! Du nimmst ihm den Aufschlag ab', 'wichtig'); }
      }
      this.spielErst = true;
      this.spielPunkte = [0, 0];
      if (ev.includes('set')) { if (gewonnen) Z.saetze++; this.hinten = 0; }
      else {
        const d = this.score.games[1] - this.score.games[0];
        if (d > this.hinten) this.hinten = d;
        if (d <= 0) { if (this.hinten >= RUECKSTAND) { Z.aufgeholt++; sag(8.5, '💪 Aufgeholt! Alles wieder offen', 'wichtig'); } this.hinten = 0; }
      }
    }
    // Aufgabe fürs Match geschafft? Das geht vor allem anderen.
    if (this.aufgabe && !this.geschafft && AUFGABEN[this.aufgabe].stand(Z) >= AUFGABEN[this.aufgabe].ziel) {
      this.geschafft = true;
      sag(10, `🎯 Match-Aufgabe geschafft: ${AUFGABEN[this.aufgabe].kurz}`, 'wichtig');
    }
    this.vorher();
    meldungen.sort((a, b) => b.rang - a.rang);
    // Ist das Match vorbei, kommt gleich das Ergebnis – dann nur noch die geschaffte Aufgabe melden
    const m = meldungen[0];
    return m && (!ev.includes('match') || m.rang === 10) ? { text: m.text, art: m.art } : null;
  }

  // Wie weit bist du mit der Aufgabe? „2 von 3“
  stand() {
    const A = AUFGABEN[this.aufgabe];
    return A ? { text: A.text, kurz: A.kurz, stand: Math.min(A.ziel, A.stand(this.z)), ziel: A.ziel, geschafft: this.geschafft } : null;
  }
}

// ---------------------------------------------------------------
// Die Aufgaben fürs Match. Eine neue Aufgabe ist einfach ein neuer Eintrag.
//   stufe = 1 leicht, 2 mittel, 3 schwer (davon hängt der Lohn ab: LOHN)
//   stand(z) = wie weit bist du? (z = die Zähler aus Spannung) · ziel = so viel brauchst du
// ---------------------------------------------------------------
export const LOHN = { 1: 15, 2: 30, 3: 50 };      // Erfahrung für eine geschaffte Aufgabe (ein gewonnenes Match bringt 55 bis 115)
export const AUFGABEN = {
  punkte: { stufe: 1, kurz: '8 Punkte', text: 'Mach mindestens 8 Punkte.', ziel: 8, stand: (z) => z.punkte },
  winner1: { stufe: 1, kurz: '2 Gewinnschläge', text: 'Schlag 2 Gewinnschläge oder Asse.', ziel: 2, stand: (z) => z.winner },
  lang1: { stufe: 1, kurz: 'Ballwechsel mit 5 Schlägen', text: 'Gewinne einen Ballwechsel mit mindestens 5 Schlägen.', ziel: 5, stand: (z) => z.laengster },
  spiel: { stufe: 1, kurz: 'ein Spiel gewinnen', text: 'Gewinne mindestens ein Spiel.', ziel: 1, stand: (z) => z.spiele },
  serie: { stufe: 2, kurz: '4 Punkte in Folge', text: 'Gewinne 4 Punkte hintereinander.', ziel: 4, stand: (z) => z.serie },
  break: { stufe: 2, kurz: 'ein Break', text: 'Nimm deinem Gegner einmal den Aufschlag ab (Break).', ziel: 1, stand: (z) => z.breaks },
  lang2: { stufe: 2, kurz: 'Ballwechsel mit 8 Schlägen', text: 'Gewinne einen Ballwechsel mit mindestens 8 Schlägen.', ziel: 8, stand: (z) => z.laengster },
  erstes: { stufe: 2, kurz: 'das erste Spiel', text: 'Gewinne gleich das erste Spiel des Matches.', ziel: 1, stand: (z) => (z.erstes ? 1 : 0) },
  winner2: { stufe: 2, kurz: '5 Gewinnschläge', text: 'Schlag 5 Gewinnschläge oder Asse.', ziel: 5, stand: (z) => z.winner },
  zunull: { stufe: 3, kurz: 'ein Spiel zu null', text: 'Gewinne ein Spiel zu null – der Gegner macht darin keinen Punkt.', ziel: 1, stand: (z) => z.zuNull },
  serie2: { stufe: 3, kurz: '7 Punkte in Folge', text: 'Gewinne 7 Punkte hintereinander.', ziel: 7, stand: (z) => z.serie },
  break2: { stufe: 3, kurz: 'zwei Breaks', text: 'Nimm deinem Gegner zweimal den Aufschlag ab.', ziel: 2, stand: (z) => z.breaks },
  lang3: { stufe: 3, kurz: 'Ballwechsel mit 12 Schlägen', text: 'Gewinne einen Ballwechsel mit mindestens 12 Schlägen.', ziel: 12, stand: (z) => z.laengster },
};
// Drei Aufgaben zur Auswahl: eine leichte, eine mittlere, eine schwere. zufall() liefert eine Zahl von 0 bis 1.
export function auswahl(zufall = Math.random, nicht = []) {
  return [1, 2, 3].map((s) => {
    const alle = Object.keys(AUFGABEN).filter((k) => AUFGABEN[k].stufe === s), neu = alle.filter((k) => !nicht.includes(k));
    const l = neu.length ? neu : alle;
    return l[Math.min(l.length - 1, Math.floor(zufall() * l.length))];
  });
}

// ---------------------------------------------------------------
// Der Punkt des Matches: Aus der Aufnahme (js/rekorder.js) den Ballwechsel heraussuchen, der am meisten Spaß macht.
// Gibt die Nummer in der Liste zurück (0 = der erste Punkt) oder -1, wenn es nichts zu zeigen gibt.
// ---------------------------------------------------------------
export function besterPunkt(aufnahme) {
  let best = -1, wert = 0;
  (aufnahme.punkte || []).forEach((p, i) => {
    const e = p.ende;
    if (!e || e.sieger == null || !e.schlaege) return;
    let w = Math.min(e.schlaege, 16);                                                   // lange Ballwechsel sind schön …
    if (e.sieger === 0) w += 5;                                                         // … deine eigenen Punkte noch schöner
    if (e.grund === 'winner') w += 4; else if (e.grund === 'ass') w += 3;
    else if (e.grund === 'doppelfehler') return;                                        // das will keiner noch einmal sehen
    if (p.wichtig) w += { break: 3, satz: 5, match: 7 }[p.wichtig.art] || 0;
    if (w > wert) { wert = w; best = i; }
  });
  return best;
}
