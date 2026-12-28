// Powershot – der Schlag-Knopf der Steuerung „Stellungsspiel“ (nur Anzeige; gerechnet wird in js/stellung.js).
// Unten rechts liegt ein runder Knopf wie ein Joystick, um ihn herum stehen die Schlagarten.
// Darüber die Ladezone: ein Balken von links nach rechts. Der gelbe Strich zeigt, wohin dein Ball fliegt.
import { RICHTUNGEN, MITTE } from './stellung.js';

export class SchlagKnopf {
  constructor(el, controls) {
    this.el = el;
    this.controls = controls;
    this.nr = 0;                 // welcher Schlag zuletzt gemeldet wurde
    this.meldung = 0;            // so lange (Sekunden) steht das Ergebnis noch da
    el.innerHTML = `<div class="sk-note"></div>
      <div class="sk-lade"><i class="sk-mitte"></i><b class="sk-zeiger"></b><em class="sk-ende"></em><span>links</span><span>rechts</span></div>
      <div class="sk-rund">${RICHTUNGEN.map((r, i) => {
        const w = r.winkel * Math.PI / 180;
        return `<span data-i="${i}" style="left:${50 + 36 * Math.cos(w)}%;top:${50 - 36 * Math.sin(w)}%"></span>`;
      }).join('')}<div class="sk-knauf"></div></div>`;
    this.note = el.querySelector('.sk-note');
    this.lade = el.querySelector('.sk-lade');
    this.zeiger = el.querySelector('.sk-zeiger');
    this.ende = el.querySelector('.sk-ende');
    this.rund = el.querySelector('.sk-rund');
    this.knauf = el.querySelector('.sk-knauf');
    this.arten = [...el.querySelectorAll('.sk-rund span')];
    this.lage = '';
  }

  weg() { this.el.hidden = true; this.controls.knopfOrt = null; }

  // Einmal pro Bild. m = das Match
  zeige(m, dt) {
    const s = m && m.stellInfo && m.stellInfo();
    if (!s) return this.weg();
    this.el.hidden = false;
    // Wo liegt der Knopf? Das muss die Steuerung wissen, damit ein Finger dort drückt und nicht auf den Platz tippt.
    const r = this.rund.getBoundingClientRect();
    this.controls.knopfOrt = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
    // Beschriftung: vor dem Aufschlag stehen hier die Aufschlagarten
    const auf = s.phase === 'aufschlag';
    if (this.lage !== s.phase) {
      this.lage = s.phase;
      this.arten.forEach((e, i) => { e.textContent = auf ? RICHTUNGEN[i].artName : RICHTUNGEN[i].kurz; });
    }
    const k = this.controls.knopf;
    this.arten.forEach((e, i) => e.classList.toggle('an', !!k && s.wahl === RICHTUNGEN[i]));
    this.knauf.style.transform = k ? `translate(${k.x * r.width * 0.2}px, ${-k.y * r.width * 0.2}px)` : '';
    this.knauf.textContent = auf ? (k ? 'Los!' : 'Halten') : (s.wahl || MITTE).kurz;
    this.rund.classList.toggle('drin', !!k);
    // Leuchtet der Knopf, ist jetzt eine gute Zeit zum Drücken
    this.rund.classList.toggle('jetzt', !k && s.phase === 'ball' && s.bis != null && s.bis <= s.fenster.frueh + 0.05 && s.bis > 0.1);
    // Ladezone. Aufschlag: ein normaler Kraftbalken. Ballwechsel: gelb = wohin es JETZT geht, weißer Rahmen = da ist der Strich beim Treffen.
    const pos = (x) => (50 + 50 * x * 0.94) + '%';
    this.lade.classList.toggle('kraft', auf);
    this.lade.classList.toggle('blass', !auf && s.jetzt == null);
    if (auf) { this.zeiger.style.left = s.kraft * 100 + '%'; this.zeiger.hidden = false; this.ende.hidden = true; } else {
      const wo = s.jetzt != null ? s.jetzt : s.wennJetzt;
      this.zeiger.hidden = wo == null;
      if (wo != null) this.zeiger.style.left = pos(wo);
      this.ende.hidden = s.ende == null;
      if (s.ende != null) this.ende.style.left = pos(s.ende);
    }
    // Was kam beim letzten Schlag heraus?
    const e = m.stellErgebnis;
    if (e && e.nr !== this.nr) {
      this.nr = e.nr; this.meldung = 1.8;
      const wohin = Math.abs(e.ziel) < 0.25 ? 'Mitte' : e.ziel < 0 ? 'links' : 'rechts';
      this.note.innerHTML = `<b>${e.note}</b> ${e.knopf ? `${e.name} · ${wohin}` : 'von allein geschlagen'}${e.grund ? `<small>${e.grund}</small>` : ''}`;
      this.note.dataset.q = e.q > 0.65 ? 'gut' : e.q > 0.42 ? 'mittel' : 'schlecht';
    }
    if (!e) this.nr = 0;
    this.meldung -= dt;
    this.note.classList.toggle('on', this.meldung > 0);
  }
}
