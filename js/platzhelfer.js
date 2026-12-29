// Powershot – Ballkinder und Linienrichter, die wirklich etwas tun (seit 29.12.2026).
//
// Ballkinder: Am Netz hocken sie, solange gespielt wird. Liegt danach ein Ball am Netz, flitzt das nähere los, hebt ihn auf
// und läuft zurück. Hinten holt das nähere Kind die Bälle, die an der Bande liegen.
// Linienrichter: Vor dem Aufschlag beugen sie sich vor und schauen ihre Linie entlang. Ist der Ball im Aus, streckt der
// zuständige den Arm zur Seite. War es knapp, aber gut, zeigt er mit beiden Händen nach unten: „Gut!“
// Alles ist nur zum Anschauen – am Spiel ändert es nichts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COURT as C } from './physics.js';
import { Menge, Haltung } from './menschenmenge.js';
import { faerben } from './requisiten.js';

// Die Haltungen in den Dateien (tools/mensch/menge.html): erst acht Lauf-Bilder, dann …
const STEH = 8, HOCKE = 9, BEREIT = 10, HEBEN = 11;                    // Ballkind
const R_STEH = 8, R_BEREIT = 9, R_AUS_R = 10, R_AUS_L = 11, R_GUT = 12;     // Linienrichter
const LAUF = 4.6, SCHRITT = 2.35;        // so schnell flitzt ein Ballkind (Meter pro Sekunde), so weit kommt es mit einem Doppelschritt
const KNAPP = 0.35;                      // so nah an der Linie zeigt der Linienrichter „Gut“ (Meter)

let laden = null;
const lade = () => laden || (laden = Promise.all(['ballkind', 'linienrichter'].map((n) => new GLTFLoader().loadAsync(`assets/besucher/${n}.glb`).then((gltf) => {
  const formen = []; let map = null;
  gltf.scene.traverse((o) => { if (o.isMesh) { formen.push(o.geometry); map = o.material.map; } });
  formen.forEach((f) => { f.userData.shared = true; }); map.userData.shared = true;
  return { formen, map };
}))));

export class PlatzHelfer {
  // Liefert die Helfer, sobald die Modelle da sind (oder einen Fehler – dann stellt das Stadion die alten, starren Figuren hin)
  static async baue(runX, runZ, stuhlX, hemd) {
    const [kind, richter] = await lade();
    return new PlatzHelfer(kind, richter, runX, runZ, stuhlX, hemd);
  }

  constructor(kind, richter, runX, runZ, stuhlX, hemd) {
    this.gruppe = new THREE.Group(); this.hinten = runZ - 0.7; this.seite = runX - 0.6; this.zeit = 0; this.hilf = new THREE.Object3D();
    const stoff = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, alphaTest: 0.45, side: THREE.DoubleSide });
    const matK = stoff(kind.map); faerben(matK, hemd.farbe, -1e9, hemd.hell);
    this.mengeK = new Menge(kind.formen, matK, 6, true); this.mengeR = new Menge(richter.formen, stoff(richter.map), 4, true);
    this.gruppe.add(this.mengeK.netz, this.mengeR.netz);
    const k = (art, x, z, dreh) => ({ art, x, z, hx: x, hz: z, dreh, ziel: dreh, heim: dreh, takt: Math.random(), gang: 0, h: new Haltung(STEH), weg: null, heben: 0, eigen: Math.random() * 60 });
    this.kinder = [k('netz', C.NET_W + 1.3, 0, -Math.PI / 2), k('netz', stuhlX - 0.2, -1.5, Math.PI / 2)];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.kinder.push(k('hinten', sx * (runX - 1.6), sz * this.hinten, sz > 0 ? Math.PI : 0));
    const r = (linie, x, z, dreh) => ({ linie, x, z, dreh, h: new Haltung(R_STEH), zeigt: null, bis: 0, eigen: Math.random() * 60 });
    this.richter = [r('grund', runX - 1, -C.L, -Math.PI / 2), r('grund', runX - 1, C.L, -Math.PI / 2), r('seite', -C.W, -(runZ - 0.9), 0), r('seite', C.W, -(runZ - 0.9), 0)];
    this.schritt(0, '');
  }

  // Der Ball ist aufgesprungen: Muss ein Linienrichter etwas anzeigen?
  aufprall(b) {
    if (b.n !== 1 || b.wall) return;
    const ueberL = Math.abs(b.z) - C.L, ueberW = Math.abs(b.x) - C.W;
    let r = null, zeigt = R_GUT;
    const grund = this.richter[b.z < 0 ? 0 : 1], seite = this.richter[b.x < 0 ? 2 : 3];
    if (!b.in) {
      if (ueberL <= 0 && ueberW <= 0) return;       // Aufschlag neben dem Aufschlagfeld: dafür steht hier niemand
      // Der Arm zeigt immer dorthin, wo „draußen“ ist
      if (ueberL > ueberW) { r = grund; zeigt = b.z < 0 ? R_AUS_R : R_AUS_L; } else { r = seite; zeigt = b.x < 0 ? R_AUS_R : R_AUS_L; }
    } else if (ueberL > -KNAPP && ueberL > ueberW) r = grund; else if (ueberW > -KNAPP) r = seite;
    if (r) { r.zeigt = zeigt; r.bis = this.zeit + (zeigt === R_GUT ? 0.8 : 1.7); }
  }

  // Der Punkt ist vorbei: Wer holt den Ball?
  punkt(ball, imNetz) {
    if (imNetz) {
      const s = ball.z < 0 ? -1 : 1, x = Math.max(-C.NET_W + 0.6, Math.min(C.NET_W - 0.6, ball.x));
      const k = this.kinder.slice(0, 2).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (!k.weg) k.weg = [[Math.sign(k.hx) * (C.NET_W + 0.7), s * 0.75], [x + Math.sign(k.hx) * 0.4, s * 0.75], 'heben', [Math.sign(k.hx) * (C.NET_W + 0.7), s * 0.75], [k.hx, k.hz]];
    } else {
      const s = ball.z < 0 ? -1 : 1, x = Math.max(-this.seite + 2.5, Math.min(this.seite - 2.5, ball.x * 1.25));
      const k = this.kinder.filter((q) => q.art === 'hinten' && Math.sign(q.hz) === s).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (!k.weg) { k.warte = 0.6; const vor = s * (this.hinten - 1.4), ab = k.hx - Math.sign(k.hx) * 1.2;       // im Bogen vor dem Linienrichter vorbei
        k.weg = [[ab, vor], [x, vor], 'heben', [ab, vor], [k.hx, k.hz]]; }
    }
  }

  // Einmal pro Bild. zustand = was im Match gerade passiert (match.state)
  schritt(dt, zustand) {
    this.zeit += dt;
    const spiel = zustand === 'toss' || zustand === 'rally', gleich = spiel || zustand === 'serveReady', h = this.hilf;
    this.mengeK.leer(); this.mengeR.leer();
    for (const k of this.kinder) {
      let geht = false, bild = k.art === 'netz' ? (gleich ? HOCKE : STEH) : spiel ? BEREIT : STEH;
      k.warte = Math.max(0, (k.warte || 0) - dt);
      if (k.weg && !k.warte) {
        const z = k.weg[0];
        if (z === 'heben') { bild = HEBEN; k.heben += dt; if (k.heben > 0.55) { k.heben = 0; k.weg.shift(); } }
        else {
          const dx = z[0] - k.x, dz = z[1] - k.z, l = Math.hypot(dx, dz), s = LAUF * dt * Math.min(1, 0.35 + k.gang);
          if (l <= Math.max(s, 0.03)) { k.x = z[0]; k.z = z[1]; k.weg.shift(); if (!k.weg.length) { k.weg = null; } }
          else { k.x += dx / l * s; k.z += dz / l * s; k.ziel = Math.atan2(dx, dz); geht = true; }
        }
      } else if (!k.weg) k.ziel = k.heim;
      k.gang += ((geht ? 1 : 0) - k.gang) * Math.min(1, dt * 9);
      if (geht || k.gang > 0.05) k.takt += dt * LAUF * Math.min(1, 0.35 + k.gang) / SCHRITT;
      k.dreh += Math.atan2(Math.sin(k.ziel - k.dreh), Math.cos(k.ziel - k.dreh)) * Math.min(1, dt * 9);
      k.h.schritt(bild, dt, bild === HEBEN ? 0.25 : 0.45);
      this.stelle(h, k); this.mengeK.dazu(h.matrix, k.h.teile(k.takt, k.gang));
    }
    for (const r of this.richter) {
      if (r.zeigt && this.zeit > r.bis) r.zeigt = null;
      r.h.schritt(r.zeigt || (gleich ? R_BEREIT : R_STEH), dt, r.zeigt ? 0.16 : 0.5);
      this.stelle(h, r); this.mengeR.dazu(h.matrix, r.h.teile(0, 0));
    }
    this.mengeK.fertig(); this.mengeR.fertig();
  }

  // Wo jemand steht – mit einem winzigen Schwanken, damit niemand wie eine Statue aussieht
  stelle(h, p) {
    const e = this.zeit + p.eigen;
    h.position.set(p.x, 0, p.z); h.rotation.set(Math.sin(e * 0.9) * 0.008, p.dreh + Math.sin(e * 0.37) * 0.04, Math.sin(e * 0.6) * 0.01, 'YXZ'); h.updateMatrix();
  }
}
