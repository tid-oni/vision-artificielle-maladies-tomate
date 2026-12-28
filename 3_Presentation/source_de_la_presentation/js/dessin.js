// Présentation : le dessin des animations. Une toile de 900 × 500 unités, des pixels et de l'eau.
// Tout est une fonction de (étape, avancement) : la pause, l'étape suivante et les captures sont exactes.
import { photo } from './images.js';
import { contexte, programme, texture, image as pourGL } from './gl.js';

export const L = 900, H = 500;
export const C = {
  encre: '#10261a', sauge: '#4a6354', limbe: '#1c7440', eau: '#2f8f57', clair: '#b9ecc3', pale: '#dde8e0', brume: '#f0f5f1', blanc: '#ffffff',
  fleur: '#f4bd24', tomate: '#d63a1e', brique: '#a92a12', papier: '#f6f1e2', nuit: '#06170e', trait: 'rgba(16,38,26,.16)',
};
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mele = (a, b, t) => a + (b - a) * t;
export const lisse = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** La part de p comprise entre a et b, de 0 à 1. */
export const entre = (p, a, b) => borne((p - a) / (b - a));
/** Les ressorts de l'application, sur une durée de 1 : « doux » arrive et se pose ; « vif » dépasse de 4 % une fois. */
export const doux = (t) => { t = borne(t); const k = 8.8; return (1 - (1 + k * t) * Math.exp(-k * t)) / (1 - (1 + k) * Math.exp(-k)); };
export const vif = (t) => { t = borne(t); const z = .72, w = 9.4, p = w * Math.sqrt(1 - z * z), a = z * w; return t >= 1 ? 1 : 1 - Math.exp(-a * t) * (Math.cos(p * t) + a / p * Math.sin(p * t)); };
/** De case en case : n cases ; i est la case en cours, q son avancement, g le glissement (posé à `part`). */
export const parcours = (p, n, part = .45) => { const x = borne(p) * n, i = Math.min(n - 1, Math.floor(x)), q = borne(x - i); return { i, q, g: doux(entre(q, 0, part)), reste: entre(q, part, 1) }; };
/** Un nombre en français : virgule, vrai signe moins, espace fine entre les milliers. */
export function fr(v, d = 0) {
  let s = Math.abs(v).toFixed(d).replace('.', ','); if (+Math.abs(v).toFixed(d) >= 1000) s = s.replace(/^(\d+)/, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'));
  return (v < 0 && +Math.abs(v).toFixed(d) !== 0 ? '−' : '') + s;
}
export const pc = (v, d = 0) => fr(v * 100, d) + '\u00a0%';
export const gris = (v) => { const k = Math.round(borne(v, 0, 255)); return `rgb(${k},${k},${k})`; };
const hexa = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/** Mélange deux couleurs #rrggbb. */
export const teinte = (a, b, t) => { const x = hexa(a), y = hexa(b); return `rgb(${x.map((v, i) => Math.round(mele(v, y[i], borne(t)))).join(',')})`; };
/** Négatif : tomate ; zéro : pâle ; positif : eau verte. v va de -1 à 1. */
export const signee = (v) => (v < 0 ? teinte('#f0f5f1', '#d63a1e', -v) : teinte('#f0f5f1', '#1c7440', v));
/** 0 : eau sombre ; 1 : lumière. */
const PALETTE = ['#081b11', '#12422a', '#1c7440', '#78be84', '#e2f7e2', '#ffffff'];
export const lueur = (t) => { const x = borne(t) * (PALETTE.length - 1), i = Math.min(PALETTE.length - 2, Math.floor(x)); return teinte(PALETTE[i], PALETTE[i + 1], x - i); };
const clarte = (c) => { const m = c.startsWith('#') ? hexa(c) : c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number); return (m[0] * .3 + m[1] * .59 + m[2] * .11) / 255; };
/** Encre sur clair, blanc sur sombre. */
export const lisible = (c) => (clarte(c) > .56 ? C.encre : C.blanc);

/** Contour aux coins « squircle », comme les pages de l'application. */
export function chemin(c, x, y, l, h, r) {
  r = Math.min(r, l / 2, h / 2); const k = r * .16; c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + l - r, y); c.bezierCurveTo(x + l - k, y, x + l, y + k, x + l, y + r); c.lineTo(x + l, y + h - r);
  c.bezierCurveTo(x + l, y + h - k, x + l - k, y + h, x + l - r, y + h); c.lineTo(x + r, y + h); c.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r); c.lineTo(x, y + r); c.bezierCurveTo(x, y + k, x + k, y, x + r, y); c.closePath();
}
/** L'arche de l'application : un cintre en haut, des coins ronds en bas. */
export function arche(c, x, y, l, h, r = 26) {
  const R = l / 2; c.beginPath(); c.moveTo(x, y + R); c.arc(x + R, y + R, R, Math.PI, 0); c.lineTo(x + l, y + h - r); c.arcTo(x + l, y + h, x + l - r, y + h, r); c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.closePath();
}

export class Dessin {
  constructor(canvas) { this.canvas = canvas; this.c = canvas.getContext('2d'); this.temps = 0; this.e = 1; }
  /** Prépare une image : l'échelle de l'écran, une toile vide. */
  ouvrir(temps = 0) {
    const { canvas, c } = this; this.temps = temps; this.e = canvas.width / L; c.setTransform(this.e, 0, 0, this.e, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.shadowColor = 'transparent';
    c.clearRect(0, 0, L, H); c.textBaseline = 'alphabetic'; c.lineCap = c.lineJoin = 'round'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; return this;
  }
  /** Dessine un groupe : opacité, déplacement, agrandissement autour de (cx, cy), rotation. */
  avec({ o = 1, x = 0, y = 0, e = 1, r = 0, cx = 0, cy = 0 }, f) {
    if (o <= .003 || e <= 0) return; const c = this.c; c.save(); c.globalAlpha *= borne(o); c.translate(x + cx, y + cy); if (r) c.rotate(r); if (e !== 1) c.scale(e, e); c.translate(-cx, -cy); f(this); c.restore();
  }
  /** Dessine à l'intérieur d'une forme aux coins ronds. */
  dans(x, y, l, h, r, f) { const c = this.c; c.save(); chemin(c, x, y, l, h, r); c.clip(); f(this); c.restore(); }

  // ---------------------------------------------------------------- textes

  police(t, gras) { this.c.font = `${gras ? 700 : 400} ${t}px "Instrument Sans", system-ui, sans-serif`; this.c.letterSpacing = `${(-t * (t > 34 ? .028 : .012)).toFixed(2)}px`; }
  /** Un texte. y : ligne de base ; a : 'gauche', 'centre' ou 'droite' ; t : taille (23 au moins pour une phrase, 17 au moins dans une case). */
  texte(s, x, y, { t = 24, gras = false, c = C.encre, a = 'gauche', o = 1 } = {}) {
    if (o <= .003) return; const k = this.c; k.save(); k.globalAlpha *= borne(o); this.police(t, gras); k.fillStyle = c; k.textAlign = { gauche: 'left', centre: 'center', droite: 'right' }[a]; k.fillText(String(s), x, y); k.restore();
  }
  largeur(s, t = 24, gras = false) { this.c.save(); this.police(t, gras); const l = this.c.measureText(String(s)).width; this.c.restore(); return l; }
  /** Un texte sur plusieurs lignes, coupé aux mots. Rend la ligne de base suivante. */
  lignes(s, x, y, l, { t = 24, i = 1.3, ...reste } = {}) {
    let ligne = ''; for (const m of String(s).split(' ')) { const e = ligne ? ligne + ' ' + m : m; if (ligne && this.largeur(e, t, reste.gras) > l) { this.texte(ligne, x, y, { t, ...reste }); y += t * i; ligne = m; } else ligne = e; }
    this.texte(ligne, x, y, { t, ...reste }); return y + t * i;
  }
  /** Un calcul en morceaux : ['1 × 112', { s: ' + ', o: .5 }, …]. Les morceaux gardent leur place même quand ils ne sont pas encore visibles. */
  calcul(morceaux, x, y, { t = 26, a = 'centre', c = C.encre, gras = false, o = 1 } = {}) {
    const m = morceaux.filter(Boolean).map((v) => (typeof v === 'object' ? v : { s: v })), l = m.map((v) => this.largeur(v.s, v.t || t, v.gras ?? gras)), total = l.reduce((p, q) => p + q, 0);
    let k = a === 'centre' ? x - total / 2 : a === 'droite' ? x - total : x; const debut = k; m.forEach((v, i) => { this.texte(v.s, k, y + (v.dy || 0), { t: v.t || t, gras: v.gras ?? gras, c: v.c || c, o: (v.o ?? 1) * o }); v.x = k; v.l = l[i]; k += l[i]; }); return { x: debut, l: total, morceaux: m };
  }
  /** Une étiquette arrondie. (x, y) : son centre. */
  etiquette(s, x, y, { t = 22, fond = C.pale, c = null, gras = true, o = 1, marge = 15, a = 'centre' } = {}) {
    if (o <= .003) return 0; const l = this.largeur(s, t, gras) + marge * 2, h = t * 1.62, gx = a === 'centre' ? x - l / 2 : a === 'droite' ? x - l : x; const k = this.c; k.save(); k.globalAlpha *= borne(o);
    k.fillStyle = fond; k.beginPath(); k.roundRect(gx, y - h / 2, l, h, h / 2); k.fill(); k.restore(); this.texte(s, gx + l / 2, y + t * .345, { t, gras, c: c || lisible(fond), a: 'centre', o }); return l;
  }

  // ---------------------------------------------------------------- surfaces

  /** Une feuille blanche posée sur la toile. */
  carte(x, y, l, h, { fond = C.blanc, r = 24, o = 1, ombre = true } = {}) {
    if (o <= .003) return; const k = this.c; k.save(); k.globalAlpha *= borne(o); if (ombre) { k.shadowColor = 'rgba(16,38,26,.10)'; k.shadowBlur = 18 * this.e; k.shadowOffsetY = 6 * this.e; } k.fillStyle = fond; chemin(k, x, y, l, h, r); k.fill(); k.restore();
  }
  /** Un pixel : un carreau arrondi, un léger reflet en haut. v : le texte écrit dedans. */
  pixel(x, y, c, { fond = C.pale, v = null, t = null, o = 1, e = 1, encre = null, contour = null } = {}) {
    const k = this.c, d = c * e, m = c * .035, X = x + (c - d) / 2 + m, Y = y + (c - d) / 2 + m, w = d - 2 * m; if (o <= .003 || w < .6) return; k.save(); k.globalAlpha *= borne(o);
    k.fillStyle = fond; k.beginPath(); k.roundRect(X, Y, w, w, w * .19); k.fill(); const g = k.createLinearGradient(0, Y, 0, Y + w); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(6,23,14,.07)'); k.fillStyle = g; k.fill();
    if (contour) { k.lineWidth = contour.e || 3; k.strokeStyle = contour.c || C.limbe; k.stroke(); } k.restore();
    if (v !== null && v !== undefined && v !== '') { const s = String(v), n = t || Math.min(d * .44, d * 1.45 / Math.max(2.6, s.length)); this.texte(s, x + c / 2, y + c / 2 + n * .345, { t: n, gras: true, a: 'centre', c: encre || lisible(fond), o }); }
  }
  /** Une grille de pixels. m : tableau de lignes. couleur(v,i,j), texte(v,i,j) ou nombre de décimales (null : rien), opacite(i,j), echelle(i,j). i : ligne, j : colonne. */
  grille(m, x, y, c, { couleur = gris, texte = 0, opacite = null, echelle = null, t = null, o = 1, encre = null } = {}) {
    if (o <= .003) return; m.forEach((l, i) => l.forEach((v, j) => this.pixel(x + j * c, y + i * c, c, { fond: couleur(v, i, j), v: texte === null ? null : typeof texte === 'function' ? texte(v, i, j) : fr(v, texte), t, o: o * (opacite ? opacite(i, j) : 1), e: echelle ? echelle(i, j) : 1, encre })));
  }
  /** Une image faite de petits carreaux, sans texte ni bord : pour montrer une carte entière. */
  mosaique(m, x, y, c, couleur = gris, o = 1) { if (o <= .003) return; const k = this.c; k.save(); k.globalAlpha *= borne(o); m.forEach((l, i) => l.forEach((v, j) => { k.fillStyle = couleur(v, i, j); k.fillRect(x + j * c, y + i * c, c + .4, c + .4); })); k.restore(); }

  // ---------------------------------------------------------------- eau

  /** La fenêtre du filtre : une plaque d'eau posée sur les pixels. contenu(g) redessine ce qu'il y a dessous ; l'eau le grossit un peu. */
  loupe(x, y, l, h, contenu = null, { o = 1, r = null, zoom = 1.03, teintee = .10 } = {}) {
    if (o <= .003) return; const k = this.c, R = r ?? Math.min(l, h) * .17; k.save(); k.globalAlpha *= borne(o);
    k.save(); k.shadowColor = 'rgba(4,30,17,.42)'; k.shadowBlur = 20 * this.e; k.shadowOffsetX = 5 * this.e; k.shadowOffsetY = 9 * this.e; k.fillStyle = C.brume; chemin(k, x, y, l, h, R); k.fill(); k.restore();
    this.dans(x, y, l, h, R, () => {
      if (contenu) { k.save(); k.translate(x + l / 2, y + h / 2); k.scale(zoom, zoom); k.translate(-x - l / 2, -y - h / 2); contenu(this); k.restore(); }
      k.fillStyle = `rgba(47,143,87,${teintee})`; k.fillRect(x, y, l, h);
      const g = k.createLinearGradient(x, y, x + l, y + h); g.addColorStop(0, 'rgba(6,40,22,.24)'); g.addColorStop(.26, 'rgba(6,40,22,0)'); g.addColorStop(.72, 'rgba(210,255,200,0)'); g.addColorStop(1, 'rgba(226,255,206,.50)'); k.fillStyle = g; k.fillRect(x, y, l, h);
      const s = k.createRadialGradient(x + l * .2, y + h * .13, 0, x + l * .2, y + h * .13, Math.min(l, h) * .30); s.addColorStop(0, 'rgba(255,255,255,.42)'); s.addColorStop(.35, 'rgba(255,255,255,.16)'); s.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = s; k.fillRect(x, y, l, h);
    });
    k.lineWidth = 3.4; k.strokeStyle = C.limbe; chemin(k, x, y, l, h, R); k.stroke(); k.lineWidth = 1.5; k.strokeStyle = 'rgba(255,255,255,.80)'; chemin(k, x + 2.6, y + 2.6, l - 5.2, h - 5.2, R * .9); k.stroke(); k.restore();
  }
  /** Une goutte qui tombe. (x, y) : le centre de sa partie ronde ; r : son rayon ; v : ce qu'elle porte. */
  goutte(x, y, r, { v = null, t = null, o = 1, fond = C.eau, e = 1 } = {}) {
    if (o <= .003 || e <= .01) return; const k = this.c; r *= e; k.save(); k.globalAlpha *= borne(o); k.shadowColor = 'rgba(4,30,17,.36)'; k.shadowBlur = 12 * this.e; k.shadowOffsetY = 5 * this.e;
    k.beginPath(); k.moveTo(x, y - r * 1.62); k.bezierCurveTo(x + r * .18, y - r * 1.12, x + r, y - r * .62, x + r, y + r * .06); k.arc(x, y + r * .06, r, 0, Math.PI); k.bezierCurveTo(x - r, y - r * .62, x - r * .18, y - r * 1.12, x, y - r * 1.62); k.closePath();
    const g = k.createLinearGradient(x - r * .7, y - r, x + r * .7, y + r); g.addColorStop(0, teinte(fond.startsWith('#') ? fond : C.eau, '#04301a', .38)); g.addColorStop(.55, fond); g.addColorStop(1, teinte(fond.startsWith('#') ? fond : C.eau, '#e6ffd6', .55)); k.fillStyle = g; k.fill(); k.shadowColor = 'transparent';
    k.lineWidth = 1.4; k.strokeStyle = 'rgba(255,255,255,.55)'; k.stroke(); k.fillStyle = 'rgba(255,255,255,.80)'; k.beginPath(); k.ellipse(x - r * .40, y - r * .40, r * .13, r * .24, .5, 0, 7); k.fill(); k.restore();
    if (v !== null) { const s = String(v), n = t || Math.min(r * .92, r * 2.5 / Math.max(2, s.length)); this.texte(s, x, y + r * .10 + n * .34, { t: n, gras: true, a: 'centre', c: C.blanc, o }); }
  }
  /** Une perle d'eau ronde : un repère, un point de courbe. */
  perle(x, y, r, { o = 1, fond = C.eau } = {}) {
    if (o <= .003 || r <= .2) return; const k = this.c; k.save(); k.globalAlpha *= borne(o); k.shadowColor = 'rgba(4,30,17,.34)'; k.shadowBlur = r * .7 * this.e; k.shadowOffsetY = r * .28 * this.e;
    const g = k.createRadialGradient(x + r * .3, y + r * .38, r * .1, x, y, r); g.addColorStop(0, teinte(fond, '#e6ffd6', .50)); g.addColorStop(.62, fond); g.addColorStop(1, teinte(fond, '#04301a', .34)); k.fillStyle = g; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.shadowColor = 'transparent';
    k.fillStyle = 'rgba(255,255,255,.85)'; k.beginPath(); k.ellipse(x - r * .34, y - r * .40, r * .20, r * .13, -.6, 0, 7); k.fill(); k.restore();
  }
  /** Un tube d'eau couché : la confiance, un score. v de 0 à 1. */
  jauge(x, y, l, h, v, { o = 1, fond = C.pale, c = null } = {}) {
    if (o <= .003) return; const k = this.c; k.save(); k.globalAlpha *= borne(o); k.fillStyle = fond; k.beginPath(); k.roundRect(x, y, l, h, h / 2); k.fill(); const w = l * borne(v);
    if (w > 1) { k.save(); k.beginPath(); k.roundRect(x, y, l, h, h / 2); k.clip(); const g = k.createLinearGradient(x, 0, x + Math.max(w, h), 0); g.addColorStop(0, c || '#2f8f57'); g.addColorStop(1, c ? teinte(c, '#ffffff', .30) : '#7fd093'); k.fillStyle = g; k.beginPath(); k.roundRect(x, y, Math.max(w, h * .5), h, h / 2); k.fill();
      k.fillStyle = 'rgba(255,255,255,.42)'; k.beginPath(); k.roundRect(x + h * .32, y + h * .17, Math.max(0, w - h * .64), h * .16, h * .08); k.fill(); k.restore(); } k.restore();
  }
  /** Un verre d'eau debout, avec sa surface qui ondule. v de 0 à 1. */
  verre(x, y, l, h, v, { o = 1, c = C.eau, r = null, onde = 1 } = {}) {
    if (o <= .003) return; const k = this.c, R = r ?? l * .24, T = this.temps; k.save(); k.globalAlpha *= borne(o); k.fillStyle = 'rgba(16,38,26,.07)'; chemin(k, x, y, l, h, R); k.fill();
    this.dans(x, y, l, h, R, () => {
      const n = y + h * (1 - borne(v)), houle = (X, a) => (Math.sin(X * .030 + T * 1.5 + a) * 3.2 + Math.sin(X * .061 - T * 1.1 + a * 2) * 1.6) * onde * (v > .001 ? 1 : 0);
      for (const [a, op] of [[1.7, .42], [0, 1]]) { k.globalAlpha = borne(o) * op; const g = k.createLinearGradient(0, n, 0, y + h); g.addColorStop(0, teinte(c, '#e2f7e2', .42)); g.addColorStop(.35, c); g.addColorStop(1, teinte(c, '#04301a', .42)); k.fillStyle = g; k.beginPath(); k.moveTo(x, y + h); for (let X = 0; X <= l; X += 6) k.lineTo(x + X, n + houle(X, a) - (a ? 3 : 0)); k.lineTo(x + l, y + h); k.closePath(); k.fill(); }
      k.globalAlpha = borne(o); if (v > .001) { k.lineWidth = 2; k.strokeStyle = 'rgba(255,255,255,.75)'; k.beginPath(); for (let X = 0; X <= l; X += 6) k[X ? 'lineTo' : 'moveTo'](x + X, n + houle(X, 0)); k.stroke(); }
      const g = k.createLinearGradient(x, 0, x + l, 0); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(.12, 'rgba(255,255,255,.05)'); g.addColorStop(.86, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.26)'); k.fillStyle = g; k.fillRect(x, y, l, h);
    });
    k.lineWidth = 2; k.strokeStyle = 'rgba(16,38,26,.20)'; chemin(k, x, y, l, h, R); k.stroke(); k.restore();
  }

  // ---------------------------------------------------------------- photos

  /** Une photo dans un cadre arrondi. forme : 'carre' ou 'arche'. net : false garde les gros pixels visibles. vue : [x, y, l, h], la part montrée, de 0 à 1. */
  photo(nom, x, y, l, h, { o = 1, r = 24, forme = 'carre', net = true, vue = null, ombre = true } = {}) {
    const i = photo(nom), k = this.c; if (o <= .003) return; k.save(); k.globalAlpha *= borne(o); const trace = () => (forme === 'arche' ? arche(k, x, y, l, h, r) : chemin(k, x, y, l, h, r));
    if (ombre) { k.save(); k.shadowColor = 'rgba(16,38,26,.24)'; k.shadowBlur = 22 * this.e; k.shadowOffsetY = 9 * this.e; k.fillStyle = C.pale; trace(); k.fill(); k.restore(); }
    trace(); k.clip(); if (i) { const L_ = i.naturalWidth || i.width, H_ = i.naturalHeight || i.height; let [a, b, c, d] = vue || [0, 0, 1, 1]; if (!vue) { const f = Math.max(l / L_, h / H_); c = l / f / L_; d = h / f / H_; a = (1 - c) / 2; b = (1 - d) / 2; } k.imageSmoothingEnabled = net; k.drawImage(i, a * L_, b * H_, c * L_, d * H_, x, y, l, h); }
    k.lineWidth = 2; k.strokeStyle = 'rgba(255,255,255,.35)'; trace(); k.stroke(); k.restore();
  }
  /** La photo A est couverte d'eau trouble, puis l'eau s'écoule : c'est la photo B. p de 0 à 1 (à .5, tout est sous l'eau). */
  passer(A, B, x, y, l, h, p, { o = 1, r = 24 } = {}) {
    if (o <= .003) return; if (p <= .002) return this.photo(A, x, y, l, h, { o, r }); if (p >= .998) return this.photo(B, x, y, l, h, { o, r });
    const t = eau.passer(photo(A), photo(B), p, this.temps, l / h); if (!t) { this.photo(A, x, y, l, h, { o, r }); return this.photo(B, x, y, l, h, { o: o * lisse(.3, .7, p), r, ombre: false }); }
    this.calque(t, x, y, l, h, o, r, true);
  }
  /** Une photo sous l'eau trouble : « on ne sait pas encore ». niveau : 0 sèche, 1 couverte. */
  trouble(nom, x, y, l, h, niveau, { o = 1, r = 24 } = {}) { const t = niveau > .002 && eau.passer(photo(nom), photo(nom), borne(niveau) * .5, this.temps, l / h); if (!t) return this.photo(nom, x, y, l, h, { o, r }); this.calque(t, x, y, l, h, o, r, true); }
  /** La photo descend dans l'eau sombre ; la lumière n'atteint que les parties qui ont compté. grille : cases de 0 à 1. voile, niveau, eclat : de 0 à 1. */
  lumiere(nom, grille, x, y, l, h, { voile = 1, niveau = 1, eclat = 1, seuil = .5, o = 1, r = 24 } = {}) {
    this.photo(nom, x, y, l, h, { o, r }); if (voile * niveau <= .003 || o <= .003) return; const t = eau.eclairer(photo(nom), grille, { voile, niveau, eclat, seuil, temps: this.temps, l, h });
    if (t) this.calque(t, x, y, l, h, o, r, false); else { const k = this.c; this.dans(x, y, l, h, r, () => { const n = grille.length, c = l / n; grille.forEach((q, i) => q.forEach((v, j) => { k.fillStyle = `rgba(6,23,14,${.74 * voile * (1 - lisse(seuil - .15, seuil + .15, v) * eclat) * o})`; k.fillRect(x + j * c, y + i * h / n, c + .5, h / n + .5); })); }); }
  }
  calque(t, x, y, l, h, o, r, ombre) { const k = this.c; k.save(); k.globalAlpha *= borne(o); if (ombre) { k.save(); k.shadowColor = 'rgba(16,38,26,.24)'; k.shadowBlur = 22 * this.e; k.shadowOffsetY = 9 * this.e; k.fillStyle = C.pale; chemin(k, x, y, l, h, r); k.fill(); k.restore(); } chemin(k, x, y, l, h, r); k.clip(); k.drawImage(t, x, y, l, h); k.restore(); }

  // ---------------------------------------------------------------- traits

  /** Une tige qui pousse de A vers B, avec une petite pointe. p : avancement ; courbe : bombement. */
  fleche(x1, y1, x2, y2, { p = 1, c = C.limbe, e = 4, courbe = 0, pointe = true, o = 1 } = {}) {
    if (p <= .01 || o <= .003) return; const k = this.c, mx = (x1 + x2) / 2 - (y2 - y1) * courbe, my = (y1 + y2) / 2 + (x2 - x1) * courbe, B = (t) => [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2];
    k.save(); k.globalAlpha *= borne(o); k.strokeStyle = c; k.lineWidth = e; k.beginPath(); for (let i = 0; i <= 24; i++) { const [a, b] = B(borne(p) * i / 24); k[i ? 'lineTo' : 'moveTo'](a, b); } k.stroke();
    if (pointe && p > .5) { const [a, b] = B(p), [u, v] = B(Math.max(0, p - .06)), an = Math.atan2(b - v, a - u), s = e * 3 * lisse(.5, .8, p); k.beginPath(); k.moveTo(a - Math.cos(an - .55) * s, b - Math.sin(an - .55) * s); k.lineTo(a, b); k.lineTo(a - Math.cos(an + .55) * s, b - Math.sin(an + .55) * s); k.stroke(); } k.restore();
  }
  trait(x1, y1, x2, y2, { c = C.trait, e = 2, o = 1, tirets = null } = {}) { if (o <= .003) return; const k = this.c; k.save(); k.globalAlpha *= borne(o); k.strokeStyle = c; k.lineWidth = e; if (tirets) k.setLineDash(tirets); k.beginPath(); k.moveTo(x1, y1); k.lineTo(x2, y2); k.stroke(); k.restore(); }
  /** Une courbe qui se trace. pts : [[x, y], …]. */
  courbe(pts, { p = 1, c = C.limbe, e = 5, o = 1 } = {}) {
    if (p <= 0 || o <= .003 || pts.length < 2) return; const k = this.c, n = (pts.length - 1) * borne(p); k.save(); k.globalAlpha *= borne(o); k.strokeStyle = c; k.lineWidth = e; k.beginPath(); k.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) { if (i - 1 >= n) break; const q = Math.min(1, n - i + 1), [a, b] = pts[i - 1], [u, v] = pts[i]; k.lineTo(a + (u - a) * q, b + (v - b) * q); } k.stroke(); k.restore();
  }
  /** Une coche, ou une croix, tracée. */
  signe(ok, x, y, t, { p = 1, c = null, o = 1 } = {}) { const k = this.c; if (p <= 0 || o <= .003) return; k.save(); k.globalAlpha *= borne(o); k.strokeStyle = c || (ok ? C.limbe : C.tomate); k.lineWidth = t * .17; k.beginPath(); if (ok) { const a = entre(p, 0, .4), b = entre(p, .4, 1); k.moveTo(x - t * .42, y + t * .02); k.lineTo(x - t * .42 + t * .30 * a, y + t * .02 + t * .30 * a); if (b > 0) k.lineTo(x - t * .12 + t * .56 * b, y + t * .32 - t * .66 * b); } else { const a = entre(p, 0, .5), b = entre(p, .5, 1), s = t * .34; k.moveTo(x - s, y - s); k.lineTo(x - s + 2 * s * a, y - s + 2 * s * a); if (b > 0) { k.moveTo(x + s, y - s); k.lineTo(x + s - 2 * s * b, y - s + 2 * s * b); } } k.stroke(); k.restore(); }
}

// ---------------------------------------------------------------- l'eau des photos, dessinée par la carte graphique (la même que dans l'application)

const VS = 'layout(location=0) in vec2 a; out vec2 p; void main(){ p = vec2(a.x, -a.y) * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS_PASSER = `
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 sortie;
uniform sampler2D tA, tB, tEnv; uniform float uEau, uSens, uMele, uT, uRapport;
float alea(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 env(vec3 r){ vec2 q = vec2(.5 + atan(r.x, r.z) * .3183, .5 - asin(clamp(r.y, -1., 1.)) * .3183); vec3 c = textureLod(tEnv, q, 2.6).rgb; return c * c; }
void ondes(vec2 q, float t, out vec2 g, out vec3 h){
  g = vec2(0.); h = vec3(0.); float a = 1.; q += .22 * vec2(sin(q.y * 1.3 + t * .43), sin(q.x * 1.5 - t * .37));
  for (int i = 0; i < 7; i++){ float f = float(i), an = f * 2.39996 + .4, k = 1. + f * .52; vec2 d = vec2(cos(an), sin(an)) * k; float ph = dot(q, d) + t * (.55 + .42 * sqrt(k)) + f * 1.7; g += a * d * cos(ph); h -= a * sin(ph) * vec3(d.x * d.x, d.y * d.y, d.x * d.y); a *= .70; }
}
float ordre(vec2 p){ float c = sin(p.x * 7.3 + 1.3) * .5 + sin(p.x * 17.7 + p.y * 2.1 + 4.) * .3 + sin(p.x * 33. - p.y * 3.) * .14, y = uSens > 0. ? p.y : 1. - p.y; return y * .72 + .14 + c * .12 + sin(p.y * 9. + p.x * 6.) * .02; }
vec3 lire(vec2 uv, float lod){ uv = clamp(uv, .002, .998); vec3 a = textureLod(tA, uv, lod).rgb, b = textureLod(tB, uv, lod).rgb; return mix(a * a, b * b, uMele); }
void main(){
  vec2 q = vec2(p.x * uRapport, p.y); vec3 L = normalize(vec3(-.45, .62, .64)), H = normalize(L + vec3(0., 0., 1.));
  float seuil = 1.16 - uEau * 1.32, o = ordre(q), ep = o - seuil, net = max(fwidth(ep), .002), couvert = smoothstep(0., net * 1.5, ep); vec3 col = lire(p, 0.);
  if (couvert < 1.){
    float sec = -ep; col *= 1. - .30 * smoothstep(.05, 0., sec) * (1. - couvert); float reste = smoothstep(.0, .03, sec) * smoothstep(.62, .02, sec) * smoothstep(0., .10, uEau);
    for (int i = 0; i < 2; i++){ float n = i == 0 ? 15. : 31.; vec2 c = floor(q * n), f = fract(q * n) - .5; float a = alea(c + float(i) * 5. + 3.);
      if (a < reste * .5){ vec2 e = f - (vec2(alea(c + 7.1), alea(c + 3.7)) - .5) * .5; float r = (.09 + .16 * fract(a * 57.3)) * smoothstep(0., .25, reste * .5 - a + .12), k = dot(e, e) / (r * r);
        if (k < 1.){ vec2 g = e / r; float cote = dot(normalize(vec3(g.x, -g.y, .4)), normalize(vec3(L.xy, .4))); col = lire(p - g * .012, 0.) * (1.06 - .66 * cote) + vec3(1.) * pow(max(dot(normalize(vec3(g.x * .9, -g.y * .9, sqrt(1.05 - k))), H), 0.), 90.) * 1.6; } } }
  }
  if (couvert > 0.){
    float e = .006; vec2 gr = vec2(ordre(q + vec2(e, 0.)) - o, ordre(q + vec2(0., e)) - o) / e; float bord = 1. - clamp(ep / .075, 0., 1.); vec2 pl = -gr * bord * bord * 1.5;
    vec2 g; vec3 h; ondes(q * 7.4, uT * 1.15, g, h); float D = .175, det = (1. + D * h.x) * (1. + D * h.y) - D * D * h.z * h.z, filet = min(1. / sqrt(det * det + .020), 5.);
    vec2 s = g * .115 + pl, uv = p + vec2(s.x / uRapport, s.y) * .060; vec3 sous = vec3(lire(uv + s * .006, 1.9).r, lire(uv, 1.9).g, lire(uv - s * .006, 1.9).b);
    vec3 eau = sous * vec3(.70, .95, .82) * (.34 + .40 * filet) + vec3(.35, .72, .50) * (.016 + .030 * filet); vec3 n = normalize(vec3(s.x * 1.25, -s.y * 1.25, 1.)); float fr = pow(1. - n.z, 3.);
    eau += env(reflect(vec3(0., 0., -1.), n)) * (.05 + .75 * fr); eau += vec3(1., 1., .94) * (pow(max(dot(n, H), 0.), 190.) * 1.7 + pow(max(dot(n, H), 0.), 24.) * .10);
    eau *= mix(1., .58, smoothstep(.022, 0., ep) * (1. - smoothstep(.97, 1., uEau))); col = mix(col, eau, couvert);
  }
  sortie = vec4(sqrt(max(col, 0.)), 1.);
}`;
const FS_LUMIERE = `
precision highp float;
in vec2 p; out vec4 sortie;
uniform sampler2D tPhoto, tCarte; uniform vec2 uBoite; uniform float uVoile, uNiveau, uEclat, uSeuil, uT, uFlou;
const vec4 HOULE[4] = vec4[4](vec4(0.8099, 0.4966, 0.7756, 0.9747), vec4(-1.4455, 0.2805, 0.3228, -1.2135), vec4(1.3585, -1.834, 0.1344, 1.5108), vec4(0.3676, 3.5185, 0.0559, -1.8809));
float reseau(vec2 p, float t){ vec2 q = p; float c = 0.; for (int j = 0; j < 3; j++){ vec2 g = vec2(0.); vec3 m = vec3(1., 1., 0.); for (int n = 0; n < 4; n++){ vec4 h = HOULE[n]; float f = dot(h.xy, q) + t * h.w + float(n) * 1.9 + float(j) * 2.3; g += h.xy * h.z * sin(f); m -= vec3(h.xy * h.xy, h.x * h.y) * h.z * cos(f); } c += 1. / (abs(m.x * m.y - m.z * m.z) + .2); q = p + g * 1.1; } return max(0., c * .306 - .851); }
vec3 trouble(vec2 uv, vec2 pas){ vec3 c = textureLod(tPhoto, uv, uFlou).rgb * 2.; for (int i = 0; i < 8; i++){ float a = float(i) * .7854 + .39; c += textureLod(tPhoto, uv + vec2(cos(a), sin(a)) * pas * (mod(float(i), 2.) < 1. ? 1. : .55), uFlou).rgb; } return c * .1; }
void main(){
  vec2 px = p * uBoite; float onde = sin(px.x * .040 + uT * 1.3) * 2.2 + sin(px.x * .071 - uT * .9 + 1.7) * 1.3, y = px.y - (1. - uNiveau) * (uBoite.y + 24.) + 12. + onde, sous = smoothstep(-.7, .7, y);
  vec2 tremble = vec2(sin(px.y * .055 + uT * 1.7), cos(px.x * .050 - uT * 1.4)) * sous * 1.6, uv = (px + tremble) / uBoite; float r = reseau(px * .024, uT * .55 + 3.), m = texture(tCarte, uv).r, s = mix(1.25, uSeuil, uEclat) - (r - .25) * .05;
  float l = smoothstep(s - .17, s + .15, m) * step(.001, uEclat), aura = smoothstep(s - .55, s + .1, m) * min(1., uEclat); vec3 net = texture(tPhoto, uv).rgb, f = trouble(uv, 5.5 / uBoite); float g = dot(f, vec3(.30, .59, .11));
  vec3 nuit = mix(vec3(g), f, .62) * vec3(.17, .31, .235) + vec3(.004, .026, .015); nuit += mix(vec3(g), f, .5) * vec3(.10, .17, .13) * aura; nuit += vec3(.30, .52, .40) * r * (.030 + aura * .07);
  float ombre = uVoile * sous * (1. - l), bord = l * (1. - l) * 4. * uVoile * sous; vec3 c = mix(net, nuit, ombre) + vec3(.55, .74, .62) * bord * r * .10; float fil = exp(-y * y * .55) * smoothstep(0., .03, uNiveau) * (1. - smoothstep(.97, 1., uNiveau)) * uVoile; c = mix(c, vec3(.86, .97, .90), fil * .62);
  sortie = vec4(c, 1.);
}`;
const COTE = 64;
/** La grille de quelques cases devient une surface lisse dont le sommet vaut 1 : la même spline que dans l'application. */
export function adoucir(grille) {
  const axe = (n) => Array.from({ length: COTE }, (_, i) => { const x = (i + .5) * n / COTE - .5, k = Math.floor(x), t = x - k; return [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3].map((p, j) => [borne(k + j - 1, 0, n - 1), p / 6]); });
  const X = axe(grille[0].length), Y = axe(grille.length), m = new Float32Array(COTE * COTE); let haut = 1e-6;
  for (let y = 0; y < COTE; y++) for (let x = 0; x < COTE; x++) { let s = 0; for (const [l, a] of Y[y]) for (const [c, b] of X[x]) s += a * b * grille[l][c]; m[y * COTE + x] = s; if (s > haut) haut = s; }
  return m.map((v) => v / haut);
}

/** Un seul dessin partagé par toutes les photos : l'eau qui passe et la lumière de Grad-CAM. Sans carte graphique, tout reste lisible (fondu simple). */
export const eau = {
  gl: null, essaye: false, tex: new Map(), cartes: new Map(),
  pret() {
    if (this.essaye) return Boolean(this.gl) && !this.gl.isContextLost(); this.essaye = true; if (document.documentElement.classList.contains('sans-3d')) return false;
    try {
      const c = this.canvas = document.createElement('canvas'); c.width = c.height = 640; const gl = contexte(c, { antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return false;
      this.p1 = programme(gl, VS, FS_PASSER); this.p2 = programme(gl, VS, FS_LUMIERE); gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([120, 160, 130, 255])); this.env = t; this.gl = gl;
      pourGL('reflet', 256).then((im) => { this.env = texture(gl, im, { miroir: true }); im.close(); }).catch(() => {});
    } catch (e) { console.warn('eau des photos indisponible :', e.message); this.gl = null; } return Boolean(this.gl);
  },
  de(im) { if (!this.tex.has(im)) this.tex.set(im, texture(this.gl, im)); return this.tex.get(im); },
  taille(l, h) { const c = this.canvas, L_ = 640, H_ = Math.round(640 * h / l); if (c.width !== L_ || c.height !== H_) { c.width = L_; c.height = H_; } this.gl.viewport(0, 0, L_, H_); },
  poser(p, liste) { const gl = this.gl; gl.useProgram(p.p); liste.forEach(([nom, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[nom], i); }); },
  passer(A, B, p, temps, rapport) {
    if (!A || !B || !this.pret()) return null; const gl = this.gl, a = this.de(A), b = this.de(B); this.taille(rapport, 1); this.poser(this.p1, [['tA', a], ['tB', b], ['tEnv', this.env]]); const u = this.p1.u, monte = p < .5;
    gl.uniform1f(u.uEau, monte ? lisse(0, 1, p * 2) : 1 - lisse(0, 1, p * 2 - 1)); gl.uniform1f(u.uSens, monte ? -1 : 1); gl.uniform1f(u.uMele, lisse(.44, .56, p)); gl.uniform1f(u.uT, temps); gl.uniform1f(u.uRapport, rapport); gl.drawArrays(gl.TRIANGLES, 0, 3); return this.canvas;
  },
  eclairer(im, grille, { voile, niveau, eclat, seuil, temps, l, h }) {
    if (!im || !this.pret()) return null; const gl = this.gl; if (!this.cartes.has(grille)) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, COTE, COTE, 0, gl.RED, gl.FLOAT, adoucir(grille)); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); this.cartes.set(grille, t); }
    const f = this.de(im); this.taille(l, h); this.poser(this.p2, [['tPhoto', f], ['tCarte', this.cartes.get(grille)]]); const u = this.p2.u; gl.uniform2f(u.uBoite, l, h); gl.uniform1f(u.uVoile, voile); gl.uniform1f(u.uNiveau, niveau); gl.uniform1f(u.uEclat, eclat); gl.uniform1f(u.uSeuil, seuil); gl.uniform1f(u.uT, temps); gl.uniform1f(u.uFlou, 1.4);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return this.canvas;
  },
};
