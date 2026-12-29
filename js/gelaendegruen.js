// Powershot – Wege, Rasen und alles, was dort wächst und steht (ohne three.js, in node testbar).
//
// Früher war der Boden eines Turniergeländes eine einzige große Pflaster-Platte. Hier rechnet das Spiel aus, wo die Leute
// wirklich gehen: Von jeder Tür führt der kürzeste Weg zu den nächsten Türen. Dort und rund um jedes Gebäude liegt Pflaster,
// überall sonst wächst Rasen (in der Wüste liegt Kies, im Winter Schnee). Auf den Rasen kommen Büsche und Bäume,
// an die Wege Bänke, Laternen und Blumenbeete, und um das ganze Gelände läuft eine Hecke.
//
// gruenPlanen(plan) hängt an den Lageplan: plan.gruen = { nx, nz, x0, z0, zelle, wert, schatten, art, baeume, buesche, beete, baenke, laternen, eimer, hecken }
//   wert     = je Kästchen die Entfernung vom Wegrand in Metern (über 0 = Rasen, unter 0 = Weg)
//   schatten = je Kästchen die Entfernung zum nächsten Gebäude (für den weichen Schatten am Fuß der Mauern)
import { gitterBauen, weg, frei } from './wege.js';

// ---- Zahlen zum Einstellen (Meter) ----
const ZELLE = 0.5;               // so fein ist das Bild vom Boden
const WEG_KLEIN = 1.6, WEG_GROSS = 2.8;      // halbe Breite eines Wegs (kleine Turniere, große Turniere mit vielen Leuten)
const RAND_COURT = 10, RAND_STADION = 5, RAND_HAUS = 2.0, RAND_PLATZ = 1.7, RAND_TUER = 2.6;      // so viel Pflaster liegt rundherum
const BANK_ALLE = 17, BUSCH_ABSTAND = 5, BAUM_ABSTAND = 7.5;
const WEIT = 6;                  // weiter weg vom Weg rechnen wir nicht genau

export function gruenPlanen(plan, saat = 1) {
  const g = plan.g, r = g.rand;
  if (g.zuFuss) return null;                                     // das Städtchen hat Straßen und Häuserblocks
  let s = (saat * 7919 + Math.round((r.x1 - r.x0) * 131 + (r.z1 - r.z0) * 17)) % 2147483647 || 1;
  const zf = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const WEG_HALB = g.klein ? WEG_KLEIN : WEG_GROSS;
  const x0 = r.x0 - 3, z0 = r.z0 - 3, nx = Math.ceil((r.x1 - r.x0 + 6) / ZELLE), nz = Math.ceil((r.z1 - r.z0 + 6) / ZELLE);
  const wert = new Float32Array(nx * nz).fill(WEIT), schatten = new Float32Array(nx * nz).fill(WEIT);
  // Eine Entfernung eintragen: nur die Kästchen in der Nähe ausrechnen
  const eintragen = (feld, ax, az, bx, bz, luft, wie) => {
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - luft - x0) / ZELLE)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + luft - x0) / ZELLE));
    const k0 = Math.max(0, Math.floor((Math.min(az, bz) - luft - z0) / ZELLE)), k1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + luft - z0) / ZELLE));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const d = wie(x0 + (i + 0.5) * ZELLE, z0 + (k + 0.5) * ZELLE), n = k * nx + i; if (d < feld[n]) feld[n] = d; }
  };
  const kasten = (feld, e, rand, rund = false) => {
    const hb = e.b / 2, ht = e.t / 2;
    eintragen(feld, e.x - hb, e.z - ht, e.x + hb, e.z + ht, rand + WEIT, rund
      ? (x, z) => { const q = Math.hypot((x - e.x) / hb, (z - e.z) / ht); return (q - 1) * Math.min(hb, ht) - rand; }
      : (x, z) => { const dx = Math.abs(x - e.x) - hb, dz = Math.abs(z - e.z) - ht; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(0, Math.max(dx, dz)) - rand; });
  };
  // 1. Rund um alles, was fest steht, liegt Pflaster
  for (const el of plan.teile) {
    if (el.a === 'stadion') { const rund = el.form === 'oval' || el.form === 'rund'; kasten(wert, el, el.ort === 'court' && !g.klein ? RAND_COURT : el.h < 6 ? 3 : RAND_STADION, rund); kasten(schatten, el, 0, rund); }
    else if (el.a === 'haus') { kasten(wert, el, RAND_HAUS); kasten(schatten, el, 0); }
    else if (el.a === 'plaetze') kasten(wert, el, RAND_PLATZ);
    else if (el.a === 'zelte') kasten(wert, { x: el.x, z: el.z + 1, b: el.b + 6, t: 8 }, 0.6);
    else if (el.a === 'schirme' && !el.linie) kasten(wert, { x: el.x, z: el.z, b: (el.b || 4) + 2, t: (el.t || 4) + 2 }, 0.4);
    else if (el.a === 'flaeche' && (el.e || 1) >= 2 && !(istGruen(el.farbe) && !el.modell)) kasten(wert, el, el.wasser ? 1.8 : 0.9, !!el.rund);
    else if (el.a === 'strasse' || el.a === 'auto') kasten(wert, { x: el.x, z: el.z, b: el.b || 4, t: el.t || 4 }, 1.4);
    else if (el.a === 'autos') kasten(wert, { x: el.x, z: el.z, b: (el.b || 4) + 5, t: 7 }, 1);
    else if (el.a === 'leinwand' && el.b > 1) kasten(wert, { x: el.x, z: el.z, b: el.b, t: 4 }, 0.8);
    else if (el.a === 'fahnen') kasten(wert, { x: el.x + el.n * 0.8, z: el.z, b: el.n * 1.6, t: 1 }, 0.8);
    else if (['kugel', 'obelisk', 'bogen', 'statuen'].includes(el.a)) kasten(wert, { x: el.x, z: el.z, b: el.b || (el.r || 1.5) * 2, t: el.t || (el.r || 1.5) * 2 }, 3.5, el.a === 'kugel');
  }
  for (const o of plan.orte) { const rr = RAND_TUER; eintragen(wert, o.tx, o.tz, o.tx, o.tz, rr + WEIT, (x, z) => Math.hypot(x - o.tx, z - o.tz) - rr); }
  // 2. Wege von Tür zu Tür: jede Tür mit der nächsten schon verbundenen (so entsteht ein Netz ohne Lücken), dazu ein paar Abkürzungen
  const gitter = gitterBauen(r, plan.sperren), wege = [];
  const pk = plan.orte.filter((o) => frei(gitter, o.tx, o.tz)).map((o) => ({ x: o.tx, z: o.tz }));
  const zieh = (a, b) => {
    const w = weg(gitter, a.x, a.z, b.x, b.z);
    if (!w) return;
    let v = a;
    for (const p of w) { const q = v, dx = p.x - q.x, dz = p.z - q.z, l2 = dx * dx + dz * dz || 1; eintragen(wert, q.x, q.z, p.x, p.z, WEG_HALB + WEIT, (x, z) => { const t = Math.max(0, Math.min(1, ((x - q.x) * dx + (z - q.z) * dz) / l2)); return Math.hypot(x - q.x - t * dx, z - q.z - t * dz) - WEG_HALB; }); wege.push([q, p]); v = p; }
  };
  if (pk.length) {
    const drin = [pk[0]], rest = pk.slice(1), nah = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    while (rest.length) {
      let best = 1e9, bi = 0, bj = 0;
      rest.forEach((p, i) => drin.forEach((q, j) => { const d = nah(p, q); if (d < best) { best = d; bi = i; bj = j; } }));
      const p = rest.splice(bi, 1)[0]; if (best > 1.5) zieh(drin[bj], p); drin.push(p);
    }
    pk.forEach((p, i) => { const l = pk.filter((q) => q !== p).sort((a, b) => nah(a, p) - nah(b, p)); if (l[2] && i % 2 === 0) zieh(p, l[2]); });
  }
  // 3. Winzige Rasenflecken weglassen: Bleibt nirgends in der Nähe genug Platz, wird auch das Pflaster
  const mitte = (i, k) => (i < 0 || k < 0 || i >= nx || k >= nz ? 0 : wert[k * nx + i]);
  const gross = new Uint8Array(nx * nz), schau = [];
  for (let n = 0; n < wert.length; n++) if (wert[n] > 1.5) { gross[n] = 1; schau.push(n); }
  for (let a = 0; a < schau.length; a++) { const n = schau[a], i = n % nx, k = (n - i) / nx; for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, kk = k + dk; if (ii < 0 || kk < 0 || ii >= nx || kk >= nz) continue; const m = kk * nx + ii; if (!gross[m] && wert[m] > 0) { gross[m] = 1; schau.push(m); } } }
  for (let n = 0; n < wert.length; n++) if (wert[n] > 0 && !gross[n]) wert[n] = -0.4;
  // Wiesen aus dem Lageplan sind immer Rasen – und gehen ohne harte Kante in den übrigen Rasen über
  for (const el of plan.teile) if (el.a === 'flaeche' && !el.wasser && (el.e || 1) >= 2 && istGruen(el.farbe) && !el.modell && !el.strasse) {
    el.imRasen = true;
    const i0 = Math.max(0, Math.floor((el.x - el.b / 2 - x0) / ZELLE)), i1 = Math.min(nx - 1, Math.ceil((el.x + el.b / 2 - x0) / ZELLE)), k0 = Math.max(0, Math.floor((el.z - el.t / 2 - z0) / ZELLE)), k1 = Math.min(nz - 1, Math.ceil((el.z + el.t / 2 - z0) / ZELLE));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const dx = el.b / 2 - Math.abs(x0 + (i + 0.5) * ZELLE - el.x), dz = el.t / 2 - Math.abs(z0 + (k + 0.5) * ZELLE - el.z), n = k * nx + i;
      wert[n] = Math.max(wert[n], Math.min(WEIT, Math.min(dx, dz) + 0.1));
    }
  }
  const wieWeit = (x, z) => mitte(Math.floor((x - x0) / ZELLE), Math.floor((z - z0) / ZELLE));

  // 4. Was wächst und steht dort?
  const art = g.fichte && /snow|schnee/i.test(String(g.wetter)) ? 'schnee' : hell(g.umland) > 0.88 ? 'schnee' : g.stil === 'wueste' ? 'kies' : 'rasen';
  const G = { nx, nz, x0, z0, zelle: ZELLE, wert, schatten, art, baeume: [], buesche: [], beete: [], baenke: [], laternen: [], eimer: [], hecken: [] };
  const belegt = [];
  for (const l of plan.punkte.values()) for (const [x, z] of l) belegt.push([x, z, 1.8]);
  const passt = (x, z, d) => belegt.every(([a, b, e]) => Math.hypot(a - x, b - z) > d + e) && frei(gitter, x, z) && x > r.x0 + 1.5 && x < r.x1 - 1.5 && z > r.z0 + 1.5 && z < r.z1 - 1.5;
  const sperre = (x, z, b, t, rund) => { belegt.push([x, z, Math.max(b, t) / 2]); plan.sperren.push({ x, z, b, t, rund }); };
  // Bänke, Laternen und Beete stehen im Rasen, gleich neben dem Weg, und schauen zum Weg
  let seit = BANK_ALLE * 0.6, nr = 0;
  for (const [a, b] of wege) {
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
    for (let q = 0; q < l; q += 1) {
      seit++;
      if (seit < BANK_ALLE / 3) continue;
      for (const seite of zf() < 0.5 ? [1, -1] : [-1, 1]) {
        const d = WEG_HALB + 0.85, x = a.x + ux * q - uz * seite * d, z = a.z + uz * q + ux * seite * d;
        if (wieWeit(x, z) < 0.3 || wieWeit(x, z) > 1.6 || !passt(x, z, 1.3) || plan.orte.some((o) => Math.hypot(o.tx - x, o.tz - z) < 3.4)) continue;
        const dreh = Math.atan2(uz * seite, -ux * seite), quer = Math.abs(ux) < 0.5;
        const was = nr++ % 3;
        if (was === 0) { G.baenke.push([x, z, dreh]); G.eimer.push([x + ux * 1.35, z + uz * 1.35]); sperre(x, z, quer ? 0.8 : 2, quer ? 2 : 0.8); sperre(x + ux * 1.35, z + uz * 1.35, 0.5, 0.5); }
        else if (was === 1) { G.laternen.push([x, z, dreh]); sperre(x, z, 0.4, 0.4); }
        else { G.beete.push([x, z, dreh]); sperre(x, z, quer ? 1.1 : 2, quer ? 2 : 1.1); }
        seit = 0; break;
      }
    }
  }
  // Büsche und zusätzliche Bäume, nur mitten im Rasen
  const flaeche = (r.x1 - r.x0) * (r.z1 - r.z0);
  for (let i = 0; i < flaeche / 9; i++) {
    const x = r.x0 + zf() * (r.x1 - r.x0), z = r.z0 + zf() * (r.z1 - r.z0), w = wieWeit(x, z);
    if (w > 1.9 && G.baeume.length < 70 && passt(x, z, BAUM_ABSTAND / 2)) { G.baeume.push([x, z, 0.75 + zf() * 0.35]); sperre(x, z, 0.6, 0.6, true); belegt[belegt.length - 1][2] = BAUM_ABSTAND / 2; }
    else if (w > 1.0 && G.buesche.length < 130 && passt(x, z, 1.2)) { const n = 1 + Math.floor(zf() * 3); for (let k = 0; k < n; k++) { const bx = x + (k ? (zf() - 0.5) * 1.5 : 0), bz = z + (k ? (zf() - 0.5) * 1.5 : 0); if (wieWeit(bx, bz) > 0.6) G.buesche.push([bx, bz, zf() * 6.28, 0.7 + zf() * 0.6]); } sperre(x, z, 1.5, 1.5, true); belegt[belegt.length - 1][2] = BUSCH_ABSTAND / 2; }
  }
  // 5. Die Hecke rund um das Gelände – mit Lücken, wo eine Straße hindurchgeht, wo Wasser ist oder schon etwas steht
  const meer = plan.teile.some((e) => e.a === 'meer');
  const stoert = (x, z) => plan.teile.some((e) => {
    if (['baeume', 'schirme', 'statuen', 'fahnen', 'autos', 'zelte', 'meer', 'tuerme'].includes(e.a) || !(e.b > 0) || !(e.t > 0)) return false;
    return Math.abs(x - e.x) < e.b / 2 + 1.6 && Math.abs(z - e.z) < e.t / 2 + 1.2;
  }) || plan.teile.some((e) => e.a === 'tuerme' && e.p.some(([a, b, bb, tt]) => Math.abs(x - a) < bb / 2 + 1 && Math.abs(z - b) < tt / 2 + 1)) || [...plan.punkte.values()].some((l) => l.some(([a, b]) => Math.hypot(a - x, b - z) < 1.1));
  // Hat der Lageplan auf dieser Seite schon selbst eine Hecke, kommt keine zweite dazu
  const reihe = (ax, az, bx, bz, dreh) => {
    if (plan.teile.some((e) => e.a === 'hecke' && (dreh ? e.t > e.b && e.t > (r.z1 - r.z0) * 0.5 && Math.abs(e.x - ax) < 9 : e.b > e.t && e.b > (r.x1 - r.x0) * 0.5 && Math.abs(e.z - az) < 9))) return;
    const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (!stoert(x, z)) G.hecken.push([x, z, dreh, l / n / 2]); } };
  const a = 1.2;
  reihe(r.x0 - a, r.z0 - a, r.x1 + a, r.z0 - a, 0); if (!meer) reihe(r.x0 - a, r.z1 + a, r.x1 + a, r.z1 + a, 0);
  reihe(r.x0 - a, r.z0 - a, r.x0 - a, r.z1 + a, Math.PI / 2); reihe(r.x1 + a, r.z0 - a, r.x1 + a, r.z1 + a, Math.PI / 2);
  plan.gruen = G;
  return G;
}
const istGruen = (f) => { const r = f >> 16 & 255, g = f >> 8 & 255, b = f & 255; return g > r * 1.15 && g > b * 1.15; };
// Wie hell ist eine Farbe? (0 = schwarz, 1 = weiß)
function hell(f) { return ((f >> 16 & 255) * 0.3 + (f >> 8 & 255) * 0.59 + (f & 255) * 0.11) / 255; }
