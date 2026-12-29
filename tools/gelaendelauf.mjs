// Läuft auf den Turniergeländen von jeder Tür zu jeder anderen und meldet, wo die Figur hängen bleibt.
// Gerechnet wird genauso wie in „update“ in js/anlage.js – nur ohne Bild. Wer dort etwas ändert, ändert es hier mit.
//   node tools/gelaendelauf.mjs          alle großen Gelände und jedes sechste kleine
//   node tools/gelaendelauf.mjs 1        wirklich alle (dauert ein paar Minuten)
import { planVon, GELAENDE_LISTE, planAus, gelaendeFuer } from '../js/gelaende.js';
import { KLEINE_TURNIERE } from '../js/kleinetour.js';
import { gitterBauen, frei, sicht, weg } from '../js/wege.js';

const JEDES = Number(process.argv[2]) || 6, TEMPO = 4, DT = 1 / 30, LANGE = 80;      // 80 Sekunden reichen für jeden Weg
const mitte = (x, x0, zelle) => x0 + (Math.floor((x - x0) / zelle) + 0.5) * zelle;

// Von p nach (zx, zz) laufen. Liefert true, wenn die Figur ankommt.
function laufe(G, p, zx, zz) {
  let w = weg(G, p.x, p.z, zx, zz), haengt = 0;
  if (!w) return false;
  const ziel = w[w.length - 1];
  for (let zeit = 0; zeit < LANGE; zeit += DT) {
    const abstand = () => Math.hypot(w[0].x - p.x, w[0].z - p.z);
    while (w.length > 1 && (abstand() < 0.12 || (abstand() < 0.7 && sicht(G, p.x, p.z, w[1].x, w[1].z)))) w.shift();
    const weit = abstand();
    if (w.length === 1 && weit < 0.15) return true;
    const v = w.length > 1 ? TEMPO : Math.min(TEMPO, weit * 2.5 + 0.4);
    const nx = p.x + (w[0].x - p.x) / weit * v * DT, nz = p.z + (w[0].z - p.z) / weit * v * DT, ax = p.x, az = p.z;
    if (haengt > 0.25) {
      // festgehangen: in die Mitte des Kästchens rücken und neu suchen
      const dx = mitte(p.x, G.x0, G.zelle) - p.x, dz = mitte(p.z, G.z0, G.zelle) - p.z, l = Math.hypot(dx, dz), s = Math.min(l, 2 * DT);
      if (l > 0.02) { p.x += dx / l * s; p.z += dz / l * s; }
      else { w = weg(G, p.x, p.z, ziel.x, ziel.z) || w; haengt = 0; }
      continue;
    }
    if (frei(G, nx, nz)) { p.x = nx; p.z = nz; }
    else if (frei(G, nx, p.z)) p.x = nx;
    else if (frei(G, p.x, nz)) p.z = nz;
    haengt = Math.hypot(p.x - ax, p.z - az) < 0.3 * v * DT ? haengt + DT : 0;
  }
  return false;
}

const orte = [...GELAENDE_LISTE.map((id) => [id, planVon(id)]),
  ...KLEINE_TURNIERE.filter((_, i) => i % JEDES === 0).map((t) => [t.city, planAus(gelaendeFuer(t))])];
let wege = 0, fest = 0;
for (const [name, plan] of orte) {
  const G = gitterBauen(plan.g.rand, plan.sperren);
  plan.orte.forEach((von, a) => plan.orte.forEach((nach, b) => {
    if (a === b) return;
    // ein kleines Stück neben der Tür starten, jedes Mal ein anderes
    const p = { x: von.tx + ((a * 7 + b) % 5 - 2) * 0.3, z: von.tz + ((a + b * 3) % 5 - 2) * 0.3 };
    if (!frei(G, p.x, p.z)) { p.x = von.tx; p.z = von.tz; }
    wege++;
    if (!laufe(G, p, nach.tx, nach.tz)) { fest++; console.log(`✗ ${name}: von „${von.id}“ nach „${nach.id}“ hängt bei ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); }
  }));
}
console.log(`${orte.length} Gelände, ${wege} Wege von Tür zu Tür gelaufen.`);
console.log(fest ? `${fest}-mal hängen geblieben` : 'Alles in Ordnung.');
process.exit(fest ? 1 : 0);
