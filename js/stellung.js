// Powershot – die Steuerung „Stellungsspiel“ (für das iPad, seit 28.12.2026, zum Ausprobieren).
// Hier wird gerechnet, gezeichnet wird woanders (js/schlagknopf.js und js/game3d.js). Ohne three.js, in node testbar.
//
// Die Idee:
//   1. Du TIPPST auf den Platz – dorthin rennt deine Figur. Nur gut hingestellt trifft man gut.
//   2. Den normalen Grundschlag macht die Figur von allein, wenn sie an den Ball kommt. Der ist sicher, aber harmlos.
//   3. HÄLTST du den Schlag-Knopf bis zum Treffen, wird daraus ein richtiger Schlag. Wie lange du hältst, bestimmt die Richtung:
//
//        früh gedrückt (lange gehalten)  = Ball wird weit vor dem Körper getroffen  = cross (quer über den Platz)
//        spät gedrückt (kurz gehalten)   = Ball wird neben dem Körper getroffen     = longline (die Linie entlang)
//
//      Deshalb fängt die Ladezone immer bei longline an und wandert nach cross, solange du hältst:
//      bei der Vorhand von rechts nach links, bei der Rückhand von links nach rechts (beim Linkshänder andersherum).
//   4. Den Knopf kannst du wie einen Joystick ziehen: Die Richtung wählt die Schlagart.
//
// Alle Zahlen sind geschätzt, wenn nichts anderes dabeisteht. Du kannst sie ändern und ausprobieren!

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------
// Tempo wie im echten Tennis – gilt nur in dieser Steuerung, für beide Spieler
// ---------------------------------------------------------------
// Vorbilder aus Messungen bei den Profis:
//   Vorhand im Schnitt etwa 121 km/h mit 2700 Umdrehungen pro Minute (ATP-Messwerte 2023),
//   von Schlag zu Schlag 1,22 s (Australian Open), 1,27 s (Wimbledon) und 1,35 s (Paris).
// Die anderen Steuerungen spielen mit Absicht schneller: dort sind es nur etwa 1,06 s.
// tempo = [schwacher Spieler, sehr starker Spieler] in Metern pro Sekunde, wie in js/schlaege.js.
export const ECHT = {
  schlag: {
    drive: { tempo: [27, 40] },
    flach: { tempo: [32, 47] },
    topspin: { tempo: [22, 34] },
    slice: { tempo: [19, 26] },
    volley: { tempo: [17, 27] },
    smash: { tempo: [34, 46] },
  },
  aufschlag: [40, 58],          // schnellster gerader Aufschlag in m/s (58 m/s = 209 km/h)
  aufschlagArt: { kick: 0.86 }, // der Kick-Aufschlag ist bei den Profis schneller als sonst im Spiel
  lauf: [5.0, 6.9],             // Lauftempo in m/s: wenig und viel Beinarbeit
  antritt: [7.5, 12],           // so schnell kommt man auf Tempo (m/s pro Sekunde) – deutlich träger als sonst im Spiel
  grund: 2.2,                   // so weit (Meter) hinter der Grundlinie wartet man auf den Ball
  grundSand: 2.9,               // auf Sand springt der Ball höher ab, da steht man weiter hinten
};

// ---------------------------------------------------------------
// Stellung zum Ball
// ---------------------------------------------------------------
export const ABSTAND = 0.75;        // so weit (Meter) neben dem Körper trifft man am besten
const VORN_CROSS = 0.55;            // cross: Ball so weit vor dem Körper treffen
const VORN_LINIE = 0.10;            // longline: fast neben dem Körper
export const VORN = 0.35;           // ohne Knopf: dazwischen
export const HILFE = { voll: 0.7, seitlich: 0.35, aus: 0 };   // so viele Meter korrigiert die Figur deine Stelle von allein (Laufhilfe)

export const OHNE_TIPP = 0.3;       // wer gar nicht tippt, bekommt nur diese kleine Hilfe – hinstellen musst du dich selbst

// Wie gut stehst du zum Ball? Gibt q (0 = schlimm, 1 = perfekt) und den größten Fehler als Text zurück.
//   abstand = Meter zwischen Körper und Ball (seitlich) · y = Höhe des Balls · seit = Sekunden seit dem Aufprall
//   lauf = wie schnell du gerade rennst (0 bis 1) · volley = Ball kommt aus der Luft · reich = so weit reicht der Schläger
export function qualitaet({ abstand, y, seit, lauf, volley, reich = 1.4 }) {
  const teile = [];
  const a = Math.abs(abstand);
  if (a < ABSTAND) teile.push([lerp(0.3, 1, clamp((a - 0.15) / 0.4, 0, 1)), 'Zu nah am Körper']);
  else teile.push([lerp(1, 0.35, clamp((a - 0.95) / Math.max(0.1, reich - 0.95), 0, 1)), 'Zu weit weg vom Ball']);
  if (y <= 2.05) {
    if (y < 0.75) teile.push([lerp(0.45, 1, clamp((y - 0.2) / 0.55, 0, 1)), 'Ball zu tief']);
    else teile.push([lerp(1, 0.6, clamp((y - 1.4) / 0.6, 0, 1)), 'Ball zu hoch']);
  }
  // Direkt nach dem Aufprall schießt der Ball nach oben – da ist er am schwersten zu treffen.
  if (!volley) teile.push([lerp(0.45, 1, clamp((seit - 0.05) / 0.17, 0, 1)), 'Zu dicht am Aufprall']);
  teile.push([1 - 0.4 * clamp((lauf - 0.25) / 0.75, 0, 1), 'Im Rennen geschlagen']);
  let q = 1, schlimm = 1, grund = '';
  for (const [w, text] of teile) { q *= w; if (w < schlimm) { schlimm = w; grund = text; } }
  return { q, grund: q < 0.72 ? grund : '' };
}
// So wirkt die Stellung auf den Schlag: Streuung, Tempo und Netzfehler werden mit diesen Zahlen malgenommen.
export const wirkung = (q) => ({ streu: lerp(2.2, 0.7, q), tempo: lerp(0.74, 1, q), netz: lerp(2.2, 0.7, q) });
export const note = (q) => (q > 0.85 ? 'Perfekt' : q > 0.65 ? 'Gut' : q > 0.42 ? 'Wackelig' : 'Schlecht');

// Wo und wann trifft ein Spieler den Ball, wenn er nach "ziel" rennt?
//   pred = vorhergesagte Flugbahn (predict in physics.js) · p = Spieler aus match.js · jetzt = Sekunden seit dem Schlag des Gegners
// Gibt null zurück, wenn der Ball vorher zweimal aufkommt und zu weit weg ist.
export function treffen(pred, p, ziel, jetzt, vorn = VORN, reich = 1.4) {
  const dx = ziel.x - p.x, dz = ziel.z - p.z, weg = Math.hypot(dx, dz);
  const tempo = weg > 0.05 ? clamp((p.vx * dx + p.vz * dz) / weg, 0, p.maxSpeed) : 0;       // so schnell läuft er schon in diese Richtung
  const anlauf = (p.maxSpeed - tempo) ** 2 / (2 * p.accel);                                  // so viele Meter kostet das Beschleunigen
  let vorher = null;
  const bau = (s, x, z, rest) => {
    const u = (s.x - x) * p.dz * p.hand;                    // seitlich: + = Vorhand-Seite, − = Rückhand-Seite
    return { x: s.x, y: s.y, z: s.z, t: s.t, b: s.b, px: x, pz: z, u, dist: Math.hypot(s.x - x, s.z - z),
      seit: pred.first ? s.t - pred.first.t : 0, lauf: rest > 0.15 ? 1 : 0, rest };
  };
  for (const s of pred.pts) {
    if (s.t < jetzt + 0.01) continue;
    const geschafft = weg < 0.05 ? weg : clamp((s.t - jetzt) * p.maxSpeed * 0.96 - anlauf * Math.min(1, (s.t - jetzt) * 3), 0, weg);
    const k = weg < 0.05 ? 1 : geschafft / weg;
    const x = p.x + dx * k, z = p.z + dz * k;
    if (s.b >= 2) return vorher && vorher.dist <= reich ? vorher : null;
    vorher = bau(s, x, z, weg - geschafft);
    if ((s.z - z) * p.dz >= -vorn) return vorher;
  }
  return null;
}
const guete = (tr, reich) => (!tr ? 0 : tr.dist > reich + 0.05 ? 0.02 / tr.dist
  : qualitaet({ abstand: tr.u, y: tr.y, seit: tr.seit, lauf: tr.lauf, volley: tr.b === 0, reich }).q);

// Kleine Hilfe: Steht dein Tipp nur ein bisschen daneben, rückt die Figur die letzten Schritte selbst zurecht (höchstens "hilfe" Meter).
export function zurechtruecken(pred, p, ziel, jetzt, hilfe, vorn, reich, grenzeZ) {
  let best = null;
  for (const k of hilfe > 0 ? [0, -0.5, 0.5, -1, 1] : [0]) {
    const z = p.dz * clamp((ziel.z + k * hilfe) * p.dz, 0.9, grenzeZ);
    let versuch = { x: ziel.x, z }, tr = treffen(pred, p, versuch, jetzt, vorn, reich);
    if (tr && hilfe > 0) {
      // Auf welcher Seite kommt der Ball vorbei? Zur Vorhand oder zur Rückhand – dorthin, wo weniger zu rücken ist.
      const u = (tr.x - ziel.x) * p.dz * p.hand, seite = u >= -0.1 ? 1 : -1;
      const besser = tr.x - seite * ABSTAND * p.dz * p.hand;
      versuch = { x: ziel.x + clamp(besser - ziel.x, -hilfe, hilfe), z };
      tr = treffen(pred, p, versuch, jetzt, vorn, reich);
    }
    const g = guete(tr, reich) - Math.abs(k) * 0.03;
    if (!best || g > best.g) best = { ziel: versuch, tr, g };
  }
  return best;
}

// Die beste Stelle für diesen Ball (für den hellen Kreis „hier stehst du gut“). Kurze Wege sind besser als lange.
export function besteStelle(pred, p, jetzt, reich, grund) {
  let best = null;
  for (let d = 1.5; d <= grund + 4.5; d += 0.5) {
    const erst = treffen(pred, { ...p, maxSpeed: 99, accel: 9999, vx: 0, vz: 0, dz: p.dz, hand: p.hand, x: p.x, z: p.z }, { x: p.x, z: p.dz * d }, jetzt, VORN, 99);
    if (!erst || (erst.b === 0 && d > 6)) continue;
    for (const seite of [1, -1]) {
      const ziel = { x: clamp(erst.x - seite * ABSTAND * p.dz * p.hand, -8, 8), z: p.dz * d };
      const tr = treffen(pred, p, ziel, jetzt, VORN, reich);
      const g = guete(tr, reich) - 0.035 * Math.hypot(ziel.x - p.x, ziel.z - p.z);
      if (!best || g > best.g) best = { ...ziel, g, tr };
    }
  }
  return best;
}

// ---------------------------------------------------------------
// Der Schlag-Knopf: Wie lange gehalten = wohin
// ---------------------------------------------------------------
// Bei einem normalen Ballwechsel (1,3 s von Schlag zu Schlag) gilt:
//
//   Knopf gedrückt  0,70 s vor dem Treffen   0,45 s vorher   0,20 s vorher
//                     ganz cross  ──────────── Mitte ──────────── ganz longline
//
// Kommt der Ball schneller (Aufschlag!), bleibt weniger Zeit zum Ausholen – dann werden alle Zeiten kürzer.
export const NORMAL = 1.3;
export function fenster(zeit) {
  const k = clamp(zeit / NORMAL, 0.5, 1.2);
  return { frueh: 0.70 * k, mitte: 0.45 * k, spaet: 0.20 * k };
}
// −1 = ganz links, +1 = ganz rechts. seite: +1 = Ball rechts von dir, −1 = Ball links von dir
export function richtung(gehalten, f, seite) {
  const g = gehalten >= f.mitte ? -clamp((gehalten - f.mitte) / (f.frueh - f.mitte), 0, 1) : clamp((f.mitte - gehalten) / (f.mitte - f.spaet), 0, 1);
  return g * (seite < 0 ? -1 : 1);
}
// Wie weit vor dem Körper wird getroffen? Lange gehalten = weit vorn.
export const vornAus = (gehalten, f) => lerp(VORN_LINIE, VORN_CROSS, (1 - richtung(gehalten, f, 1)) / 2);
// Wer rechtzeitig ausholt, schlägt härter und genauer
export const haerte = (gehalten, f) => clamp(0.55 + 0.35 * gehalten / f.mitte, 0.55, 0.92);
export const vorbereitung = (gehalten, f) => lerp(1.3, 0.85, clamp(gehalten / f.frueh, 0, 1));
export const LOSLASSEN = 0.12;      // so kurz vor dem Treffen (Sekunden) darf man schon loslassen

// Der Knopf als Joystick: fünf Richtungen und die Mitte. winkel in Grad (0 = rechts, 90 = oben)
export const RICHTUNGEN = [
  { type: 'topspin', winkel: 90, name: 'Hoher Topspin', kurz: 'Hoch', depth: 0.8, art: 'kick', artName: 'Kick' },
  { type: 'flach', winkel: 18, name: 'Gerader Schuss', kurz: 'Schuss', depth: 0.8, art: 'gerade', artName: 'Gerade' },
  { type: 'slice', winkel: -54, name: 'Slice', kurz: 'Slice', depth: 0.8, art: 'slice', artName: 'Slice' },
  { type: 'drop', winkel: -126, name: 'Stoppball', kurz: 'Stopp', depth: 0.2, art: 'unten', artName: 'Unten' },
  { type: 'lob', winkel: 162, name: 'Lob', kurz: 'Lob', depth: 0.84, art: null, artName: '' },
];
export const MITTE = { type: 'drive', name: 'Topspin', kurz: 'Topspin', depth: 0.8, art: null, artName: 'Aufschlag' };
export const TOTZONE = 0.38;        // so weit (Anteil vom Halbmesser) muss man ziehen, bis eine Richtung zählt
// x nach rechts, y nach oben, beide −1 bis 1
export function schlagAus(x, y) {
  if (Math.hypot(x, y) < TOTZONE) return MITTE;
  const w = Math.atan2(y, x) * 180 / Math.PI;
  const fern = (r) => Math.abs(((w - r.winkel + 540) % 360) - 180);
  return RICHTUNGEN.reduce((a, b) => (fern(b) < fern(a) ? b : a));
}
// Der Schlag, den die Figur von allein macht: sicher, nicht hart, leicht cross
export const VON_ALLEIN = { type: 'drive', aimMode: 'abs', depth: 0.68, power: 0.42 };
