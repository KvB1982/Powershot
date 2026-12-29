// Powershot – viele Menschen auf einmal, die sich weich bewegen.
//
// Die Besucher, Ballkinder und Linienrichter haben im Spiel keine Knochen. Jeder ist vorher in mehreren Haltungen
// „gebacken“ worden (tools/mensch/menge.mjs): acht Bilder eines Doppelschritts und ein paar Haltungen im Stehen.
// Früher sprang das Spiel von einem Bild zum nächsten – das sah aus wie ein Daumenkino mit zu wenig Seiten.
// Jetzt mischt die Grafikkarte: Jeder Punkt der Figur weiß, wo er in jeder Haltung liegt (das steht in einem Bild,
// der „Haltungs-Tafel“), und jede Figur sagt, wie viel von welcher Haltung sie gerade möchte.
import * as THREE from 'three';

const KOPF = `
  attribute vec4 mWer;      // bis zu vier Haltungen …
  attribute vec4 mWie;      // … und wie viel von jeder (zusammen 1)
  uniform highp sampler2D uTafel;
  vec3 mHol(int zeile) {
    vec3 s = vec3(0.0);
    for (int k = 0; k < 4; k++) if (mWie[k] > 0.001) s += mWie[k] * texelFetch(uTafel, ivec2(gl_VertexID, int(mWer[k] + 0.5) * 2 + zeile), 0).xyz;
    return s;
  }`;
const tafeln = new Map();      // je Modell nur eine Tafel

function tafelVon(formen) {
  if (tafeln.has(formen[0])) return tafeln.get(formen[0]);
  const n = formen[0].attributes.position.count, d = new Float32Array(n * formen.length * 2 * 4);
  formen.forEach((f, h) => {
    const P = f.attributes.position, N = f.attributes.normal;
    for (let i = 0; i < n; i++) {
      const a = (h * 2 * n + i) * 4, b = a + n * 4;
      d[a] = P.getX(i); d[a + 1] = P.getY(i); d[a + 2] = P.getZ(i);
      d[b] = N.getX(i); d[b + 1] = N.getY(i); d[b + 2] = N.getZ(i);
    }
  });
  const t = new THREE.DataTexture(d, n, formen.length * 2, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true; t.userData = { shared: true };
  tafeln.set(formen[0], t);
  return t;
}

export class Menge {
  // formen: alle Haltungen eines Menschen (gleiche Punkte, gleiche Reihenfolge) · mat: sein Material · n: höchstens so viele davon
  constructor(formen, mat, n, schatten) {
    const tafel = tafelVon(formen), f = formen[0], g = new THREE.BufferGeometry();
    g.setAttribute('position', f.attributes.position); g.setAttribute('normal', f.attributes.normal); g.setAttribute('uv', f.attributes.uv); g.setIndex(f.index);
    this.wer = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.wie = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute('mWer', this.wer); g.setAttribute('mWie', this.wie);
    const vorher = mat.onBeforeCompile;
    const mischen = (sh) => {
      sh.uniforms.uTafel = { value: tafel };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mHol(1));')
        .replace('#include <begin_vertex>', 'vec3 transformed = mHol(0);');
    };
    mat.onBeforeCompile = (sh, r) => { vorher.call(mat, sh, r); mischen(sh); };
    mat.customProgramCacheKey = () => 'menge' + vorher.toString().length;
    this.netz = new THREE.InstancedMesh(g, mat, n);
    this.netz.count = 0; this.netz.frustumCulled = false; this.netz.castShadow = schatten;
    // Auch der Schatten muss die Haltung kennen
    const tief = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    tief.onBeforeCompile = mischen; tief.customProgramCacheKey = () => 'menge-schatten';
    this.netz.customDepthMaterial = tief;
    this.tief = tief; this.form = g;
  }
  leer() { this.netz.count = 0; }
  // Eine Figur dazustellen: matrix = wo, teile = [[Haltung, wie viel], …] (höchstens vier)
  dazu(matrix, teile, farbe) {
    const i = this.netz.count++, a = i * 4; let s = 0;
    for (const t of teile) s += t[1];
    for (let k = 0; k < 4; k++) { const t = teile[k]; this.wer.array[a + k] = t ? t[0] : 0; this.wie.array[a + k] = t ? t[1] / s : 0; }
    this.netz.setMatrixAt(i, matrix);
    if (farbe) this.netz.setColorAt(i, farbe);
  }
  fertig() { this.netz.instanceMatrix.needsUpdate = true; this.wer.needsUpdate = true; this.wie.needsUpdate = true; if (this.netz.instanceColor) this.netz.instanceColor.needsUpdate = true; }
  weg() { this.tief.dispose(); this.netz.dispose(); }
}

// Merkt sich, welche Haltung jemand hat, und wechselt weich in eine neue (dauer = Sekunden für den Wechsel)
export class Haltung {
  constructor(h) { this.alt = this.neu = h; this.k = 1; }
  schritt(ziel, dt, dauer = 0.5) {
    if (ziel !== this.neu) {
      // Mitten im Wechsel zurück? Dann einfach umdrehen. Sonst zählt die Haltung, von der gerade mehr zu sehen ist.
      if (ziel === this.alt) { [this.alt, this.neu] = [this.neu, this.alt]; this.k = 1 - this.k; }
      else if (this.k > 0.98) { this.alt = this.neu; this.neu = ziel; this.k = 0; }
    }
    this.k = Math.min(1, this.k + dt / dauer);
  }
  // Mischung aus Gehen (takt = 0 … 1 im Doppelschritt, gang = wie sehr sie geht) und Stehen
  teile(takt, gang, bilder = 8) {
    const g = gang * gang * (3 - 2 * gang), k = this.k * this.k * (3 - 2 * this.k), b = (((takt % 1) + 1) % 1) * bilder, i = Math.floor(b) % bilder, u = b - Math.floor(b);
    return [[i, g * (1 - u)], [(i + 1) % bilder, g * u], [this.alt, (1 - g) * (1 - k)], [this.neu, (1 - g) * k]];
  }
}
