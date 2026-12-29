// Powershot – setzt aus dem Bausatz (gelaendebausatz.js) Stadien und Häuser zusammen und malt den Boden mit Wegen und Rasen.
//
// Ein Haus: Jede Wand wird in gleich breite Stücke geteilt (etwa 3 m), Stockwerk für Stockwerk. Darauf kommt ein Dach.
// Ein Stadion: Der Grundriss ist ein Vieleck. An jede Seite kommen Fassaden-Stücke (etwa 4 m), innen steigen die Stufen
// hoch, auf jeder Stufe sitzt eine Reihe Zuschauer, oben liegt vielleicht ein Dach.
import * as THREE from 'three';
import { Haufen, bausatzStoff } from './gelaendebausatz.js';

const DREH = { s: 0, o: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
const mischen = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const mal = (f, k) => { const c = new THREE.Color(f).multiplyScalar(k); return c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)).getHex(); };
const bildAus = (b, wdh = false) => { const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (wdh) t.wrapS = THREE.RepeatWrapping; return t; };
const leinwand = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; };
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// =====================================================================================================================
// Häuser
// =====================================================================================================================
// Welche Wand, welches Dach und welche Tür zum Stil des Landes passt. steil = Höhe des Dachs im Vergleich zur Breite
const STIL = {
  europa: { wand: 'w_europa', dach: 'dach_schiefer', dachFarbe: 0x6d7682, tuer: 'tuer_holz', steil: 0.38, putz: 0xefe6d4 },
  mittelmeer: { wand: 'w_mittelmeer', dach: 'dach_ziegel', dachFarbe: 0xcf7a4c, tuer: 'tuer_holz', steil: 0.2, putz: 0xf4e6cc },
  england: { wand: 'w_england', dach: 'dach_schiefer', dachFarbe: 0x59636e, tuer: 'tuer_holz', steil: 0.42, putz: 0xf0ece2 },
  usa: { wand: 'w_usa', dach: 'dach_blech', dachFarbe: 0x7b8794, tuer: 'tuer_glas', steil: 0.26, putz: 0xe6ebee },
  alpen: { wand: 'w_alpen', unten: 'w_mittelmeer', dach: 'dach_ziegel', dachFarbe: 0x8a5a40, tuer: 'tuer_holz', steil: 0.27, putz: 0xf4efe4, sattel: true },
  wueste: { wand: 'w_wueste', tuer: 'tuer_glas', steil: 0, putz: 0xdcb98a },
  asien: { wand: 'w_asien', dach: 'dach_asien', dachFarbe: 0x59656c, tuer: 'tuer_holz', steil: 0.36, putz: 0xf0e6d6, sattel: true },
  modern: { wand: 'w_modern', dach: 'dach_blech', dachFarbe: 0x8d98a2, tuer: 'tuer_glas', steil: 0.24, putz: 0xe8ebec },
};
// Liefert { teil: die fertige Form, hoehe }
export function hausForm(el, stil, tueren, schatten) {
  const H = new Haufen(), S = STIL[stil] || STIL.modern, name = el.name || '';
  const glas = el.dach === 'glas', zelt = el.dach === 'zelt', hotel = /Hotel/.test(name) && el.h >= 9, halle = /halle/i.test(name) && el.h >= 5 && !tueren.some((t) => t.id === 'court');
  const hb = el.b / 2, ht = el.t / 2, quer = el.t > el.b, lang = Math.max(el.b, el.t), kurz = Math.min(el.b, el.t);
  if (zelt) {
    // Ein großes Zelt: viele weiße Pavillons dicht an dicht
    const nx = Math.max(1, Math.round(el.b / 4)), nz = Math.max(1, Math.round(el.t / 4)), sy = Math.max(0.9, el.h / 4);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if (i % (nx - 1 || 1) === 0 || k % (nz - 1 || 1) === 0 || nx < 3 || nz < 3 || true) H.setze('pavillon', el.x + (i - (nx - 1) / 2) * el.b / nx, 0, el.z + (k - (nz - 1) / 2) * el.t / nz, 0, el.b / nx / 3.9, sy, el.t / nz / 3.9, 0xffffff);
    const m = H.alsEine(schatten);
    return { teil: m, hoehe: 4 * sy };
  }
  // Farbe: Quietschbunte Farben aus dem Lageplan werden etwas ruhiger, damit das Haus nicht wie ein Spielzeug aussieht
  const wunsch = el.farbe || S.putz, hsl = new THREE.Color(wunsch).getHSL({}, THREE.SRGBColorSpace);
  const wand = hsl.s > 0.35 && hsl.l < 0.62 ? mischen(wunsch, S.putz, 0.3) : hsl.l < 0.35 && !['modern', 'usa'].includes(stil) ? mischen(wunsch, S.putz, 0.25) : wunsch;
  const wn = glas ? 'w_glas' : hotel ? 'w_hotel' : halle ? 'w_halle' : S.wand;
  const stock = halle ? 1 : Math.max(1, Math.round((el.h - 0.2) / 3.05)), sh = el.h / stock;
  // Wände: s = Süden (vorn) … Jede Seite bekommt so viele Stücke, wie etwa 3 m hineinpassen
  const seiten = [['s', el.b, 0, ht], ['o', el.t, hb, 0], ['n', el.b, 0, -ht], ['w', el.t, -hb, 0]];
  const seiteStueck = halle ? Math.max(3, Math.min(5, el.h * 0.6)) : hotel ? 3.4 : 3;
  for (const [s, l, dx, dz] of seiten) {
    const n = Math.max(1, Math.round(l / seiteStueck)), b = l / n, d = DREH[s], ux = Math.cos(d), uz = -Math.sin(d);
    for (let i = 0; i < n; i++) for (let k = 0; k < stock; k++) {
      const q = (i - (n - 1) / 2) * b, nm = k === 0 && S.unten && !glas && !hotel && !halle && stock > 1 ? S.unten : wn;
      H.setze(nm, el.x + dx + ux * q, k * sh, el.z + dz + uz * q, d, b / 3, sh / 3, 1, nm === S.unten ? S.putz : glas ? 0xf4f8f8 : wand);
    }
    // Alpenhaus: Balkone mit Blumen an der Vorderseite
    if (stil === 'alpen' && stock > 1 && !halle && l >= 6 && (tueren.length ? tueren.some((t) => t.seite === s) : s === 's')) for (let i = 0; i < Math.floor(l / 3.2); i++) H.setze('balkon', el.x + dx + ux * (i - (Math.floor(l / 3.2) - 1) / 2) * l / Math.floor(l / 3.2), sh - 0.05, el.z + dz + uz * (i - (Math.floor(l / 3.2) - 1) / 2) * l / Math.floor(l / 3.2), d, l / Math.floor(l / 3.2) / 3, 1, 1);
  }
  // Ecken: ein schmaler Pfeiler verdeckt die Stelle, an der zwei Wände zusammenstoßen
  if (!glas) for (const sx of [-1, 1]) for (const sz of [-1, 1]) H.kiste(0.24, el.h, 0.24, mal(wand, 0.92), el.x + sx * (hb - 0.02), el.h / 2, el.z + sz * (ht - 0.02));
  for (const o of tueren) if (!o.info) H.setze(o.id === 'essen' ? 'tuer_markise' : halle || hotel ? 'tuer_glas' : S.tuer, o.wx, 0, o.wz, DREH[o.seite], 1, 1, 1, o.id === 'essen' ? 0xd8483a : o.id === 'saiten' ? 0x7a5ac8 : S.dach ? mischen(S.dachFarbe, 0xffffff, 0.1) : 0x5a7a8a);
  // Dach
  const sattel = el.dach === 'sattel' || (S.sattel && !hotel && kurz < 15), ueber = glas ? 0.05 : 0.45, df = el.dachFarbe && el.dach === 'sattel' ? mischen(el.dachFarbe, S.dachFarbe || el.dachFarbe, 0.35) : S.dachFarbe || 0x8d98a2;
  let hoehe = el.h;
  const laengs = quer ? Math.PI / 2 : 0;
  if (sattel || glas || halle) {
    const spann = kurz + ueber * 2, l = lang + ueber * 2, hd = halle ? spann * 0.2 : glas ? spann * 0.42 : Math.min(5, spann * (S.steil || 0.25)), dn = halle ? 'dach_tonne' : glas ? 'dach_glas' : S.dach || 'dach_ziegel', n = Math.max(1, Math.round(l / (halle ? 3 : 1.5)));
    for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * l / n; H.setze(dn, el.x + (quer ? 0 : q), el.h, el.z + (quer ? q : 0), laengs, l / n, hd, spann, halle ? mischen(wand, 0xffffff, 0.45) : df); }
    for (const sg of [-1, 1]) { const d = quer ? (sg > 0 ? 0 : Math.PI) : sg * Math.PI / 2; H.setze(halle ? 'giebel_rund' : 'giebel', el.x + (quer ? 0 : sg * lang / 2), el.h, el.z + (quer ? sg * lang / 2 : 0), d, kurz, hd * kurz / spann, 1, glas ? 0xdfeef4 : S.unten ? wand : wand); }
    hoehe = el.h + hd;
    if (!glas && !halle && ['england', 'europa', 'alpen'].includes(stil)) H.setze('schornstein', el.x + (quer ? kurz * 0.22 : lang * 0.28), el.h + hd * 0.42, el.z + (quer ? lang * 0.28 : -kurz * 0.22), 0, 1);
  } else {
    // Flachdach mit niedrigem Rand, darauf Lüftung und Kästen
    H.kiste(el.b, 0.2, el.t, stil === 'wueste' ? 0xc8ab80 : 0x9a9c9c, el.x, el.h - 0.02, el.z);
    for (const [s, l, dx, dz] of seiten) { const n = Math.max(1, Math.round(l / 3)), d = DREH[s]; for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * l / n; H.setze('attika', el.x + dx + Math.cos(d) * q, el.h, el.z + dz - Math.sin(d) * q, d, l / n, 1, 1, mal(wand, 1.06)); } }
    if (kurz >= 8) for (let i = 0; i < Math.min(3, Math.floor(lang / 11) + 1); i++) { const q = (i - 0.6) * 7; if (Math.abs(q) < lang / 2 - 2) H.setze('dachkram', el.x + (quer ? kurz * 0.14 : q), el.h + 0.1, el.z + (quer ? q : -kurz * 0.14), i * 1.57, 1); }
    hoehe = el.h + 0.5;
  }
  return { teil: H.alsEine(schatten), hoehe };
}
// Hochhäuser und Häuserreihen der Stadt rundherum: alle zusammen eine Form
export function tuermeForm(el, stil, mitte, schatten) {
  const H = new Haufen(), S = STIL[stil] || STIL.modern;
  el.p.forEach(([x, z, b, t, h], nr) => {
    const hoch = h > 20, f = mal(el.farbe, 0.92 + (nr * 37 % 10) / 50), st = Math.max(1, Math.round(h / (hoch ? 3.4 : 3.1))), sh = h / st;
    for (const [s, l, dx, dz] of [['s', b, 0, t / 2], ['o', t, b / 2, 0], ['n', b, 0, -t / 2], ['w', t, -b / 2, 0]]) {
      const d = DREH[s], zu = (mitte.x - x) * Math.sin(d) + (mitte.z - z) * Math.cos(d) > 0, n = Math.max(1, Math.round(l / 3.4));
      for (let i = 0; i < n; i++) for (let k = 0; k < st; k++) { const q = (i - (n - 1) / 2) * l / n; H.setze(hoch ? (nr % 3 === 1 ? 'w_wohn' : 'w_turm') : zu ? S.wand : 'w_wohn', x + dx + Math.cos(d) * q, k * sh, z + dz - Math.sin(d) * q, d, l / n / 3, sh / 3, 1, f); }
      if (hoch || !S.dach) for (let i = 0; i < 2; i++) H.setze('attika', x + dx + Math.cos(d) * (i - 0.5) * l / 2, h, z + dz - Math.sin(d) * (i - 0.5) * l / 2, d, l / 2, 1, 1, f);
    }
    H.kiste(b, 0.2, t, 0x8a8c8e, x, h, z);
    if (hoch) { H.kiste(b * 0.45, 3, t * 0.4, mal(f, 0.8), x, h + 1.5, z); H.setze('dachkram', x + b * 0.2, h + 0.1, z + t * 0.32, 0, 1); }
    else if (S.dach) {
      const quer = t > b, l = Math.max(b, t) + 0.6, k = Math.min(b, t) + 0.6, hd = k * Math.min(0.36, S.steil), n = Math.round(l / 2.2);
      for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * l / n; H.setze(S.dach, x + (quer ? 0 : q), h, z + (quer ? q : 0), quer ? Math.PI / 2 : 0, l / n, hd, k, S.dachFarbe); }
      for (const sg of [-1, 1]) H.setze('giebel', x + (quer ? 0 : sg * b / 2), h, z + (quer ? sg * t / 2 : 0), quer ? (sg > 0 ? 0 : Math.PI) : sg * Math.PI / 2, Math.min(b, t), hd * Math.min(b, t) / k, 1, f);
    }
  });
  return H.alsEine(schatten);
}

// =====================================================================================================================
// Stadien
// =====================================================================================================================
const FASSADE = { england: 'ziegel', usa: 'stahl', modern: 'modern', europa: 'modern', mittelmeer: 'bogen', alpen: 'modern', wueste: 'bogen', asien: 'stahl' };
const EIGENE_FASSADE = { 'Centre Court|england': 'efeu', 'No. 1 Court|england': 'efeu', 'Centre Court|asien': 'modern', 'Court Philippe-Chatrier|europa': 'modern' };
const INNEN = 0.44, OBEN = 0.9;
const leute = new Map();        // Sitzfarbe + wie voll → Bild einer Reihe Zuschauer (wird für alle Gelände aufgehoben)
// Ein Streifen mit 16 Plätzen: Sitzschalen in der Farbe des Stadions, auf den meisten sitzt jemand. Der Rest ist durchsichtig.
function reiheBild(sitz, leer) {
  const key = sitz + '_' + Math.round(leer * 10);
  if (leute.has(key)) return leute.get(key);
  const [b, s] = leinwand(1024, 256), zf = zufall(sitz % 9973 + 77 + Math.round(leer * 100));
  const HAUT = ['#f0c8a4', '#e4b48c', '#c98f64', '#8d5a3a', '#f4d4b4'], HAAR = ['#2a1c14', '#5a3a20', '#a8783c', '#d8b868', '#1a1a1e', '#8a8a8a'], HEMD = ['#f4f4f0', '#ffffff', '#e8dcc4', '#3a62b8', '#c83a34', '#e8c040', '#3a8a58', '#2c3448', '#e08ab0', '#78b4dc', '#f08040', '#d8d8dc'];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) {
    const x = i * 64 + 32, y0 = r * 128;
    s.fillStyle = '#' + mal(sitz, 0.95).toString(16).padStart(6, '0'); s.beginPath(); s.roundRect(x - 27, y0 + 62, 54, 66, 8); s.fill();
    s.fillStyle = 'rgba(0,0,0,0.22)'; s.fillRect(x - 27, y0 + 112, 54, 16);
    if (zf() < leer) continue;
    const dx = (zf() - 0.5) * 8, dy = zf() * 8, hemd = HEMD[Math.floor(zf() * HEMD.length)], haut = HAUT[Math.floor(zf() * HAUT.length)], haar = HAAR[Math.floor(zf() * HAAR.length)], art = zf();
    s.fillStyle = zf() < 0.5 ? '#39465e' : '#7a6a54'; s.fillRect(x - 20 + dx, y0 + 108, 40, 20);                                        // Beine
    s.fillStyle = hemd; s.beginPath(); s.roundRect(x - 23 + dx, y0 + 52 + dy, 46, 62 - dy, 14); s.fill();                                 // Oberkörper
    s.fillStyle = 'rgba(0,0,0,0.13)'; s.fillRect(x - 23 + dx, y0 + 74 + dy, 7, 40 - dy); s.fillRect(x + 16 + dx, y0 + 74 + dy, 7, 40 - dy);
    if (art > 0.86) { s.fillStyle = haut; s.fillRect(x - 26 + dx, y0 + 14 + dy, 8, 46); s.fillRect(x + 18 + dx, y0 + 14 + dy, 8, 46); }      // Arme hoch
    else { s.fillStyle = haut; s.fillRect(x - 12 + dx, y0 + 98, 24, 9); }
    s.fillStyle = haut; s.fillRect(x - 5 + dx, y0 + 44 + dy, 10, 10); s.beginPath(); s.ellipse(x + dx, y0 + 34 + dy, 13, 16, 0, 0, 6.3); s.fill();
    s.fillStyle = art < 0.2 ? '#f4f4f0' : haar; s.beginPath(); s.ellipse(x + dx, y0 + 26 + dy, 14.5, 12, 0, Math.PI, 0); s.fill(); if (art < 0.2) s.fillRect(x - 17 + dx, y0 + 25 + dy, 34, 4); else if (art < 0.55) { s.fillRect(x - 15 + dx, y0 + 24 + dy, 5, 24); s.fillRect(x + 10 + dx, y0 + 24 + dy, 5, 24); }
  }
  const t = bildAus(b, true), m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, roughness: 0.95, side: THREE.DoubleSide });
  leute.set(key, m);
  return m;
}
// Das Spielfeld im Stadion, von oben: mit Rasenstreifen oder Spuren im Sand
export function feldBild(innen, aussen) {
  const [b, s] = leinwand(448, 832), hex = (f) => '#' + f.toString(16).padStart(6, '0'), mx = 224, my = 416, k = 34, zf = zufall(innen % 8191 + 5);
  const h = new THREE.Color(innen).getHSL({}, THREE.SRGBColorSpace), rasen = h.h > 0.2 && h.h < 0.45 && innen === aussen || (h.h > 0.22 && h.h < 0.42 && h.s > 0.2 && h.l < 0.45), sand = h.h < 0.1 && h.s > 0.3;
  s.fillStyle = hex(aussen); s.fillRect(0, 0, 448, 832);
  const fl = 11.2 * k, fb = 5.2 * k, eb = 3.9 * k;                                      // Feld lang, breit (Doppel), breit (Einzel)
  s.fillStyle = hex(innen); s.fillRect(mx - fb / 2, my - fl / 2, fb, fl);
  if (rasen) for (let i = 0; i < 13; i++) { s.fillStyle = i % 2 ? 'rgba(255,255,220,0.09)' : 'rgba(0,40,0,0.07)'; s.fillRect(i * 34.5, 0, 34.5, 832); }
  if (sand) for (let i = 0; i < 260; i++) { s.strokeStyle = zf() < 0.5 ? 'rgba(255,220,190,0.10)' : 'rgba(90,30,10,0.09)'; s.lineWidth = 2 + zf() * 4; const x = zf() * 448, y = my + (zf() < 0.5 ? -1 : 1) * (150 + zf() * 80), l = 20 + zf() * 50; s.beginPath(); s.moveTo(x, y); s.lineTo(x + l, y + (zf() - 0.5) * 12); s.stroke(); }
  for (let i = 0; i < 2600; i++) { s.fillStyle = zf() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'; s.fillRect(zf() * 448, zf() * 832, 3, 3); }
  if (rasen) for (const sg of [-1, 1]) { const g = s.createRadialGradient(mx, my + sg * fl / 2, 4, mx, my + sg * fl / 2, 60); g.addColorStop(0, 'rgba(190,160,100,0.4)'); g.addColorStop(1, 'rgba(190,160,100,0)'); s.fillStyle = g; s.fillRect(mx - 90, my + sg * fl / 2 - 60, 180, 120); }      // abgetretenes Gras an der Grundlinie
  s.strokeStyle = '#ffffff'; s.lineWidth = 3.6;
  s.strokeRect(mx - fb / 2, my - fl / 2, fb, fl); s.strokeRect(mx - eb / 2, my - fl / 2, eb, fl);
  s.strokeRect(mx - eb / 2, my - 3 * k, eb, 6 * k);
  s.beginPath(); s.moveTo(mx, my - 3 * k); s.lineTo(mx, my + 3 * k); for (const sg of [-1, 1]) { s.moveTo(mx, my + sg * fl / 2); s.lineTo(mx, my + sg * (fl / 2 - 6)); } s.stroke();
  return bildAus(b);
}
// Der Rasen in einem Fußball-Stadion
function wieseBild() {
  const [b, s] = leinwand(512, 512);
  for (let i = 0; i < 14; i++) { s.fillStyle = i % 2 ? '#4f9a42' : '#458c3a'; s.fillRect(0, i * 36.6, 512, 37); }
  s.strokeStyle = 'rgba(255,255,255,0.9)'; s.lineWidth = 4; s.strokeRect(70, 34, 372, 444); s.beginPath(); s.moveTo(70, 256); s.lineTo(442, 256); s.stroke(); s.beginPath(); s.arc(256, 256, 48, 0, 6.3); s.stroke(); s.strokeRect(170, 34, 172, 66); s.strokeRect(170, 412, 172, 66);
  return bildAus(b);
}
// Wasser von oben: helle Wellenlinien, die sich an den Rändern nahtlos wiederholen (ein Bild für 9 Meter). Grau, die Farbe kommt aus dem Lageplan.
export function wasserBild() {
  const N = 256, [b, s] = leinwand(N, N), d = s.createImageData(N, N), W = Math.PI * 2 / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x * W, v = y * W;
    // Zwei verbogene Wellen: Wo sie sich fast aufheben, liegt eine dünne helle Linie – so glitzert flaches Wasser
    const a = Math.sin(2 * u + 1.6 * Math.sin(3 * v + 1) + 0.8 * Math.sin(5 * u + 2 * v)), c = Math.sin(3 * v + 1.4 * Math.sin(2 * u + 2) + 0.7 * Math.sin(4 * v - 3 * u));
    const linie = Math.max(0, 1 - 3.2 * Math.abs(a - c) / (1 + Math.abs(a))), h = 200 + 14 * Math.sin(u + 2 * v) + 9 * a + 40 * linie * linie, i = (y * N + x) * 4;
    d.data[i] = h; d.data[i + 1] = Math.min(255, h + 8); d.data[i + 2] = Math.min(255, h + 14); d.data[i + 3] = 255;
  }
  s.putImageData(d, 0, 0);
  const t = bildAus(b); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// Die Anzeigetafel und die großen Leinwände: gemalt, mit dem Namen des Turniers
export function tafelBild(titel, zeile, art = 0) {
  const [b, s] = leinwand(512, 256), g = s.createLinearGradient(0, 0, 512, 256);
  if (art === 1) {
    // Großleinwand: Live-Bild von einem Platz, unten ein Spielstand
    g.addColorStop(0, '#3a6ea8'); g.addColorStop(1, '#2a4f80'); s.fillStyle = '#5a7f9a'; s.fillRect(0, 0, 512, 256);
    const zf = zufall(31); for (let i = 0; i < 700; i++) { s.fillStyle = ['#e8e0d0', '#c84a40', '#3a5a9a', '#e0c050', '#6a7a8a'][Math.floor(zf() * 5)]; s.fillRect(zf() * 512, zf() * 74, 4, 6); }
    s.fillStyle = '#24466e'; s.fillRect(0, 76, 512, 22); s.fillStyle = '#4a88c0'; s.fillRect(0, 98, 512, 158); s.fillStyle = '#2f63a4'; s.beginPath(); s.moveTo(150, 112); s.lineTo(362, 112); s.lineTo(462, 246); s.lineTo(50, 246); s.fill();
    s.strokeStyle = '#ffffff'; s.lineWidth = 3; s.stroke(); s.beginPath(); s.moveTo(118, 154); s.lineTo(394, 154); s.stroke(); s.fillStyle = 'rgba(20,30,50,0.55)'; s.fillRect(104, 148, 304, 16); s.fillStyle = '#ffffff'; s.fillRect(104, 146, 304, 3);
    for (const [x, y, k, f] of [[212, 100, 0.6, '#f4f4f0'], [306, 192, 1.1, '#f0d040']]) { s.fillStyle = f; s.fillRect(x - 6 * k, y + 8 * k, 13 * k, 18 * k); s.fillStyle = '#c98f64'; s.beginPath(); s.arc(x, y + 2 * k, 5.5 * k, 0, 6.3); s.fill(); s.fillStyle = '#2a3448'; s.fillRect(x - 6 * k, y + 26 * k, 5 * k, 14 * k); s.fillRect(x + 2 * k, y + 26 * k, 5 * k, 14 * k); }
    s.fillStyle = 'rgba(12,20,40,0.88)'; s.fillRect(14, 14, 190, 30); s.fillStyle = '#ffffff'; s.font = 'bold 19px sans-serif'; s.textBaseline = 'middle'; s.fillText('LIVE · ' + titel, 24, 30, 172);
  } else {
    g.addColorStop(0, '#12305e'); g.addColorStop(1, '#1d5a9a'); s.fillStyle = g; s.fillRect(0, 0, 512, 256);
    s.fillStyle = '#e8f04a'; s.beginPath(); s.arc(66, 62, 28, 0, 6.3); s.fill(); s.strokeStyle = '#ffffff'; s.lineWidth = 5; s.beginPath(); s.arc(32, 62, 32, -0.9, 0.9); s.stroke(); s.beginPath(); s.arc(100, 62, 32, 2.25, 4.03); s.stroke();
    s.fillStyle = '#ffffff'; s.font = 'bold 46px sans-serif'; s.textBaseline = 'middle'; s.fillText(titel, 116, 64, 376);
    s.fillStyle = 'rgba(255,255,255,0.14)'; s.fillRect(24, 122, 464, 108); s.fillStyle = '#ffe28a'; s.font = 'bold 38px sans-serif'; s.textAlign = 'center'; s.fillText(zeile, 256, 178, 440);
  }
  return bildAus(b);
}
const schildBild = (text) => { const [b, s] = leinwand(512, 64); s.fillStyle = '#16243e'; s.fillRect(0, 0, 512, 64); s.fillStyle = '#ffffff'; s.font = 'bold 42px sans-serif'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(text, 256, 34, 480); return bildAus(b); };

// Baut ein Stadion. Liefert { formen: [Formen zum Hineinhängen], haupt, hoehe }. Alles steht schon an der richtigen Stelle.
export function stadionForm(el, g, tueren, schatten) {
  const formen = [], H = new Haufen(), cx = el.x, cz = el.z, hb = el.b / 2, ht = el.t / 2, h = el.h;
  const eckig = el.form === 'eckig' || el.form === 'acht' || !['oval', 'rund'].includes(el.form || 'oval');
  const n = el.form === 'eckig' ? 4 : el.form === 'acht' ? 8 : Math.max(16, Math.min(44, Math.round((el.b + el.t) * 1.6 / 4.4 / 4) * 4));
  const ecke = (i, f) => {
    if (n === 4) { const [sx, sz] = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i % 4]; return [cx + sx * hb * f, cz + sz * ht * f]; }
    const a = (i - 0.5) * 2 * Math.PI / n, k = f / Math.cos(Math.PI / n);
    return [cx + Math.sin(a) * hb * k, cz + Math.cos(a) * ht * k];
  };
  const seiten = [];
  for (let i = 0; i < n; i++) { const [ax, az] = ecke(i, 1), [bx, bz] = ecke(i + 1, 1), l = Math.hypot(bx - ax, bz - az); seiten.push({ i, ax, az, bx, bz, l, nx: -(bz - az) / l, nz: (bx - ax) / l, d: Math.atan2(-(bz - az), bx - ax) }); }
  // Eine Linie rundherum ziehen: profil = [[Abstand von der Mitte, Höhe, Farbe, Art], …]. Farbe und Art gelten für das Stück, das dort endet.
  // schau: 'innen', 'aussen' oder 'beide' = auf welcher Seite man die Fläche sieht
  const rund = (profil, schau) => {
    const nach = new Map();
    for (let p = 1; p < profil.length; p++) {
      const [f1, y1] = profil[p - 1], [f2, y2, farbe, art = 1] = profil[p], key = farbe + '|' + art; if (!nach.has(key)) nach.set(key, []);
      const L = nach.get(key);
      for (const S of seiten) {
        const [a, b] = ecke(S.i, f1), [c, d] = ecke(S.i + 1, f1), [e, f] = ecke(S.i + 1, f2), [q, r] = ecke(S.i, f2);
        const vier = [[a, y1, b], [c, y1, d], [e, y2, f], [q, y2, r]];
        // Licht-Richtung ausrechnen und so herum legen, dass man die Fläche von der gewünschten Seite sieht
        const u = [c - a, 0, d - b], v = [q - a, y2 - y1, r - b], nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const w = schau === 'aussen' ? S.nx * nn[0] + nn[1] * 0.8 + S.nz * nn[2] : -S.nx * nn[0] + nn[1] * 0.8 - S.nz * nn[2];
        const A = w >= 0 ? vier : [...vier].reverse(), rein = (R) => L.push(...R[0], ...R[1], ...R[2], ...R[0], ...R[2], ...R[3]);
        rein(A); if (schau === 'beide') rein([...A].reverse());
      }
    }
    for (const [key, L] of nach) { const [farbe, art] = key.split('|'); H.roh(L, +farbe, +art); }
  };
  const wand = el.farbe || 0xd4d2ca, sitz = el.sitz || 0x5a7a9a, feld = el.feld || g.feld, klein = h <= 5.2 && !(g.stil === 'england') && (!!g.klein || h <= 3.6), tief = h <= 2.6 && !g.klein;
  // ---- Fassade ----
  const stil = EIGENE_FASSADE[(el.name || '') + '|' + g.stil] || (/^mal_(kiste|turin)|^stadion_par/.test((g.teile.find((t) => t.ort === 'court') || {}).modell || '') ? 'lamellen' : FASSADE[g.stil] || 'modern');
  if (tief) rund([[1.02, 0, wand], [1.02, h, mal(wand, 1.05)], [0.98, h, mal(wand, 1.1)]], 'aussen');
  else for (const S of seiten) {
    const m = Math.max(1, Math.round(S.l / 4)), b = S.l / m, ux = (S.bx - S.ax) / S.l, uz = (S.bz - S.az) / S.l;
    const eg = klein ? h : Math.min(4.2, h), st = klein ? 0 : Math.max(0, Math.round((h - eg) / 3.5)), sh = st ? (h - eg) / st : 0, unten = st ? eg : h;
    for (let i = 0; i < m; i++) {
      const x = S.ax + ux * (i + 0.5) * b, z = S.az + uz * (i + 0.5) * b;
      if (klein) { H.setze('st_rohr', x, 0, z, S.d, b / 4, h / 4, 1, el.ort === 'court' ? sitz : mal(sitz, 0.9)); continue; }
      H.setze(`st_${stil}_e`, x, 0, z, S.d, b / 4, unten / 4, 1, wand);
      for (let k = 0; k < st; k++) H.setze(`st_${stil}_o`, x, unten + k * sh, z, S.d, b / 4, sh / 3.5, 1, wand);
      H.setze(stil === 'lamellen' ? 'st_modern_k' : stil === 'ziegel' ? 'st_bogen_k' : `st_${stil}_k`, x, h, z, S.d, b / 4, 1, 1, stil === 'efeu' ? 0xf2f0e6 : mal(wand, 1.08));
    }
    if (eckig && !klein) H.kiste(0.7, h + 0.75, 0.7, mal(wand, 0.86), S.ax, (h + 0.75) / 2, S.az, S.d);
  }
  // ---- Ränge: Stufe für Stufe, bei großen Stadien mit einem Rang aus Logen in der Mitte ----
  const beton = 0xb9b8b2, y0 = Math.min(1.25, h * 0.3), logen = h >= 11, oben = h - (klein ? 0.5 : 0.25);
  const reihen = Math.max(2, Math.min(24, Math.round((oben - y0) / (h > 14 ? 0.9 : 0.75)))), dr = (OBEN - INNEN) / reihen, logeY = logen ? 1.9 : 0, dy = (oben - y0 - logeY) / reihen, halbe = Math.floor(reihen * 0.52);
  const stufen = [[INNEN, 0.25, 0], [INNEN, y0 + 0.35, mal(feld[1], 0.62)], [INNEN + 0.008, y0 + 0.35, 0xf0efe8], [INNEN + 0.008, y0, beton]], sitze = [];
  let y = y0;
  for (let i = 0; i < reihen; i++) {
    const f = INNEN + (i + 1) * dr;
    stufen.push([f, y, mischen(beton, sitz, i % 2 ? 0.5 : 0.62)]); sitze.push([f - dr * 0.42, y]);
    if (logen && i === halbe) { stufen.push([f, y + 0.5, 0xe8e6de], [f, y + 1.45, 0x4a6078, 0], [f, y + logeY, 0xe8e6de]); y += logeY; }
    y += dy; stufen.push([f, y, mal(beton, 0.8)]);
  }
  stufen.push([0.985, y, mal(beton, 1.05)], [0.985, h + (klein ? 0.7 : 0.75), klein ? 0x8a9098 : mal(wand, 0.9)]);
  rund(stufen, 'innen');
  // Zuschauer: auf jeder Stufe Streifen mit gemalten Leuten, dazwischen schmale Treppen
  if (el.leer === undefined || el.leer < 1) {
    const ort = [], uv = [], no = [], zf = zufall(Math.round(cx * 7 + cz * 13 + 991)), lehn = 0.34, hoch = 1.18;
    for (const [f, yy] of sitze) for (const S of seiten) {
      const [ax, az] = ecke(S.i, f), [bx, bz] = ecke(S.i + 1, f), l = Math.hypot(bx - ax, bz - az), bl = n <= 8 ? Math.max(1, Math.round(S.l / 9)) : 1;
      for (let b = 0; b < bl; b++) {
        const rand = n <= 8 ? 0.45 / l : (S.i % 3 === 0 ? 0.5 / l : 0), t0 = b / bl + rand, t1 = (b + 1) / bl - (n <= 8 ? 0.45 / l : 0); if (t1 - t0 < 0.05) continue;
        const u0 = Math.floor(zf() * 16) / 16, u1 = u0 + (t1 - t0) * l / 9.6, v0 = zf() < 0.5 ? 0 : 0.5;
        const P = (t, o) => [ax + (bx - ax) * t + S.nx * o * lehn, yy + o * hoch, az + (bz - az) * t + S.nz * o * lehn];
        for (const [t, o, u, v] of [[t0, 0, u0, 0], [t1, 0, u1, 0], [t1, 1, u1, 1], [t0, 0, u0, 0], [t1, 1, u1, 1], [t0, 1, u0, 1]]) { ort.push(...P(t, o)); uv.push(u, v0 + v * 0.498 + 0.001); no.push(-S.nx * 0.5, 0.85, -S.nz * 0.5); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(ort, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3));
    const p = new THREE.Mesh(geo, reiheBild(sitz, el.leer ?? 0.1)); p.userData.nurForm = true; p.receiveShadow = true; formen.push(p);
  }
  // ---- Der Platz in der Mitte ----
  const boden = []; for (let i = 0; i < n; i++) { const [a, b] = ecke(i, INNEN + 0.004), [c, d] = ecke(i + 1, INNEN + 0.004); boden.push(cx, 0.3, cz, a, 0.3, b, c, 0.3, d); }
  const platte = (b, t, yy, bild, dreh = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, t).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bild, roughness: 0.95 })); m.position.set(cx, yy, cz); m.rotation.y = dreh; m.userData.eigen = true; m.receiveShadow = true; Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 }); formen.push(m); return m; };
  H.roh(boden, el.wiese ? 0x4c9440 : feld[1]);
  if (el.wiese) platte(hb * INNEN * 1.5, ht * INNEN * 1.5, 0.33, wieseBild(), hb > ht * 1.1 ? 0 : 0);
  if (!el.wiese || el.ort) {
    const quer = el.b > el.t * 1.2, pb = (quer ? ht : hb) * INNEN * 2, pl = (quer ? hb : ht) * INNEN * 2, gr = Math.min(pl * 0.92 / 13, pb * 0.92 / 7) * (el.wiese ? 0.62 : 1), d = quer ? Math.PI / 2 : 0;
    platte(7 * gr, 13 * gr, 0.36, feldBild(feld[0], feld[1]), d);
    const ort = (a, b) => (quer ? [cx + b * gr, cz + a * gr] : [cx + a * gr, cz + b * gr]);
    H.setze('netz', cx, 0.36, cz, d, gr, Math.max(1, gr * 0.8), 1);
    const [sx, sz] = ort(quer ? -3.2 : 3.2, 0), mg = Math.min(1.3, Math.max(1, gr * 0.8)); H.setze('stuhl', sx, 0.36, sz, quer ? 0 : -Math.PI / 2, mg);
    for (const s of [-1, 1]) { const [bx, bz] = ort(quer ? -3.25 : 3.25, s * 1.7); H.setze('spielerbank', bx, 0.36, bz, quer ? 0 : -Math.PI / 2, mg); }
  }
  // ---- Dach ----
  const df = el.dachFarbe || 0xf0f0ec, stahl = 0x59626c;
  let hoehe = h + 0.8;
  // Ein eckiger Balken von Punkt zu Punkt
  const stab = (x1, y1, z1, x2, y2, z2, d, farbe) => { const v = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1), l = v.length(), geo = new THREE.BoxGeometry(d, d * 1.3, l); geo.applyMatrix4(new THREE.Matrix4().lookAt(v, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))); H.form(geo, farbe, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); };
  // Ein Vordach rundherum: Stützen an den Ecken, außen niedrig, nach innen ansteigend, unten dunkel, mit sichtbaren Trägern
  const vordach = (innen) => {
    const hoch = Math.max(2, h * 0.17), ya = h + hoch, yi = h + hoch * 1.45;
    rund([[1.045, ya, 0], [innen, yi, 0x8a9298]], 'aussen'); rund([[1.07, ya + 0.35, 0], [innen, yi + 0.4, df], [innen, yi, mal(df, 0.75)]], 'innen'); rund([[1.045, ya, 0], [1.07, ya + 0.35, mal(df, 0.85)]], 'aussen'); rund([[innen, yi, 0], [1.045, ya, 0x767e86]], 'beide');
    const je = n <= 8 ? 4 : 1;
    for (const S of seiten) for (let k = 0; k < je; k++) {
      if (n > 8 && S.i % 2) continue;
      const t = k / je, p = (f) => { const [a, b] = ecke(S.i, f), [c, d] = ecke(S.i + 1, f); return [a + (c - a) * t, b + (d - b) * t]; }, [ax, az] = p(0.975), [bx, bz] = p(1.06), [ex, ez] = p(innen);
      H.kiste(0.3, hoch + 0.2, 0.3, stahl, ax, h + hoch / 2, az, S.d);
      stab(bx, ya + 0.42, bz, ex, yi + 0.5, ez, 0.28, mal(df, 0.82));
    }
    return yi;
  };
  if (el.dach === 'ring') hoehe = vordach(0.62) + 0.6;
  else if (el.dach === 'schieb') {
    // Schiebedach: zwei Hälften aus je drei Tafeln, halb aufgefahren – so sieht man den Platz
    const yi = vordach(0.68), ty = yi + 0.75;
    for (const s of [-1, 1]) {
      stab(cx - hb * 0.98, ty - 0.15, cz + s * ht * 0.69, cx + hb * 0.98, ty - 0.15, cz + s * ht * 0.69, 0.55, stahl);
      for (let i = 0; i < 3; i++) { const b = hb * 0.17, x = cx + s * (hb * 0.32 + i * hb * 0.18); H.kiste(b, 0.28, ht * 1.42, mal(df, 1.02 - i * 0.03), x, ty + 0.3 + i * 0.1, cz); for (const k of [-0.62, -0.31, 0, 0.31, 0.62]) H.kiste(b, 0.12, 0.22, mal(df, 0.8), x, ty + 0.5 + i * 0.1, cz + k * ht); }
    }
    hoehe = ty + 0.9;
  } else if ((el.dach === 'zu' || el.dach === 'glas') && n === 4) {
    // Rechteckige Halle: ein flacher Bogen über die kurze Seite, getragen von Stahlträgern
    const glas = el.dach === 'glas', ya = h + Math.max(1, h * 0.08), quer = el.t > el.b, sp = Math.min(hb, ht) * 1.03, la = Math.max(hb, ht) * 1.03, hoch = sp * 0.2, B = 10, L = [];
    const P = (q, l) => { const yy = ya + hoch * (1 - q * q); return quer ? [cx + q * sp, yy, cz + l * la] : [cx + l * la, yy, cz - q * sp]; };
    rund([[0.985, h + 0.6, 0], [0.985, ya, 0x5a7088, 0]], 'beide');
    for (let i = 0; i < B; i++) { const q1 = i / B * 2 - 1, q2 = (i + 1) / B * 2 - 1, a = P(q1, 1), b = P(q2, 1), c = P(q2, -1), d = P(q1, -1); L.push(...a, ...b, ...c, ...a, ...c, ...d); for (const e of [-0.985, 0.985]) { const u = P(q1, e), v = P(q2, e), w = [u[0], ya, u[2]], z = [v[0], ya, v[2]]; const K = [...w, ...z, ...v, ...w, ...v, ...u], R = []; for (let k = K.length - 3; k >= 0; k -= 3) R.push(K[k], K[k + 1], K[k + 2]); H.roh(K, 0x5a7088, 0); H.roh(R, 0x5a7088, 0); } }
    if (glas) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xbfe0f4, transparent: true, opacity: 0.3, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false })); m.userData.eigen = true; formen.push(m); }
    else { const R = []; for (let k = L.length - 3; k >= 0; k -= 3) R.push(L[k], L[k + 1], L[k + 2]); H.roh(L, df); H.roh(R, mal(df, 0.7)); }
    const tr = glas ? 0xe4ebf0 : mal(df, 0.82), nt = Math.max(3, Math.round(la * 2 / 5));
    for (let k = 0; k <= nt; k++) { const l = k / nt * 2 - 1; for (let i = 0; i < B; i++) stab(...P(i / B * 2 - 1, l), ...P((i + 1) / B * 2 - 1, l), 0.28, tr); }
    for (const q of [-1, -0.6, -0.2, 0.2, 0.6, 1]) stab(...P(q, -1), ...P(q, 1), Math.abs(q) === 1 ? 0.45 : 0.18, tr);
    hoehe = ya + hoch;
  } else if (el.dach === 'zu' || el.dach === 'glas') {
    const glas = el.dach === 'glas', hoch = Math.max(1.2, h * 0.1), ya = h + hoch, stufig = [[1.03, ya], [0.8, ya + hoch * 0.9], [0.5, ya + hoch * 1.6], [0.2, ya + hoch * 1.95], [0.002, ya + hoch * 2]];
    rund([[0.985, h + 0.6, 0], [0.985, ya, 0x5a7088, 0]], 'beide');
    if (glas) {
      // Glasdach: durchsichtig (eigene Form), dazu die Träger
      const L = []; for (let p = 1; p < stufig.length; p++) for (const S of seiten) { const [f1, y1] = stufig[p - 1], [f2, y2] = stufig[p], a = ecke(S.i, f1), b = ecke(S.i + 1, f1), c = ecke(S.i + 1, f2), d = ecke(S.i, f2); L.push(a[0], y1, a[1], b[0], y1, b[1], c[0], y2, c[1], a[0], y1, a[1], c[0], y2, c[1], d[0], y2, d[1]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xbfe0f4, transparent: true, opacity: 0.3, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false })); m.userData.eigen = true; formen.push(m);
    } else rund(stufig.map(([f, yy], i) => [f, yy, i % 2 ? df : mal(df, 0.95)]), 'innen');
    const je = n <= 8 ? 4 : 1;
    for (const S of seiten) for (let k = 0; k < je; k++) for (let p = 1; p < stufig.length; p++) { const t = k / je, P = (f) => { const [a, b] = ecke(S.i, f), [c, d] = ecke(S.i + 1, f); return [a + (c - a) * t, b + (d - b) * t]; }, a = P(stufig[p - 1][0]), b = P(stufig[p][0]); if (n > 8 && S.i % 2) continue; stab(a[0], stufig[p - 1][1] + 0.05, a[1], b[0], stufig[p][1] + 0.05, b[1], 0.26, glas ? 0xe4ebf0 : mal(df, 0.8)); }
    for (const [f, yy] of stufig.slice(0, 4)) for (const S of seiten) { const a = ecke(S.i, f), b = ecke(S.i + 1, f); stab(a[0], yy + 0.05, a[1], b[0], yy + 0.05, b[1], 0.24, glas ? 0xe4ebf0 : mal(df, 0.82)); }
    hoehe = ya + hoch * 2;
  } else if (el.dach === 'blume') {
    // Acht Blätter wie bei einer Blüte: außen breit und tief, nach innen schmal, hochgewölbt und zur Seite gedreht
    rund([[0.99, h + 0.6, 0], [1.02, h + 1.5, stahl]], 'beide');
    for (let i = 0; i < 8; i++) {
      const P = (t, q, dick) => { const f = 1.08 - t * 0.7, a = (i + 0.5 + t * 0.62) * Math.PI / 4 + q * (0.41 - t * 0.12), yy = h + 1.5 + Math.sin(t * 2.2) * h * 0.17 + (0.25 - q * q) * 1.1 + dick; return [cx + Math.sin(a) * hb * f, yy, cz + Math.cos(a) * ht * f]; };
      const ob = [], un = [], N = 7, Q = 6;
      for (let t = 0; t < N; t++) for (let q = 0; q < Q; q++) { const z = (k) => [P(t / N, q / Q * 2 - 1, k), P(t / N, (q + 1) / Q * 2 - 1, k), P((t + 1) / N, (q + 1) / Q * 2 - 1, k), P((t + 1) / N, q / Q * 2 - 1, k)], o = z(0.18), u = z(0); ob.push(...o[0], ...o[1], ...o[2], ...o[0], ...o[2], ...o[3]); un.push(...u[2], ...u[1], ...u[0], ...u[3], ...u[2], ...u[0]); }
      H.roh(ob, i % 2 ? df : mal(df, 0.93)); H.roh(un, 0x9aa2a8);
    }
    hoehe = h * 1.17 + 2.6;
  } else if (h >= 7) {
    // Offenes Stadion: vier Flutlicht-Masten an den Ecken, die Lampen schauen zur Mitte
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = cx + sx * (hb + 0.8) * (eckig && n === 4 ? 1 : 0.8), z = cz + sz * (ht + 0.8) * (eckig && n === 4 ? 1 : 0.8); H.setze('mast', x, 0, z, Math.atan2(cx - x, cz - z), 1.5, (h + 7) / 10, 1.5); }
  }
  // Vier schlanke Türme mit Seilen, die das Dach halten
  if (el.spitzen) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = cx + sx * hb * 0.84, z = cz + sz * ht * 0.84, yh = h * 1.85; H.form(new THREE.CylinderGeometry(0.35, 1.0, yh, 8), 0xf4f4f0, x, yh / 2, z);
    for (const [a, b] of [[0.3, 0.84], [0.84, 0.3], [0.5, 0.5]]) stab(x, yh - 0.8, z, cx + sx * hb * a, h * 1.27, cz + sz * ht * b, 0.13, 0xe0e4e8);
  }
  // ---- Anzeigetafel mit dem Namen des Turniers (bei großen Stadien auf beiden Seiten) ----
  if (h >= 5 && el.dach !== 'zu' && el.dach !== 'glas') {
    const b = Math.min(8.5, hb * 0.46), bh = b / 2, unterDach = el.dach && el.dach !== 'offen', ty = unterDach ? h - bh * 0.1 : h + 0.85 + bh / 2, f = unterDach ? 0.86 : 0.97, bild = tafelBild(g.kurz || g.name || 'Tennis', 'Herzlich willkommen!');
    for (const s of h >= 11 ? [-1, 1] : [-1]) {
      const z = cz + s * ht * f; H.kiste(b + 0.3, bh + 0.3, 0.35, 0x20262e, cx, ty, z); for (const q of [-0.36, 0.36]) H.kiste(0.2, 2, 0.2, stahl, cx + q * b, ty - bh / 2 - 0.8, z);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b, bh), new THREE.MeshBasicMaterial({ map: bild })); m.position.set(cx, ty, z - s * 0.2); m.rotation.y = s > 0 ? Math.PI : 0; m.userData.eigen = true; formen.push(m);
    }
  }
  // ---- Eingänge, darüber der Name des Stadions ----
  for (const o of tueren) {
    const d = DREH[o.seite], vx = Math.sin(d), vz = Math.cos(d), gr = h < 3.4 ? h / 3.4 : 1;
    H.setze('portal', o.wx, 0, o.wz, d, gr, gr, gr, mischen(sitz, 0xffffff, 0.12));
    if (h >= 4.6 && el.name) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.65), new THREE.MeshStandardMaterial({ map: schildBild(el.name.replace(/ \(.*/, '')), roughness: 0.7 })); m.position.set(o.wx + vx * 0.72, 3.75, o.wz + vz * 0.72); m.rotation.y = d; m.userData.eigen = true; formen.push(m); H.kiste(5.4, 0.8, 0.3, 0xe8e6de, o.wx + vx * 0.55, 3.75, o.wz + vz * 0.55, d); }
  }
  const haupt = H.alsEine(schatten); formen.unshift(haupt);
  return { formen, haupt, hoehe };
}

// =====================================================================================================================
// Boden: Pflaster und Rasen in einem Stück. Wo was liegt, hat gelaendegruen.js ausgerechnet.
// =====================================================================================================================
// bilder = { gras, pflaster } graue Bodenbilder (oder null, solange sie nicht geladen sind)
export function gruenBoden(G, { farbe, rasen, gras, pflaster, ersatz }) {
  const n = G.nx * G.nz, d = new Uint8Array(n * 4), zahl = (w) => Math.max(0, Math.min(255, Math.round(128 + w * 21)));
  for (let i = 0; i < n; i++) { d[i * 4] = zahl(G.wert[i]); d[i * 4 + 1] = zahl(G.schatten[i]); d[i * 4 + 3] = 255; }
  const karte = new THREE.DataTexture(d, G.nx, G.nz); karte.magFilter = karte.minFilter = THREE.LinearFilter; karte.needsUpdate = true;
  const wdh = (t) => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); t.anisotropy = 8; t.needsUpdate = true; return t; };
  const bg = wdh(gras || ersatz), bp = wdh(pflaster || ersatz), lang = G.nx * G.zelle, tief = G.nz * G.zelle;
  const stoff = new THREE.MeshStandardMaterial({ roughness: 0.94 });
  stoff.userData.bilder = [karte, bg, bp];
  stoff.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, { karte: { value: karte }, bg: { value: bg }, bp: { value: bp }, ecke: { value: new THREE.Vector4(G.x0, G.z0, lang, tief) }, fWeg: { value: new THREE.Color(farbe) }, fRasen: { value: new THREE.Color(rasen) }, art: { value: G.art === 'rasen' ? 0 : G.art === 'kies' ? 1 : 2 } });
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <project_vertex>', '#include <project_vertex>\nvS = (modelMatrix * vec4(transformed, 1.0)).xz;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform sampler2D karte, bg, bp; uniform vec4 ecke; uniform vec3 fWeg, fRasen; uniform float art;')
      .replace('#include <color_fragment>', `
        vec4 k = texture2D(karte, (vS - ecke.xy) / ecke.zw);
        float w = (k.r * 255.0 - 128.0) / 21.0, wand = (k.g * 255.0 - 128.0) / 21.0;
        // zwei sehr grobe Blicke auf das Grasbild geben große helle und dunkle Flecken
        float gross = texture2D(bg, vS * 0.021).g, mittel = texture2D(bg, vS * 0.071 + 0.37).g, fein = texture2D(bg, vS * 0.17).g, nah = texture2D(bg, vS * 0.61).g;
        float franse = (nah - 0.5) * 0.5 + (mittel - 0.5) * 0.5;
        float r = smoothstep(-0.05, 0.1, w - 0.12 + franse * 0.55);
        // Wege: Pflaster mit etwas Abwechslung, am Rand eine helle Einfassung aus Steinen
        vec3 weg = fWeg * (0.52 + 0.62 * texture2D(bp, vS * 0.25).g) * (0.9 + 0.22 * mittel);
        float stein = smoothstep(-0.42, -0.36, w) * (1.0 - smoothstep(-0.08, -0.03, w)), fuge = step(0.06, fract((vS.x + vS.y) * 0.9));
        weg = mix(weg, vec3(0.62, 0.59, 0.53) * (0.72 + 0.4 * nah) * (0.75 + 0.25 * fuge), stein * 0.85);
        weg *= 1.0 - 0.10 * smoothstep(-1.6, -0.4, w) * (1.0 - stein);
        // Rasen: Farbe wechselt leicht, im Schatten der Hecken und in Senken dunkler, an sonnigen Stellen gelblicher
        vec3 ras = fRasen * (0.45 + 0.75 * fein) * (0.62 + 0.4 * nah);
        if (art < 0.5) ras *= mix(vec3(0.82, 0.92, 0.80), vec3(1.22, 1.14, 0.86), clamp(gross * 1.6 - 0.35, 0.0, 1.0));
        else ras *= 1.12 + 0.18 * (gross - 0.5);
        ras *= 0.86 + 0.14 * smoothstep(0.0, 1.2, w);
        vec3 f = mix(weg, ras, r);
        // weicher Schatten am Fuß der Mauern
        f *= mix(0.56, 1.0, smoothstep(-0.3, 2.0, wand)) * mix(0.9, 1.0, smoothstep(1.0, 5.0, wand));
        diffuseColor.rgb = f;`);
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(lang, tief).rotateX(-Math.PI / 2), stoff);
  m.position.set(G.x0 + lang / 2, 0.05, G.z0 + tief / 2); m.receiveShadow = true; m.userData.eigen = true;
  Object.assign(stoff, { polygonOffset: true, polygonOffsetFactor: 8.4, polygonOffsetUnits: 126 });
  return m;
}
export { bausatzStoff };
