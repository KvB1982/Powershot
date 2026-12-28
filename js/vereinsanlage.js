// Powershot – die Anlagen der kleinen Turniere. So merkt man in der Karriere, wie man aufsteigt:
//   ITF und Liga: ein Tennisverein mit Vereinsheim und Terrasse, kleine Alu-Tribünen, ein Nachbarplatz, Hecken und Bäume.
//                 Es gibt drei Vereinsheime: mit Ziegeldach, am Mittelmeer weiß mit Bögen, in den Bergen eine Holzhütte.
//   Challenger:   Tribünen aus Stahlrohr auf allen vier Seiten, weiße Zelte, Imbisswagen, Fahnen und eine Reporter-Kabine.
//   Danach kommt das große Stadion (stadium.js).
//
// Die Modelle sind mit Blender gebaut: tools/blender/vereinsanlage.py und challenger.py (dort kann man alles ändern).
// Die Schatten in den Ecken hat Blender schon in die Farben gemalt – das kostet das iPad nichts.
// Mit ?altetribuene in der Adresse sieht man zum Vergleich wieder die Beton-Tribünen.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ladeModelle, modell } from './gelaendemodelle.js';
import { gelaendeFuer } from './gelaende.js';

const VEREIN_BIS = 0.12;        // bis zu so viel Zuschauer-Andrang (def.zuschauer) spielt man auf der Vereinsanlage
const CHALLENGER_BIS = 0.5;     // bis hierher auf der Challenger-Anlage, darüber im Stadion
const SITZ_FARBEN = [0x2f6fb5, 0x2f8f6a, 0xe07b2c, 0xc8463c, 0x3a4f9a, 0xe0b030];      // Sitzschalen: jede Stadt hat ihre Farbe
const MODELL_BAEUME = 9;        // so viele Bäume (die nächsten am Platz) sind richtige 3D-Modelle, der Rest sind zwei gekreuzte Bilder
const FLACH = { laub: [0.98, 1.47], palme: [0.7, 1.05], pinie: [0.98, 1.47], zypresse: [0.667, 1] };   // Breite und Höhe der Baum-Bilder
const BAUM_HOCH = { laub: 6.6, palme: 7.2, pinie: 8, zypresse: 7 };
const METER = { gras: 6, weg: 4, hecke: 2.2 };       // so breit ist ein Bodenbild in echt

const ALT = typeof location !== 'undefined' && /[?&]altetribuene\b/.test(location.search);
export const istVerein = (def) => !ALT && (def.zuschauer ?? 1) <= CHALLENGER_BIS;            // Verein oder Challenger
export const istChallenger = (def) => (def.zuschauer ?? 1) > VEREIN_BIS;

// Jede Stadt hat eine Zahl (aus den Buchstaben ihres Namens). Daraus folgt: gespiegelt oder nicht, welche Sitzfarbe.
const stadtZahl = (def) => [...(def.city || '')].reduce((n, c) => n + c.charCodeAt(0), 0);
export const spiegel = (def) => (stadtZahl(def) % 2 ? -1 : 1);

// Welches Modell? Der Baustil der Gegend steht im Turniergelände (js/gelaende.js, js/gelaendeklein.js)
const BERGE = ['Bolzano', 'Überlingen', 'Bad Schussenried', 'Allershausen', 'Maribor', 'Kuršumlijska Banja'];      // hier passt eine Holzhütte
export function anlageArt(def) {
  if (istChallenger(def)) return 'challenger';
  const stil = (gelaendeFuer(def) || {}).stil;
  if (stil === 'alpen' || BERGE.includes(def.city)) return 'vereinsanlage_holz';
  return stil === 'mittelmeer' || stil === 'wueste' || def.city === 'Tanger' ? 'vereinsanlage_sued' : 'vereinsanlage';
}

const geladen = {};                     // Name → Versprechen, dass die Teile kommen (null = Datei fehlt)
const lade = (art) => (geladen[art] = geladen[art] || Promise.all([
  new GLTFLoader().loadAsync(`assets/${art}.glb`),
  fetch(`assets/${art}.json`).then((r) => r.json()),
]).then(([gltf, liste]) => {
  const teile = {};
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name.replace('PS_', ''), geo = o.geometry;
    // Gepackte Zahlen in echte Meter umrechnen
    const p = geo.attributes.position, z = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); z.set([v.x, v.y, v.z], i * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(z, 3));
    if (METER[name]) {
      // Bodenbild auflegen: Die Stelle auf der Wiese sagt, welches Stück vom Bild man sieht
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) uv.set([(z[i * 3] + z[i * 3 + 1] * 0.6) / METER[name], (z[i * 3 + 2] + z[i * 3 + 1] * 0.8) / METER[name]], i * 2);
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    geo.computeBoundingSphere();
    geo.userData.shared = true;             // bleibt da, wenn das Stadion neu gebaut wird
    teile[name] = geo;
  });
  return { teile, ...liste };
}).catch((e) => { console.warn(`Anlage „${art}“ konnte nicht geladen werden:`, e); delete geladen[art]; return null; }));

// Baut die Anlage in die Gruppe G. Antwort: Liste der Plätze, auf denen Zuschauer sitzen – oder null, wenn das Modell fehlt.
export async function vereinBauen(G, def, { quality, night }) {
  const g = gelaendeFuer(def) || {}, art = FLACH[g.baum] ? g.baum : 'laub', einfach = quality === 'niedrig';
  const namen = ['boden_gras', 'boden_pflaster', `baum_${art}_flach`];
  if (!einfach) namen.push('baum_' + art);
  const [daten] = await Promise.all([lade(anlageArt(def)), ladeModelle(namen)]);
  if (!daten) return null;
  const th = def.theme, anlage = new THREE.Group();
  const bild = (n) => { const b = modell(n); if (b) b.userData.shared = true; return b; };
  const trocken = art === 'palme';                                   // im warmen Süden ist die Wiese heller und gelber
  const farbe = {
    anlage: 0xffffff, turnier: th.wall, platz: th.court,
    gras: trocken ? 0xb9b878 : 0x83b85c, weg: trocken ? 0xe6d3ad : 0xd2c6b0, hecke: trocken ? 0x7f9a55 : 0x5f9148, fenster: 0x4a6470,
  };
  for (const [name, geo] of Object.entries(daten.teile)) {
    const boden = name === 'gras' || name === 'hecke' ? bild('boden_gras') : name === 'weg' ? bild('boden_pflaster') : null;
    const mat = new THREE.MeshStandardMaterial({ color: farbe[name] ?? 0xffffff, vertexColors: true, map: boden, roughness: name === 'fenster' ? 0.25 : 0.9 });
    if (boden) mat.color.multiplyScalar(1.25);                       // das graue Bild macht dunkler – das gleichen wir aus
    if (name === 'turnier') { const c = {}; mat.color.getHSL(c); mat.color.setHSL(c.h, Math.min(1, c.s * 1.1), Math.max(c.l, 0.3)); }   // Stoff: nie zu dunkel
    if (name === 'fenster' && night) { mat.color.set(0x000000); mat.emissive.set(0xffd08a); mat.emissiveIntensity = 1.1; }              // abends brennt Licht
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = !einfach && name !== 'fenster';
    anlage.add(m);
  }
  // Bäume: die nächsten als Modell, die hinteren als Bild
  const liste = daten.baeume.map((b, i) => [...b, i]).sort((a, b) => Math.hypot(a[0], a[1] + 14) - Math.hypot(b[0], b[1] + 14));
  const bm = einfach ? null : modell('baum_' + art), flach = bild(`baum_${art}_flach`), hilf = new THREE.Object3D();
  const viele = (geo, mat, bs) => {
    const im = new THREE.InstancedMesh(geo, mat, bs.length);
    bs.forEach(([x, z, gr, i], n) => { hilf.position.set(x, 0, z); hilf.rotation.y = i * 2.4; hilf.scale.setScalar(gr * 0.8); hilf.updateMatrix(); im.setMatrixAt(n, hilf.matrix); });
    im.computeBoundingSphere();
    anlage.add(im);
  };
  const nah = bm ? liste.splice(0, MODELL_BAEUME) : [];
  if (bm) {
    bm.geo.userData.shared = true;
    if (bm.mat.map) bm.mat.map.userData.shared = true;
    viele(bm.geo, bm.mat.clone(), nah);
  }
  if (flach) {
    const [b, h] = FLACH[art].map((k) => k * BAUM_HOCH[art]);
    for (const d of [0, Math.PI / 2]) {
      viele(new THREE.PlaneGeometry(b, h).translate(0, h / 2, 0).rotateY(d),
        new THREE.MeshBasicMaterial({ map: flach, alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color().setScalar(night ? 0.5 : 1.3) }), liste);
    }
  }
  // Damit nicht jede Anlage gleich aussieht, liegt die Anlage mal so und mal andersherum (hängt an der Stadt)
  const zahl = stadtZahl(def), s = spiegel(def);
  anlage.name = 'verein';
  anlage.scale.x = s;
  G.add(anlage);
  // Sitzschalen auf den Tribünen der Challenger-Anlage: eine Fläche und eine Lehne, alle zusammen in zwei Schritten gemalt
  const schalen = daten.schalen || 0;
  if (schalen) {
    const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(SITZ_FARBEN[zahl % SITZ_FARBEN.length]).multiplyScalar(night ? 0.8 : 1) });
    for (const [b, h, t, hoch, zurueck] of [[0.46, 0.05, 0.4, 0.17, 0], [0.46, 0.36, 0.05, 0.36, 0.2]]) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(b, h, t), mat, schalen);
      daten.plaetze.slice(0, schalen).forEach(([x, y, z, nx, nz], i) => {
        hilf.rotation.y = Math.atan2(nx, nz); hilf.scale.setScalar(1);
        hilf.position.set(x - nx * zurueck, y + hoch, z - nz * zurueck); hilf.updateMatrix(); im.setMatrixAt(i, hilf.matrix);
      });
      im.computeBoundingSphere();
      anlage.add(im);
    }
  }
  // Zuschauer: Familie, Freunde und Vereinsleute. Ein bisschen voller als auf den alten Tribünen, weil es hier viel weniger Plätze gibt.
  const voll = (schalen ? 0.25 + (def.zuschauer ?? 0) : Math.min(0.75, 0.3 + (def.zuschauer ?? 0) * 2.5)) * (einfach ? 0.6 : 1);
  return daten.plaetze.filter(() => Math.random() < voll).map(([x, y, z, nx, nz]) => ({ x: x * s, y, z, nx: nx * s, nz }));
}
