// Powershot – der Bausatz für die Turniergelände.
//
// In assets/gelaende/bausatz.glb liegen rund 80 kleine Einzelteile, gebaut mit Blender (tools/blender/gelaendebausatz.py):
// ein Stück Hauswand, ein Stück Dach, ein Baum, ein Sonnenschirm … Hier werden sie geladen und wie Klemmbausteine
// zusammengesetzt. Dafür gibt es den „Haufen“: Man legt Teile hinein (setze) und macht am Ende daraus
//   alsEine()  – EINE feste Form (für ein Haus oder ein Stadion: viele verschiedene Teile, die nur einmal vorkommen), oder
//   alsViele() – je Teil eine Form, die viele Male gezeichnet wird (für Bäume, Zäune, Schirme).
//
// Alle Teile benutzen dasselbe Material. In der Farbe jeder Ecke steckt eine vierte Zahl (die „Art“):
//   1 = feste Farbe · etwa 0,66 = bekommt die Farbe, die man bei setze(…) nennt · 0 = Glas oder Lampe (leuchtet nachts).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DATEI = 'assets/gelaende/bausatz.glb';
const uhr = { nacht: { value: 0 }, nah: { value: 0 } };           // 0 = heller Tag, 1 = tiefe Nacht (dann leuchten Fenster und Lampen)
// Bäume und Laternen, die näher als so viele Meter vor der Kamera stehen, werden löchrig und verschwinden: Sonst verdeckt ein Baum die eigene Figur
export const nahSetzen = (m) => { uhr.nah.value = m; };
export const nachtSetzen = (k) => { uhr.nacht.value = k; };

// Ein kleines Bild voller Flecken: Damit sehen Putz, Holz und Stein aus der Nähe nicht wie glattes Plastik aus
function kornBild() {
  const b = document.createElement('canvas'); b.width = b.height = 128;
  const s = b.getContext('2d'); let z = 4711;
  const zf = () => { z = (z * 1103515245 + 12345) & 0x7fffffff; return z / 0x7fffffff; };
  s.fillStyle = '#808080'; s.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) { const x = zf() * 128, y = zf() * 128, r = 10 + zf() * 22, h = zf() < 0.5; for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { const g = s.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, h ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)'); g.addColorStop(1, 'rgba(128,128,128,0)'); s.fillStyle = g; s.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  for (let i = 0; i < 5200; i++) { s.fillStyle = zf() < 0.5 ? `rgba(255,255,255,${zf() * 0.22})` : `rgba(0,0,0,${zf() * 0.22})`; s.fillRect(Math.floor(zf() * 128), Math.floor(zf() * 128), 1, 1); }
  const t = new THREE.CanvasTexture(b); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
let stoff = null;
export function bausatzStoff() {
  if (stoff) return stoff;
  stoff = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, vertexColors: true });
  const korn = { value: kornBild() };
  stoff.onBeforeCompile = (p) => {
    p.uniforms.nacht = uhr.nacht; p.uniforms.nah = uhr.nah; p.uniforms.korn = korn;
    p.vertexShader = p.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vArt; varying float vKopie; varying vec3 vWo; varying vec3 vNo;')
      .replace('#include <color_vertex>', `
        vColor = color; vArt = color.a; vKopie = 0.0;
        #ifdef USE_INSTANCING
          vKopie = 1.0;
        #endif
        #ifdef USE_INSTANCING_COLOR
          if (color.a > 0.4 && color.a < 0.85) vColor.rgb *= instanceColor.rgb;      // „bunt“: umfärben
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wo = vec4(transformed, 1.0); vec3 no = objectNormal;
        #ifdef USE_INSTANCING
          wo = instanceMatrix * wo; no = mat3(instanceMatrix) * no;
        #endif
        vWo = (modelMatrix * wo).xyz; vNo = normalize(mat3(modelMatrix) * no);`);
    p.fragmentShader = p.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float nacht; uniform float nah; uniform sampler2D korn; varying float vArt; varying float vKopie; varying vec3 vWo; varying vec3 vNo; float glanz = 0.0;')
      .replace('#include <color_fragment>', `
          if (nah > 0.0 && vKopie > 0.5) {
            // Punkt für Punkt ausblenden (ein festes Muster auf dem Bildschirm, das kostet fast nichts)
            float da = (distance(cameraPosition, vWo) - nah * 0.6) / (nah * 0.4);
            if (da < fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(0.0671, 0.00584))))) discard;
          }
        diffuseColor.rgb *= vColor.rgb;
        if (vArt < 0.3) {
          // Glas: von vorn dunkel, flach angeschaut spiegelt es den Himmel
          vec3 blick = normalize(cameraPosition - vWo);
          float flach = pow(1.0 - abs(dot(blick, normalize(vNo))), 3.0), streif = 0.5 + 0.5 * sin(vWo.x * 0.7 + vWo.z * 0.7 + vWo.y * 1.3);
          glanz = 1.0;
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.42 + 0.22 * streif), vec3(0.60, 0.74, 0.88), 0.12 + 0.6 * flach);
        } else {
          vec2 st = abs(vNo.y) > 0.6 ? vWo.xz : vec2(vWo.x + vWo.z, vWo.y);
          float k = texture2D(korn, st * 0.55).r * 0.6 + texture2D(korn, st * 0.083).r * 0.4;
          diffuseColor.rgb *= 0.72 + 0.56 * k;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (glanz > 0.5) {
          // Nachts brennt hinter etwa zwei von drei Fenstern Licht
          vec3 feld = floor(vWo / 2.9); float an = step(0.34, fract(sin(dot(feld, vec3(12.98, 78.23, 37.7))) * 43758.5));
          float lampe = step(0.75, vColor.r) * step(0.6, vColor.g);
          totalEmissiveRadiance += vec3(1.0, 0.74, 0.40) * nacht * max(an * 0.75, lampe * 1.6);
        }`);
  };
  return stoff;
}

let teile = null, laeuft = null;
export const bausatz = () => teile;            // Map: Name → Form (null, solange nichts geladen ist)
export function ladeBausatz() {
  if (teile) return Promise.resolve(teile);
  return laeuft || (laeuft = new GLTFLoader().loadAsync(DATEI).then((gltf) => {
    const da = new Map();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => {
      if (!m.isMesh) return;
      // gepackte Zahlen in Meter umrechnen; die Farben bleiben gepackt
      const a = m.geometry.attributes, n = a.position.count, geo = new THREE.BufferGeometry(), v = new THREE.Vector3();
      const ort = new Float32Array(n * 3), no = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld).toArray(ort, i * 3); v.fromBufferAttribute(a.normal, i).normalize().toArray(no, i * 3); }
      const farbe = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { farbe[i * 4] = a.color.getX(i) * 255 + 0.5; farbe[i * 4 + 1] = a.color.getY(i) * 255 + 0.5; farbe[i * 4 + 2] = a.color.getZ(i) * 255 + 0.5; farbe[i * 4 + 3] = a.color.getW(i) * 255 + 0.5; }
      geo.setAttribute('position', new THREE.BufferAttribute(ort, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(no, 3)); geo.setAttribute('color', new THREE.BufferAttribute(farbe, 4, true));
      geo.setIndex(m.geometry.index); geo.computeBoundingBox(); geo.computeBoundingSphere();
      da.set(m.name, geo);
      m.material.dispose();
    });
    teile = da;
    return teile;
  }));
}

const _o = new THREE.Object3D(), _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Matrix3();
export class Haufen {
  constructor() { this.liste = []; }
  // Ein Teil hinlegen: Stelle, Drehung um die Hochachse, Größe (breit, hoch, tief), Farbe für alles „Bunte“
  setze(name, x, y, z, dreh = 0, sx = 1, sy = sx, sz = sx, farbe = 0xffffff) {
    const geo = teile && teile.get(name);
    if (!geo) return this;
    _o.position.set(x, y, z); _o.rotation.set(0, dreh, 0); _o.scale.set(sx, sy, sz); _o.updateMatrix();
    this.liste.push({ name, geo, m: _o.matrix.clone(), farbe });
    return this;
  }
  // Eine selbst gerechnete Form dazulegen (keine aus dem Bausatz): ecken = [x, y, z, …] je drei Punkte ein Dreieck.
  // farbe = eine Farbe für alles · art: 1 = fest, 0 = Glas (leuchtet nachts)
  roh(ecken, farbe, art = 1) {
    const n = ecken.length / 3, geo = new THREE.BufferGeometry(), no = new Float32Array(n * 3), q = new Uint8Array(n * 4), idx = new Uint16Array(n);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); _c.setHex(farbe);
    for (let i = 0; i < n; i += 3) {
      a.fromArray(ecken, i * 3); b.fromArray(ecken, i * 3 + 3).sub(a); c.fromArray(ecken, i * 3 + 6).sub(a); b.cross(c).normalize();
      for (let k = 0; k < 3; k++) b.toArray(no, (i + k) * 3);
    }
    for (let i = 0; i < n; i++) { q[i * 4] = _c.r * 255; q[i * 4 + 1] = _c.g * 255; q[i * 4 + 2] = _c.b * 255; q[i * 4 + 3] = art * 255; idx[i] = i; }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ecken), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(no, 3)); geo.setAttribute('color', new THREE.BufferAttribute(q, 4, true));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.liste.push({ name: 'roh', geo, m: new THREE.Matrix4(), farbe: 0xffffff });
    return this;
  }
  // Eine fertige three.js-Form (Kiste, Rolle …) dazulegen
  form(geo3, farbe, x, y, z, dreh = 0, art = 1) {
    const g = geo3.index ? geo3.toNonIndexed() : geo3; g.applyMatrix4(new THREE.Matrix4().makeRotationY(dreh).setPosition(x, y, z));
    this.roh(Array.from(g.attributes.position.array), farbe, art); geo3.dispose(); g.dispose();
    return this;
  }
  kiste(b, h, t, farbe, x, y, z, dreh = 0, art = 1) { return this.form(new THREE.BoxGeometry(b, h, t), farbe, x, y, z, dreh, art); }
  // Alles zu einer einzigen Form verschmelzen
  alsEine(schatten = true) {
    if (!this.liste.length) return null;
    let nv = 0, ni = 0;
    for (const t of this.liste) { nv += t.geo.attributes.position.count; ni += t.geo.index.count; }
    const ort = new Float32Array(nv * 3), no = new Int8Array(nv * 3), farbe = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0, i0 = 0;
    for (const t of this.liste) {
      const a = t.geo.attributes, n = a.position.count, q = a.color.array, ind = t.geo.index.array;
      _n.getNormalMatrix(t.m); _c.setHex(t.farbe);
      for (let i = 0; i < n; i++) {
        _v.fromBufferAttribute(a.position, i).applyMatrix4(t.m).toArray(ort, (v0 + i) * 3);
        _v.fromBufferAttribute(a.normal, i).applyMatrix3(_n).normalize(); const p = (v0 + i) * 3; no[p] = _v.x * 127; no[p + 1] = _v.y * 127; no[p + 2] = _v.z * 127;
        const f = (v0 + i) * 4, art = q[i * 4 + 3], bunt = art > 100 && art < 217;
        farbe[f] = q[i * 4] * (bunt ? _c.r : 1); farbe[f + 1] = q[i * 4 + 1] * (bunt ? _c.g : 1); farbe[f + 2] = q[i * 4 + 2] * (bunt ? _c.b : 1); farbe[f + 3] = bunt ? 255 : art;
      }
      for (let i = 0; i < ind.length; i++) idx[i0 + i] = ind[i] + v0;
      v0 += n; i0 += ind.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(ort, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(no, 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(farbe, 4, true));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(geo, bausatzStoff());
    m.userData.nurForm = true;                 // beim Aufräumen: Form wegwerfen, Material behalten
    m.castShadow = schatten; m.receiveShadow = true;
    return m;
  }
  // Je Teil eine Form, die viele Male gezeichnet wird. ohneSchatten = Muster für Namen, die keinen Schatten werfen
  alsViele(schatten = true, ohneSchatten = /_fern$|^netz$|^zaunfeld$|^gitter$|^beet/) {
    const nach = new Map(), fertig = [];
    for (const t of this.liste) { if (!nach.has(t.name)) nach.set(t.name, []); nach.get(t.name).push(t); }
    for (const [name, l] of nach) {
      const im = new THREE.InstancedMesh(l[0].geo, bausatzStoff(), l.length);
      l.forEach((t, i) => { im.setMatrixAt(i, t.m); im.setColorAt(i, _c.setHex(t.farbe)); });
      im.castShadow = schatten && !ohneSchatten.test(name); im.receiveShadow = true; im.name = name;
      im.computeBoundingSphere();              // so malt die Grafikkarte nur, was im Bild ist
      im.userData.kopien = true;
      fertig.push(im);
    }
    return fertig;
  }
}
