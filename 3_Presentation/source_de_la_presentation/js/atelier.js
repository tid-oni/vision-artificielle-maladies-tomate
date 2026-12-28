// Présentation : le lecteur d'une animation. Quatre boutons : Lecture, Pause, Étape suivante, Rejouer.
// Une animation est une liste d'étapes et un dessin qui ne dépend que de (étape, avancement).
import { Dessin, L, H } from './dessin.js';
import { suivre } from './horloge.js';
import { html, icone, poser, francais, $ } from './dom.js';

const SOUFFLE = .55;                                    // le temps de lire la fin d'une étape avant la suivante, en secondes

export class Atelier {
  constructor(boite, def, { calme = false } = {}) {
    this.boite = boite; this.def = def; this.calme = calme; this.k = 0; this.p = 1; this.marche = false; this.enchaine = false; this.commence = false; this.t = 0; this.prec = 0; this.attente = 0; this.visible = false;
    poser(boite, html`<canvas class="atelier-toile" role="img" aria-label="${def.titre || ''}"></canvas><p class="atelier-phrase" aria-live="polite"></p>
      <div class="atelier-bas"><div class="atelier-points" role="group" aria-label="Étapes" style="--n:${def.etapes.length}">${def.etapes.map((_, i) => html`<button type="button" data-etape="${i}" aria-label="Étape ${i + 1} sur ${def.etapes.length}"></button>`)}</div>
      <div class="atelier-boutons"><button type="button" data-a="lecture">${icone('lecture')}Lecture</button><button type="button" data-a="pause">${icone('pause')}Pause</button><button type="button" data-a="suivante">${icone('etape')}Étape suivante</button><button type="button" data-a="rejouer">${icone('rejouer')}Rejouer</button></div></div>`);
    this.canvas = $('canvas', boite); this.phrase = $('.atelier-phrase', boite); this.g = new Dessin(this.canvas); this.points = [...boite.querySelectorAll('[data-etape]')];
    boite.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.a) this[b.dataset.a](); else if (b.dataset.etape) this.aller(+b.dataset.etape); });
    this.observe = new ResizeObserver(() => this.dimensionner()); this.observe.observe(this.canvas); this.ecrire();
  }
  get dernier() { return this.def.etapes.length - 1; }
  get fini() { return this.k === this.dernier && this.p >= 1; }
  dimensionner() { const l = this.canvas.clientWidth; if (!l) return; const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(l * d); if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = Math.round(w * H / L); } this.dessiner(); }

  // --- les quatre boutons
  lecture() { this.commence = true; if (this.fini || (this.k === 0 && this.p >= 1)) { this.k = Math.min(1, this.dernier); this.p = 0; } else if (this.p >= 1) { this.k++; this.p = 0; } this.enchaine = true; this.partir(); }
  pause() { this.marche = false; this.ecrire(); }
  suivante() { this.commence = true; if (this.fini) { this.pause(); return; } this.k = Math.min(this.dernier, this.k + 1); this.p = 0; this.enchaine = false; this.partir(); }
  precedente() { this.k = Math.max(0, this.p < 1 ? this.k : this.k - 1); if (this.p < 1 && this.k > 0) this.k--; this.p = 1; this.marche = false; this.ecrire(); this.dessiner(); }
  rejouer() { this.commence = true; this.k = Math.min(1, this.dernier); this.p = 0; this.enchaine = true; this.partir(); }
  aller(k) { this.commence = true; this.k = k; this.p = k ? 0 : 1; this.enchaine = false; if (k) this.partir(); else { this.marche = false; this.ecrire(); this.dessiner(); } }
  bascule() { if (this.marche) this.pause(); else this.lecture(); }
  /** Pour les essais : un état exact. */
  montrer(k, p = 1) { this.k = Math.max(0, Math.min(this.dernier, k)); this.p = p; this.marche = false; this.ecrire(); this.dessiner(); }

  partir() { this.marche = true; this.attente = 0; if (this.calme) { this.p = 1; this.marche = false; } this.ecrire(); this.reveiller(); this.dessiner(); }
  voir(oui) { this.visible = oui; if (oui) { this.dimensionner(); this.reveiller(); } else { this.marche = false; this.ecrire(); } }
  revenir() { this.k = 0; this.p = 1; this.marche = false; this.commence = false; this.ecrire(); }
  reveiller() { this.prec = 0; if (this.visible && !document.hidden) suivre(this); }
  pas(ms) {
    if (!this.visible || document.hidden) return false; const dt = this.prec ? Math.min(.25, (ms - this.prec) / 1000) : .016; this.prec = ms; if (!this.calme) this.t += dt;
    if (this.marche) {
      const d = this.def.etapes[this.k].t || 1; if (this.p < 1) { this.p = Math.min(1, this.p + dt / d); if (this.p >= 1) this.attente = 0; }
      else if (!this.enchaine || this.k === this.dernier) { this.marche = false; this.ecrire(); } else if ((this.attente += dt) > (this.def.etapes[this.k].pause ?? SOUFFLE)) { this.k++; this.p = 0; this.ecrire(); }
    }
    this.dessiner(); return this.marche ? 'vite' : this.calme || !this.def.vivant ? false : 'repos';
  }
  dessiner() { if (this.canvas.width < 10) return; this.g.ouvrir(this.t); this.def.dessiner(this.g, this.k, this.p, this.t); }
  ecrire() {
    const e = this.def.etapes[this.k], s = francais(e.phrase); if (this.phrase.textContent !== s) { this.phrase.textContent = s; if (this.commence && !this.calme) this.phrase.animate([{ opacity: 0, translate: '0 .5rem' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.25,.8,.3,1)' }); }
    this.points.forEach((b, i) => { b.toggleAttribute('data-vu', i <= this.k); if (i === this.k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    this.boite.classList.toggle('en-marche', this.marche); this.boite.classList.toggle('est-fini', this.fini && !this.marche);
    if (this.quand) this.quand();
  }
}
