// Rosée : la scène 3D, unique et permanente, derrière tous les écrans.
// La même feuille passe de la connexion à l'accueil, au guide et au résultat.
// Les écrans donnent des cibles ; la scène y va avec un peu d'inertie.

import { contexte, programme, image, texture, M } from './gl.js';
import { octets } from './images.js';
import { suivre, enMarche } from './horloge.js';
import { Perles } from './perles.js';
import { FEUILLE_VS, FEUILLE_FS, PHOTO_FS, TOMATE_VS, TOMATE_FS } from './matiere.js';

const OEIL = 3.2;                       // distance de la caméra ; la hauteur visible en z = 0 vaut 2
const RAPPORT = 880 / 1176;             // image de la feuille
const LUM = normer([-0.45, 0.62, 0.64]);

function normer(v) { const l = Math.hypot(...v); return v.map((x) => x / l); }
const borne = (x, a, b) => Math.min(b, Math.max(a, x));

const REPOS = {
  feuille: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, e: 1, rosee: 0, op: 0, pli: .55, courbe: .16, onde: .07 },
  photo: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, e: 1, eau: 0, op: 0 },
  tomate: { x: 0, y: 0, z: 0, rx: .5, ry: 0, rz: 0, e: .3, op: 0, mur: 0 },
};
// Vitesse de rapprochement vers la cible, par seconde.
const VITESSE = { eau: 1.5, rosee: 1.2, op: 6, mur: 1.6, x: 7, y: 9, e: 6, rx: 5, ry: 5.5, rz: 5, z: 6, pli: 3, courbe: 3, onde: 3 };

export class Scene {
  constructor(canvas, { base = 'img/', calme = false } = {}) {
    this.canvas = canvas; this.base = base; this.calme = calme;
    this.objets = {}; this.cibles = {}; this.vitesses = {};
    for (const [n, v] of Object.entries(REPOS)) { this.objets[n] = { ...v }; this.cibles[n] = { ...v }; this.vitesses[n] = {}; }
    this.gouttes = []; this.ronds = []; this.t = 0; this.prec = 0; this.incl = { x: 0, y: 0, cx: 0, cy: 0 };
    this.nomA = 'saine'; this.nomB = null; this.melange = 0; this.sens = 1;
    this.source = null; this.rapportPhoto = .75; this.choregraphie = null;
    this.densite = Math.min(window.devicePixelRatio || 1, 1.5); this.lent = 0; this.vu = 0;
    this.actif = true; this.pret = false; this.teinte = [1, 1, 1]; this.perles = new Perles(this);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.pret = this.perles.pret = false; this.perles.champ = null; if (this.maille) { this.maille = null; this.replanter = true; } });
    canvas.addEventListener('webglcontextrestored', () => { this.preparer().catch((err) => this.panne(err)); });
    document.addEventListener('visibilitychange', () => { this.actif = !document.hidden; if (this.actif) { this.prec = 0; this.reveiller(); } });
    window.addEventListener('resize', () => this.dimensionner());
  }

  panne(err) { console.warn('scène 3D indisponible :', err && err.message); document.documentElement.classList.add('sans-3d'); document.documentElement.classList.remove('rosee-prete'); this.pret = false; }

  async preparer() {
    const gl = this.gl = this.gl || contexte(this.canvas);
    if (!gl) throw new Error('WebGL2 absent');
    this.textures = new Map(); this.enCours = new Map();
    this.pF = programme(gl, FEUILLE_VS, FEUILLE_FS);
    this.pP = programme(gl, FEUILLE_VS, PHOTO_FS);
    this.pT = programme(gl, TOMATE_VS, TOMATE_FS);
    this.grille = this.creerGrille(34, 46);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 0);
    this.dimensionner();
    const feuille = Promise.all(['reflet', 'relief_dessus', 'relief_revers', `dessus_${this.nomA}`, `revers_${this.nomA}`].map((n) => this.charger(n)));
    if (this.perles.voulue) { feuille.catch((e) => this.panne(e)); await this.charger('reflet'); } else await feuille;      // l'entrée ne montre que la rosée : la feuille arrive derrière
    if (this.source) this.envoyerPhoto(); if (this.replanter) { this.replanter = false; this.chargerTomate().catch(() => {}); }
    this.pret = true; if (this.perles.voulue) await this.rosee(1); this.reveiller();
  }

  /** La rosée vivante : 1 pour la montrer, 0 pour l'effacer. Le limbe n'est chargé que si on la demande. */
  rosee(cible) {
    const p = this.perles; if (cible > 0 && !p.voulue) p.renaitre(); p.voulue = cible > 0; p.cible = cible; if (!this.pret) return;
    if (p.voulue && !p.pret && !p.attente) p.attente = p.preparer().then(() => { p.attente = null; document.documentElement.classList.add('rosee-prete'); this.reveiller(); }).catch((e) => { p.attente = null; this.panne(e); });
    this.reveiller(); return p.attente;
  }

  charger(nom) {
    if (this.textures.has(nom)) return Promise.resolve(this.textures.get(nom));
    if (!this.enCours.has(nom)) {
      this.enCours.set(nom, image(`${this.base}${nom}.webp`).then((im) => {
        const t = texture(this.gl, im, { miroir: nom === 'reflet' }); im.close();
        this.textures.set(nom, t); this.enCours.delete(nom); return t;
      }));
    }
    return this.enCours.get(nom);
  }

  creerGrille(nx, ny) {
    const gl = this.gl, s = [], t = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) s.push(i / nx, j / ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; t.push(a, b, d, a, d, c); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: t.length };
  }

  async chargerTomate() {
    if (this.maille || !this.gl) return;
    await this.charger('tomate');
    const b = octets('tomate_bin').buffer, v = new DataView(b), n = v.getUint32(4, true), k = v.getUint32(8, true);
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const tampon = (loc, taille, type, off, oct) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, off, oct), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, taille, type, true, 0, 0);
    };
    let o = 12; tampon(0, 3, gl.SHORT, o, n * 6); o += n * 6; tampon(1, 3, gl.SHORT, o, n * 6); o += n * 6;
    tampon(2, 2, gl.UNSIGNED_SHORT, o, n * 4); o += n * 4;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, o, k * 2), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.maille = { vao, n: k };
  }

  dimensionner() {
    const l = window.innerWidth || 1, h = window.innerHeight || 1;
    this.k = h / 600; this.W = l / this.k; this.H = 600; this.ratio = l / h;      // k : pixels d'écran par unité
    this.canvas.width = Math.round(l * this.densite); this.canvas.height = Math.round(h * this.densite);
    if (this.gl) { this.gl.viewport(0, 0, this.canvas.width, this.canvas.height); if (this.perles.pret) this.perles.dimensionner(); }
    this.PV = M.fois(M.perspective(2 * Math.atan(1 / OEIL), this.ratio, .5, 9), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -OEIL, 1]);
    this.reveiller();
  }

  // --- ce que les écrans demandent

  viser(nom, cible, vitesses) {
    const c = this.cibles[nom]; let neuf = false;
    for (const k in cible) { if (Math.abs(c[k] - cible[k]) > .02) neuf = true; c[k] = cible[k]; }
    if (vitesses) this.vitesses[nom] = { ...vitesses };
    if (neuf) this.reveiller();
  }
  fixer(nom, valeurs) { Object.assign(this.objets[nom], valeurs); Object.assign(this.cibles[nom], valeurs); this.reveiller(); }

  /** Place un objet sur un élément de la page : centre et hauteur en pixels d'écran. */
  sur(el, part = 1) {
    const r = el.getBoundingClientRect();
    return this.lieu(r.left + r.width / 2, r.top + r.height / 2, r.height * part);
  }
  lieu(px, py, hauteur) {
    const L = this.W * this.k, H = this.H * this.k; return { x: (px / L * 2 - 1) * this.ratio, y: 1 - py / H * 2, e: hauteur / H * 2 };
  }

  async maladie(nom) {
    if (nom === (this.nomB || this.nomA)) return;
    this.voulue = nom;
    await Promise.all([this.charger(`dessus_${nom}`), this.charger(`revers_${nom}`)]);
    if (this.voulue !== nom) return;
    if (this.nomB && this.melange > .5) { this.nomA = this.nomB; }
    this.nomB = nom; this.melange = 0; this.reveiller();
  }

  /** Les images des autres maladies quittent la mémoire du téléphone ; elles seront relues au besoin. */
  alleger() {
    for (const [n, t] of [...this.textures]) if (/^(dessus|revers)_/.test(n) && !['saine', this.nomA, this.voulue].some((m) => n.endsWith(`_${m}`))) { this.gl.deleteTexture(t); this.textures.delete(n); }
  }

  /** Photo de l'utilisateur, posée sous l'eau. */
  async photographier(url) {
    this.source = await image(url); this.rapportSource = this.source.width / this.source.height;
    if (this.gl && this.pret) this.envoyerPhoto();
  }
  envoyerPhoto() {
    const a = this.textures.get('photo'); if (a) this.gl.deleteTexture(a);
    this.textures.set('photo', texture(this.gl, this.source)); this.reveiller();
  }

  toucher(px, py) {
    const o = this.objets.photo;
    if (o.op > .5) {
      const l = this.lieu(px, py, 0);
      const u = (l.x - o.x) / o.e + this.rapportPhoto / 2, v = .5 - (l.y - o.y) / o.e;
      if (u > 0 && u < this.rapportPhoto && v > 0 && v < 1) { this.ronds.unshift([u, v, 0, 1]); this.ronds.length = Math.min(this.ronds.length, 4); }
    }
    this.reveiller();
  }

  perler() {                                        // une vraie goutte d'eau, de temps en temps
    if (this.gouttes.length < 3) this.gouttes.push({ x: RAPPORT * (.3 + Math.random() * .4), y: .18 + Math.random() * .3, r: 0, rc: .016 + Math.random() * .010, vy: 0, attente: 2.5 + Math.random() * 3 });
  }

  incliner(x, y) {
    x = borne(x, -1, 1); y = borne(y, -1, 1);
    if (this.calme || Math.abs(x - this.incl.cx) + Math.abs(y - this.incl.cy) < .015) return;
    this.incl.cx = x; this.incl.cy = y;
    if (enMarche(this)) { this.eveil = Math.max(this.eveil, 3); suivre(this); }
  }

  // --- boucle

  reveiller() { this.eveil = 90; if (this.actif) suivre(this); }

  /** Rien de visible, ou animations réduites et tout est posé : la boucle s'arrête jusqu'au prochain réveil. */
  enVie() {
    if (this.eveil > 0) return true;
    if (this.calme) return false;
    if (this.perles.op > .003 || this.perles.cible > 0) return true;
    return Object.keys(this.objets).some((n) => this.objets[n].op > .01 || this.cibles[n].op > .01);
  }

  /** Une image. Rend l'allure de la suite : au repos (personne ne touche, l'eau ne coule pas), 30 par seconde suffisent. */
  pas(ms) {
    if (!this.actif || !this.pret) { this.prec = 0; return false; }      // preparer la réveillera
    const dt = this.prec ? borne((ms - this.prec) / 1000, .001, .05) : .016; const brut = this.prec ? ms - this.prec : 16; this.prec = ms;
    if (this.choregraphie) this.choregraphie(this, dt);
    const bouge = this.avancer(dt);
    this.surveiller(brut); this.dessiner();                          // dans cet ordre : changer la finesse vide l'image
    if (!bouge) this.eveil--;
    if (this.enVie()) return this.eveil > 0 ? 'vite' : 'repos';
    this.prec = 0; return false;
  }

  surveiller(brut) {                                // trop lent : on baisse la finesse, jamais la fluidité
    if (++this.vu < 50 || brut > 200 || this.eveil <= 0) return;
    this.lent = this.lent * .94 + brut * .06;
    if (this.vu % 60 === 0 && this.lent > 24 && this.densite > .55) { this.densite = Math.max(.5, this.densite * .82); this.lent = 16; this.vu = 0; this.dimensionner(); }
  }

  avancer(dt) {
    this.t += this.calme ? 0 : dt; let bouge = false; const net = this.calme || this.perles.retenu;      // au départ, tout est déjà en place derrière l'écran de démarrage
    for (const nom of Object.keys(this.objets)) {
      const o = this.objets[nom], c = this.cibles[nom], vit = this.vitesses[nom];
      for (const k in c) {
        const d = c[k] - o[k];
        if (Math.abs(d) < 1e-4) { o[k] = c[k]; continue; }
        if (Math.abs(d) > (nom === 'tomate' && k === 'ry' ? .05 : .014)) bouge = true;      // le balancement du repos, et la tomate qui tourne sans fin, ne comptent pas
        o[k] += net ? d : (k === 'eau' ? Math.sign(d) * Math.min(Math.abs(d), dt * (vit[k] || .75)) : d * (1 - Math.exp(-(vit[k] || VITESSE[k] || 5) * dt)));
      }
    }
    if (this.nomB) {
      this.melange = Math.min(1, this.melange + (this.calme ? 1 : dt * 2.2)); bouge = true;
      if (this.melange >= 1) { this.nomA = this.nomB; this.nomB = null; this.melange = 0; this.alleger(); }
    }
    const e = this.perles; if (e.pret && (e.op > .003 || e.cible > 0)) {
      e.op += this.calme ? e.cible - e.op : (e.cible - e.op) * (1 - Math.exp(-(e.cible > e.op ? 7 : 4.2) * dt)); if (Math.abs(e.cible - e.op) < .004) e.op = e.cible;
      if (e.avancer(dt) || e.op !== e.cible) bouge = true; if (!e.op && !e.cible) e.liberer();
    }
    const k = 1 - Math.exp(-4 * dt); this.incl.x += (this.incl.cx - this.incl.x) * k; this.incl.y += (this.incl.cy - this.incl.y) * k;
    for (const g of this.gouttes) {
      if (g.r < g.rc && g.y < .8) g.r += dt * .012;
      if ((g.attente -= dt) > 0) continue;
      const frein = .55 + .45 * Math.sin(g.y * 31 + g.x * 17);           // la goutte accroche, puis repart
      g.vy += (.42 * frein - g.vy * 1.9) * dt; g.y += g.vy * dt;
      g.x += (RAPPORT * .497 - g.x) * dt * .5 * Math.max(0, g.y - .3); if (g.y > .84) g.r -= dt * .05;
    }
    this.gouttes = this.gouttes.filter((g) => g.y < 1.05 && (g.r > .001 || g.y < .8));
    for (const r of this.ronds) r[2] += dt;
    this.ronds = this.ronds.filter((r) => r[2] < 3);
    return bouge || this.ronds.length > 0;
  }

  lier(prog, unite, nom, uniforme) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, this.textures.get(nom)); gl.uniform1i(prog.u[uniforme], unite);
  }

  communs(prog, o) {
    const gl = this.gl; gl.useProgram(prog.p);
    const p = { ...o, rx: o.rx + this.incl.y * .10, ry: o.ry + this.incl.x * .16 };
    gl.uniformMatrix4fv(prog.u.uPV, false, this.PV); gl.uniformMatrix4fv(prog.u.uM, false, M.pose(p));
    gl.uniform3f(prog.u.uOeil, 0, 0, OEIL); gl.uniform3fv(prog.u.uLum, LUM);
    gl.uniform1f(prog.u.uOpacite, o.op); gl.uniform3fv(prog.u.uTeinte, this.teinte);
    this.lier(prog, 3, 'reflet', 'tEnv');
  }

  dessiner() {
    const gl = this.gl; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { feuille: f, photo: h, tomate: m } = this.objets, eau = this.perles.pret && this.perles.op > .003;
    if (eau && this.perles.op > .997) { this.perles.dessiner(); return; }

    if (h.op > .01 && this.textures.has('photo')) {
      const p = this.pP; this.communs(p, h);
      const rp = this.rapportPhoto, rs = this.rapportSource;
      const cx = rs > rp ? rp / rs : 1, cy = rs > rp ? 1 : rs / rp;
      gl.uniform4f(p.u.uCadre, cx, cy, (1 - cx) / 2, (1 - cy) / 2);
      gl.uniform2f(p.u.uDemi, rp / 2, .5); gl.uniform4f(p.u.uForme, 0, .05, 0, this.t); gl.uniform1f(p.u.uFace, 1);
      gl.uniform1f(p.u.uEau, h.eau); gl.uniform1f(p.u.uSens, this.sens); gl.uniform1f(p.u.uT, this.t); gl.uniform1f(p.u.uRapport, rp); gl.uniform1f(p.u.uRayon, .045);
      const r = new Float32Array(16); this.ronds.forEach((x, i) => r.set(x, i * 4)); gl.uniform4fv(p.u.uRonds, r);
      this.lier(p, 0, 'photo', 'tA');
      gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.grille.vao); gl.drawElements(gl.TRIANGLES, this.grille.n, gl.UNSIGNED_SHORT, 0);
    }

    // chaque objet a sa propre profondeur : celui qui s'efface ne découpe pas celui qui arrive
    if (f.op > .01 && ['relief_dessus', 'relief_revers', `dessus_${this.nomA}`, `revers_${this.nomA}`].every((n) => this.textures.has(n))) {
      const p = this.pF; gl.clear(gl.DEPTH_BUFFER_BIT); this.communs(p, f);
      gl.uniform2f(p.u.uDemi, RAPPORT / 2, .5); gl.uniform1f(p.u.uRapport, RAPPORT);
      gl.uniform4f(p.u.uForme, f.pli, f.courbe, f.onde, this.t); gl.uniform1f(p.u.uRosee, f.rosee);
      gl.uniform1f(p.u.uMelange, this.nomB ? this.melange * this.melange * (3 - 2 * this.melange) : 0);
      const g = new Float32Array(20); this.gouttes.slice(0, 5).forEach((x, i) => g.set([x.x, x.y, Math.max(0, x.r), 0], i * 4)); gl.uniform4fv(p.u.uGouttes, g);
      gl.bindVertexArray(this.grille.vao); gl.enable(gl.CULL_FACE);
      for (const [cache, face, signe] of [[gl.FRONT, 'revers', -1], [gl.BACK, 'dessus', 1]]) {
        gl.cullFace(cache); gl.uniform1f(p.u.uFace, signe);
        this.lier(p, 0, `${face}_${this.nomA}`, 'tA'); this.lier(p, 1, `${face}_${this.nomB || this.nomA}`, 'tB'); this.lier(p, 2, `relief_${face}`, 'tRelief');
        gl.drawElements(gl.TRIANGLES, this.grille.n, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.CULL_FACE);
    }

    if (m.op > .01 && this.maille) {
      const p = this.pT; gl.clear(gl.DEPTH_BUFFER_BIT); this.communs(p, m);
      gl.uniform1f(p.u.uMur, m.mur); this.lier(p, 0, 'tomate', 'tA');
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.bindVertexArray(this.maille.vao); gl.drawElements(gl.TRIANGLES, this.maille.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE);
    }
    gl.bindVertexArray(null); if (eau) this.perles.dessiner();
  }
}
