// Rosée : la rosée vivante. Des gouttes d'eau sur un limbe de tomate vu de tout près.
// Le processeur déplace les gouttes. La carte graphique dessine leur champ (épaisseur et pente, additionnées :
// deux gouttes voisines se rejoignent toutes seules), puis l'eau : elle grossit les nervures, rassemble
// la lumière d'un côté et porte son ombre de l'autre.
import { programme, image, texture } from './gl.js';
import { MOTS } from './mots.js';
import { lisse } from './dom.js';

const PORTEE = 1 / .6;                                  // le champ d'une goutte va plus loin qu'elle ; son bord est à 0,6
const SEUIL = '.262144';                                // (1 - 0,6²)³
const hasard = (a, b) => a + Math.random() * (b - a);
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const CHAMP_VS = `
precision highp float;
layout(location=0) in vec2 a;
layout(location=1) in vec3 g;           // x, y, rayon, en pixels de page
layout(location=2) in vec4 e;           // axe de la déformation, étirement, graine
uniform vec2 uTaille;
out vec2 q; flat out vec4 f; flat out float r;
void main(){
  vec2 u = e.xy, v = vec2(-u.y, u.x), c = a * 1.14;
  r = g.z * ${PORTEE.toFixed(4)}; q = c; f = e;
  vec2 p = g.xy + (u * c.x * (1. + e.z) + v * c.y * (1. - e.z * .42)) * r;
  gl_Position = vec4(p.x / uTaille.x * 2. - 1., 1. - p.y / uTaille.y * 2., 0., 1.);
}`;
const CHAMP_FS = `
precision highp float;
in vec2 q; flat in vec4 f; flat in float r; out vec4 o;
void main(){
  float an = atan(q.y, q.x), m = smoothstep(4., 14., r) * .8 + .2;
  vec2 s = q * (1. + m * (.055 * sin(an * 2. + f.w * 6.3) + .035 * sin(an * 3. + f.w * 17.)));
  float k = 1. - dot(s, s); if (k <= 0.) discard;
  vec2 g = -6. * k * k * s;
  o = vec4(k * k * k, (f.xy * g.x + vec2(-f.y, f.x) * g.y) / r, k * k * k * r);
}`;

// Le mot « Rosée » en eau : la même épaisseur et les mêmes pentes, lues dans une image. uM le fait venir et partir.
const MOT_VS = `
layout(location=0) in vec2 a; uniform vec2 uTaille; uniform vec4 uPlace; out vec2 q;
void main(){ q = a * .5 + .5; vec2 p = uPlace.xy + q * uPlace.zw; gl_Position = vec4(p.x / uTaille.x * 2. - 1., 1. - p.y / uTaille.y * 2., 0., 1.); }`;
const MOT_FS = `
precision highp float; uniform sampler2D tMot; uniform float uM, uPente, uDemi; in vec2 q; out vec4 o;
void main(){
  vec3 t = texture(tMot, q).rgb; float m = clamp(uM * 1.7 - q.x * .7, 0., 1.), s = 1. - t.r, f = pow(1. - s * s, 3.) * m; if (f < .004) discard;
  o = vec4(f, (t.gb * 2. - 1.) * uPente * m, f * uDemi / .6);
}`;

const EAU_VS = `layout(location=0) in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const EAU_FS = `
precision highp float; precision highp sampler2D;
uniform sampler2D tChamp, tLimbe, tRelief, tEnv, tMot;
uniform vec4 uPlace; uniform float uMot;             // où est le mot, et combien il est formé
uniform vec2 uTaille, uIncl, uLumiere, uFoyer;    // page en pixels, inclinaison, d'où vient la lumière, centre de la tache claire
uniform float uDensite, uZoom, uT, uOpacite, uJour, uVoileHaut, uVoileBas;
uniform vec3 uSoleil, uOmbre;
out vec4 sortie;

float alea(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 surLimbe(vec2 p){ float c = max(uTaille.y, uTaille.x / 1.7778); return (p - uTaille * .5) / (c * vec2(1.7778, 1.) * uZoom) + .5 + uIncl * .012; }
float clarte(vec2 p){                                  // la lumière traverse la feuille : une tache douce, qui bouge à peine
  vec2 d = (p - uFoyer) / uTaille.y; float n = sin(p.x * .011 + uT * .13) * sin(p.y * .008 - uT * .09) * .10;
  return mix(.09, 1.16, exp(-dot(d, d) * 6.8)) + n * .6;
}
vec3 env(vec3 r){
  vec2 q = vec2(.5 + atan(r.x, r.z) * .3183, .5 - asin(clamp(r.y, -1., 1.)) * .3183);
  vec3 c = textureLod(tEnv, q, 4.).rgb; return c * c;
}

void main(){
  vec2 P = vec2(gl_FragCoord.x, uTaille.y * uDensite - gl_FragCoord.y) / uDensite;      // pixels de page, y vers le bas
  vec4 c = texture(tChamp, gl_FragCoord.xy / (uTaille * uDensite));
  float f = c.r, R = c.a / max(f, 1e-4), s = sqrt(max(1. - pow(max(f, 1e-6), .33333), 0.)), ro = s / .6;
  float pente = length(c.gb), attendue = 6. * s * (1. - s * s) * (1. - s * s) / max(R, 1.);
  vec2 d = pente > 1e-6 ? -c.gb / pente : vec2(0.);                                       // vers le bord de la goutte
  float net = clamp(pente / max(attendue, 1e-6), 0., 1.);
  float dedans = f > .02 ? smoothstep(-.6, .6, (f - ${SEUIL}) / max(pente, 1e-5) * uDensite) : 0.;
  vec2 L = uLumiere;                                                                       // vers la lumière, y vers le bas
  vec2 qm = (P - uPlace.xy) / uPlace.zw; float lettre = 0., autour = 0.;
  if (uMot > .01 && qm.x > 0. && qm.x < 1. && qm.y > 0. && qm.y < 1.){
    float m = clamp(uMot * 1.7 - qm.x * .7, 0., 1.); lettre = smoothstep(.36, .42, textureLod(tMot, qm, 0.).r) * m; autour = smoothstep(.02, .50, textureLod(tMot, qm, 3.6).r) * m;
  }

  // --- la feuille nue
  vec3 col = vec3(0.); float l = clarte(P);
  if (dedans < 1.){
    vec2 uv = surLimbe(P); vec3 t = texture(tLimbe, uv).rgb; t *= t; vec2 n = texture(tRelief, uv).xy * 2. - 1.;
    col = t * (uOmbre + uSoleil * l * (1. + .85 * dot(n, L)));
    col += uSoleil * .05 * pow(max(dot(normalize(vec3(n * .9, 1.)), normalize(vec3(L, .9))), 0.), 18.) * l;
    col *= 1. - .60 * autour;
    if (f > .0005){                                                                         // ombre portée, et lumière rassemblée au pied
      vec4 o4 = texture(tChamp, vec2(P.x + L.x * R * .22, uTaille.y - P.y - L.y * R * .22) / uTaille);
      float o = o4.r * smoothstep(.45, .85, o4.a / max(o4.r, 1e-4) / max(R, .01));          // seulement sa propre ombre
      col *= 1. - .70 * smoothstep(.02, .40, o);
      float foyer = exp(-pow((ro - 1.10) / mix(.17, .09, smoothstep(20., 70., R)), 2.)) * pow(max(dot(d, -L), 0.), 8.);
      col += (t * 1.5 + .006) * uSoleil * foyer * (1.4 + 5.5 * l) * smoothstep(3., 12., R);
    }
  }

  // --- la goutte
  if (dedans > 0.){
    float r = R * .6, sg = min(ro, 1.) * net, s2 = sg * sg; vec3 n = vec3(d * sg * .94, sqrt(1. - s2 * .8836));
    vec2 dec = d * r * .50 * sg * (1. - s2 * s2) - uIncl * r * .12 * (1. - s2);                // elle grossit au centre et rejoint la feuille au bord
    vec2 a = surLimbe(P - dec), b = d * r * s2 * .022 / (uTaille.y * vec2(1.7778, 1.) * uZoom);
    vec3 v = vec3(texture(tLimbe, a - b).r, texture(tLimbe, a).g, texture(tLimbe, a + b).b); v *= v;
    float vers = dot(d, L), gros = smoothstep(4., 11., R);
    float gain = 1.10 - .62 * vers * smoothstep(.10, 1., sg) + (1.2 + 1.6 * l) * pow(max(-vers, 0.), 2.4) * smoothstep(.28, .92, sg);
    vec3 eau = v * (uOmbre * 1.1 + uSoleil * (l * .92 + .10)) * mix(1.7, gain, gros) + uSoleil * .012 * (l + .3);
    eau *= 1. - .62 * smoothstep(.72, 1., sg) * smoothstep(-.45, .55, vers) * gros;             // liseré sombre du côté de la lumière
    vec3 re = reflect(vec3(0., 0., -1.), vec3(n.x, -n.y, n.z)); float fr = pow(1. - n.z, 3.5);
    eau += env(re) * uSoleil * (.10 + .85 * fr);
    vec2 w = vec2(re.x, -re.y) - (L * .78 + uIncl * .22), ax = normalize(L + 1e-4); w = vec2(dot(w, vec2(-ax.y, ax.x)), dot(w, ax));   // le ciel de la serre, en petit
    float ciel = (1. - smoothstep(.16, .46, abs(w.x))) * (1. - smoothstep(.02, .30, abs(w.y + .30 * w.x * w.x)));
    float eclat = exp(-dot(w, w) * mix(60., 420., gros));
    eau += uSoleil * (ciel * .17 + eclat * (1.6 + 2.6 * gros));
    if (lettre > 0.){                                                                          // les lettres : la même eau, mais qui garde la lumière sur ses bords
      vec3 clair = v * (uOmbre + uSoleil * (.95 + .9 * l)) * (1.15 + .5 * (1. - sg)) + uSoleil * vec3(.80, 1., .88) * .020;
      float levre = smoothstep(.50, .86, sg) * (1. - smoothstep(.93, 1., sg));
      clair += uSoleil * vec3(.92, 1., .95) * levre * (.10 + .62 * pow(max(-vers, 0.), 1.5) + .46 * pow(max(vers, 0.), 2.2));
      clair += env(re) * uSoleil * (.10 + .85 * fr) + uSoleil * (ciel * .26 + eclat * 2.4);
      eau = mix(eau, clair, lettre);
    }
    col = mix(col, eau, dedans);
  }

  float y = P.y / uTaille.y;                                                                  // le texte se pose sur du calme
  col *= mix(mix(uVoileHaut, 1., smoothstep(.0, .34, y)), 1., lettre * dedans) * mix(uVoileBas, 1., smoothstep(1., .50, y));
  col *= uJour; col = col * (2.51 * col + .03) / (col * (2.43 * col + .59) + .14);
  col = sqrt(clamp(col, 0., 1.)) + (alea(gl_FragCoord.xy + fract(uT) * 61.) - .5) * .012;
  sortie = vec4(col, 1.) * uOpacite;
}`;

export class Perles {
  constructor(scene) {
    this.scene = scene; this.M = MOTS.vision; this.op = 0; this.cible = 0; this.zoom = 1; this.jour = 0; this.g = { x: 0, y: .6 }; this.doigt = null; this.but = null;
    this.l = []; this.t = 0; this.heurts = 0; this.voile = [.50, .20]; this.foyer = [.50, .43]; this.teintes = { soleil: [1.36, 1.36, 1.12], ombre: [.15, .20, .18] };
    this.mot = null; this.ecrit = 0; this.chrono = 0; this.traits = []; this.cache = false; this.montre = 1; this.oeuf = null;
  }

  async preparer() {
    const gl = this.gl = this.scene.gl; this.pret = false;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('champ de gouttes impossible');
    this.pC = programme(gl, CHAMP_VS, CHAMP_FS); this.pM = programme(gl, MOT_VS, MOT_FS); this.pE = programme(gl, EAU_VS, EAU_FS);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tampon = gl.createBuffer(); this.donnees = new Float32Array(7 * 640); gl.bindBuffer(gl.ARRAY_BUFFER, this.tampon); gl.bufferData(gl.ARRAY_BUFFER, this.donnees.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(2, 1);
    this.plein = gl.createVertexArray(); gl.bindVertexArray(this.plein);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); this.champ = null;
    const [a, b, c] = await Promise.all(['limbe', 'relief_limbe', this.M.image].map((n) => image(`${this.scene.base}${n}.webp`)));
    this.tLimbe = texture(gl, a, { miroir: true }); this.tRelief = texture(gl, b, { miroir: true }); this.tMot = texture(gl, c); a.close(); b.close(); c.close();
    this.dimensionner(); this.semer(); if (this.oeuf) this.eclater(); this.pret = true;
  }
  /** Le mot à écrire. À appeler avant de montrer la rosée. */
  choisir(nom) { const m = MOTS[nom]; if (m === this.M) return; this.M = m; this.mot = null; this.traits = []; if (this.pret) image(`${this.scene.base}${m.image}.webp`).then((im) => { if (!this.pret || this.M !== m) return; this.gl.deleteTexture(this.tMot); this.tMot = texture(this.gl, im); im.close(); }).catch(() => {}); }
  /** On revient à cet écran : la rosée se dépose de nouveau, le mot s'écrit de nouveau. */
  renaitre() { this.but = null; this.doigt = null; this.jour = 0; this.ecrit = 0; this.chrono = 0; this.montre = 1; const m = this.mot; this.mot = null; if (this.pret) this.semer(); if (m) this.mot = m; if (m && this.pret) { this.mot = null; this.placerMot(m.x, m.y, m.l); } }
  /** Le départ : une seule goutte, celle de l'écran de démarrage. Elle éclate, et c'est la rosée. */
  eclore(x, y, r) { this.oeuf = { x, y, r }; this.op = 1; if (this.pret) this.eclater(); }
  eclater() {
    const { x, y, r } = this.oeuf; this.oeuf = null; if (this.scene.calme) return;
    for (const b of this.l) if (!b.fixe) {
      const d = Math.hypot(b.x - x, b.y - y); b.plein = b.but; b.but = b.r = 0;
      b.vol = { x, y, a: b.x, b: b.y, t: -.36 - Math.random() * .08, duree: .46 + d * .0008 + Math.random() * .18 }; b.x = x; b.y = y;
    }
    this.l.unshift(this.goutte(x, y, r, { age: 0 })); this.chrono = -.5;
  }
  liberer() {                                             // l'écran d'accueil passé, le limbe quitte la mémoire
    const gl = this.gl; if (!this.pret) return; this.pret = false;
    for (const t of [this.tLimbe, this.tRelief, this.tMot, this.champ]) gl.deleteTexture(t); gl.deleteFramebuffer(this.cadre); this.champ = null; this.l = [];
  }
  dimensionner() {
    const gl = this.gl, w = this.scene.canvas.width, h = this.scene.canvas.height; if (this.champ && this.lc === w && this.hc === h) return;
    if (this.champ) { gl.deleteTexture(this.champ); gl.deleteFramebuffer(this.cadre); }
    this.lc = w; this.hc = h; this.champ = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.champ);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.cadre = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.cadre); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.champ, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // --- les gouttes

  goutte(x, y, r, plus = {}) { return { x, y, r, but: r, vx: 0, vy: 0, ax: 1, ay: 0, e: 0, ve: 0, g: Math.random(), parcouru: 0, ...plus }; }
  /** `calme` : là où se pose le texte, seulement de toutes petites gouttes. */
  libre(x, y, r, marge = 1.22) { const c = this.texte; if (c && r > 2.2 && x > c[0] - r && x < c[2] + r && y > c[1] - r && y < c[3] + r) return false; return !this.l.some((b) => Math.hypot(b.x - x, b.y - y) < (Math.max(b.r, b.but) + r) * marge) && !this.traits.some((b) => Math.hypot(b.x - x, b.y - y) < b.r * 1.75 + r); }
  /** Le mot s'écrit là : des perles se posent sur les traits, gonflent et se rejoignent. */
  placerMot(x, y, l) {
    const m = this.mot; if (m && Math.abs(m.x - x) + Math.abs(m.y - y) + Math.abs(m.l - l) < .5) return;
    const w = l / (1 - 2 * this.M.marge), deja = m && this.ecrit > .5; this.mot = { x, y, l };
    this.traits = this.M.perles.map(([a, b, r]) => ({ x: x + (a - this.M.marge) * w, y: y + (b - this.M.marge) * w, r: r * w }));
    if (deja || !this.compte) return; this.l = this.l.filter((b) => { const v = b.vol, bx = v ? v.a : b.x, by = v ? v.b : b.y; return b.age !== undefined || !b.fixe && ((b.r < 1 && !v) || this.traits.every((t) => Math.hypot(t.x - bx, t.y - by) > t.r * 1.75 + (v ? b.plein : b.but))); }); this.ecrit = 0; this.chrono = Math.min(0, this.chrono);
    for (const t of this.traits) this.l.push(this.goutte(t.x, t.y, 0, { but: 0, fixe: true, part: .15 + (t.x - x) / l * .55 + Math.random() * .4, plein: t.r * hasard(.86, 1.04) }));
  }
  semer() {
    const { W, H } = this.scene; this.l = []; const aire = W * H / (384 * 832);
    const poser = (n, a, b, zone) => { for (let i = 0; i < n * aire; i++) for (let k = 0; k < 24; k++) { const r = hasard(a, b), [x, y] = zone(); if (this.libre(x, y, r)) { this.l.push(this.goutte(x, y, 0, { but: r })); break; } } };
    const partout = () => [hasard(-6, W + 6), hasard(-6, H + 6)], milieu = () => [hasard(W * .06, W * .94), hasard(H * .25, H * .63)];
    poser(3, 21, 29, milieu); poser(7, 13, 19, milieu); poser(16, 7, 12, partout); poser(44, 3.4, 6.5, partout); poser(210, 1, 2.8, partout);
    this.compte = this.l.length; if (this.mot) { const m = this.mot; this.mot = null; this.placerMot(m.x, m.y, m.l); }
  }
  condenser() {                                           // l'air dépose toujours un peu d'eau
    const { W, H } = this.scene, r = Math.random() < .10 ? hasard(6, 13) : Math.random() < .3 ? hasard(3, 6) : hasard(1, 2.7), x = hasard(0, W), y = hasard(0, H);
    if (this.libre(x, y, r)) this.l.push(this.goutte(x, y, 0, { but: r }));
  }
  secouer(x, y, force, rayon = 120) { for (const b of this.l) { const d = Math.hypot(b.x - x, b.y - y); if (d < rayon && b.r > 3) b.ve += force * (1 - d / rayon); } }

  toucher(x, y) { this.doigt = { x, y }; const { W, H } = this.scene; if (this.libre(x, y, 6, 1) && x > 0 && x < W && y < H) this.l.push(this.goutte(x, y, 2, { but: 9 })); this.scene.reveiller(); }
  glisser(x, y) { if (this.doigt) { this.doigt.x = x; this.doigt.y = y; this.scene.reveiller(); } }
  lacher() { this.doigt = null; }
  /** Toute la rosée se rassemble en une seule goutte. */
  rassembler(x, y, r) { const fini = new Promise((f) => { this.finir = f; }); this.but = { x, y, r, t: 0 }; this.doigt = null; let m = null;
    if (!this.l.some((b) => b.fixe) && this.ecrit > .3) for (const t of this.traits) this.l.push(this.goutte(t.x, t.y, t.r * .8, { but: t.r })); for (const b of this.l) { b.fixe = false; b.vol = null; if (b.age !== undefined) delete b.age; }
    for (const b of this.l) if (b.r > 6 && (!m || Math.hypot(b.x - x, b.y - y) < Math.hypot(m.x - x, m.y - y))) m = b; if (!m) { m = this.goutte(x, y, 4); this.l.push(m); } m.maitre = true; this.scene.reveiller(); return fini; }

  /** Rend vrai quand quelque chose bouge vite. */
  avancer(dt) {
    if (!this.pret) return false; if (this.retenu) dt = 0;      // l'écran de démarrage est encore devant
    const { W, H } = this.scene, calme = this.scene.calme; this.t += calme ? 0 : dt; let vif = false;
    { const v = this.cache ? 0 : 1; if (Math.abs(v - this.montre) > .004) { this.montre += (v - this.montre) * (calme ? 1 : 1 - Math.exp(-9 * dt)); vif = true; } else this.montre = v; }
    this.jour += (1 - this.jour) * (calme ? 1 : 1 - Math.exp(-1.5 * dt));
    if (this.but) { this.but.t += dt; this.ecrit = Math.max(0, this.ecrit - dt * 2.6); }
    else if (this.mot && (this.ecrit < 1 || this.l.some((b) => b.fixe))) {
      this.chrono += calme ? 9 : dt; vif = true; const c = this.chrono;
      this.ecrit = borne((c - .75) / 1.15); for (const b of this.l) if (b.fixe) { b.but = c > b.part ? b.plein * borne((c - b.part) / .5) * (1 - .55 * borne((c - 1.6) / .6)) : 0; b.neuve = true; if (c > 2.3) b.bue = true; }
    }
    const g = this.g, force = Math.hypot(g.x, g.y), rc = 19 / Math.sqrt(Math.max(force, .12)), l = this.l, B = this.but;
    for (const b of l) {
      if (b.age !== undefined) {                           // la première goutte : elle frémit, puis se vide dans toutes les autres
        b.age += dt; vif = true; b.e = Math.sin(b.age * 27) * .08 * borne(b.age / .22); if (b.age > .36) { b.r *= Math.exp(-10 * dt); b.but = b.r; if (b.r < 3) b.bue = true; } continue;
      }
      if (b.vol) {
        const v = b.vol; v.t += dt; vif = true; if (v.t < 0) continue;
        const q = Math.min(1, v.t / v.duree), k = 1 - (1 - q) ** 3, dx = v.x + (v.a - v.x) * k - b.x, dy = v.y + (v.b - v.y) * k - b.y, n = Math.hypot(dx, dy);
        if (n > .3) { b.ax = dx / n; b.ay = dy / n; } b.e = Math.min(.38, n / Math.max(dt, .008) / 1500); b.x += dx; b.y += dy; b.r = b.but = b.plein * Math.min(1, .35 + q);
        if (q === 1) { b.but = b.plein; b.vol = null; b.ve = b.r > 5 ? 2.4 : 0; } continue;
      }
      if (b.r < b.but) { b.r = Math.min(b.but, b.r + (calme ? b.but : dt * (b.maitre ? 120 : b.neuve ? 26 : Math.max(1.1, b.but * .55)))); }
      else if (b.r > b.but) b.r += (b.but - b.r) * (1 - Math.exp(-9 * dt));
      if (b.fixe) { b.r = b.but; continue; }
      if (b.r < 3.2 && !B) continue;
      let ax = 0, ay = 0, frein = 5;
      if (B) {                                             // vers le bouton
        const dx = B.x - b.x, dy = B.y - b.y, d = Math.hypot(dx, dy) + 1e-3, part = Math.min(1, Math.max(0, B.t - (b.maitre ? 0 : .0 + d * .00035)) * 3.2);
        const v = Math.min(d * 9, 1500) * part * part; b.vx += (dx / d * v - b.vx) * Math.min(1, 14 * dt); b.vy += (dy / d * v - b.vy) * Math.min(1, 14 * dt); vif = true;
      } else {
        if (b.r > rc && !calme) { const p = 62 * Math.pow(b.r / rc - 1, .8) * (.55 + .45 * Math.sin(b.y * .06 + b.g * 40)); ax += g.x / force * p * frein; ay += g.y / force * p * frein; ax += Math.sin(b.y * .035 + b.g * 20) * p * .9; }
        if (this.doigt) { const dx = this.doigt.x - b.x, dy = this.doigt.y - b.y, d = Math.hypot(dx, dy); if (d < 104 + b.r) { const p = Math.min(1, b.r / 7) * (1 - d / (104 + b.r)); ax += dx * 60 * p; ay += dy * 60 * p; frein = 9; } }
        b.vx += (ax - b.vx * frein) * dt; b.vy += (ay - b.vy * frein) * dt;
      }
      const v = Math.hypot(b.vx, b.vy); if (v < .4) { b.vx = b.vy = 0; } else { b.x += b.vx * dt; b.y += b.vy * dt; if (v > 9) vif = true; }
      b.ve += (-b.e * 190 - b.ve * 9) * dt; b.e += b.ve * dt; if (Math.abs(b.ve) > .12) vif = true;
      if (v > 14) { const k = Math.min(1, 6 * dt); b.ax += (b.vx / v - b.ax) * k; b.ay += (b.vy / v - b.ay) * k; const n = Math.hypot(b.ax, b.ay) || 1; b.ax /= n; b.ay /= n; b.e += (Math.min(.42, v / 900) - b.e) * k; }
      if (!B && v > 6 && (b.parcouru += v * dt) > b.r * 2.4 && b.r > 9 && l.length < 560) {      // elle sème de petites gouttes derrière elle
        b.parcouru = 0; const r = b.r * hasard(.09, .19); l.push(this.goutte(b.x - b.vx / v * (b.r + r * 2) + hasard(-3, 3), b.y - b.vy / v * (b.r + r * 2), r, { but: r })); b.but = Math.cbrt(Math.max(8, b.but ** 3 - r ** 3 * 2.2));
      }
    }
    // rencontres : la plus grande boit l'autre
    const gros = l.filter((b) => !b.fixe && !b.vol && b.age === undefined && (b.r >= 3.2 || b.maitre)).sort((a, b) => (b.maitre ? 1e3 : b.r) - (a.maitre ? 1e3 : a.r));
    for (let i = 0; i < gros.length; i++) {
      const a = gros[i]; if (a.bue) continue; const mobile = Math.abs(a.vx) + Math.abs(a.vy) > 3;
      for (let j = i + 1; j < gros.length; j++) { const b = gros[j]; if (b.bue) continue; const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) < a.r + b.r && Math.abs(dy) < a.r + b.r && Math.hypot(dx, dy) < a.r + b.r * .55) this.boire(a, b, dx, dy); }
      if (mobile) for (const b of l) if (!b.bue && !b.fixe && !b.vol && b.r < 3.2 && b !== a && Math.hypot(b.x - a.x, b.y - a.y) < a.r + b.r * .4) { b.bue = true; b.but = 0; a.but = Math.cbrt(a.but ** 3 + b.r ** 3); }
    }
    if (B) { const m = l.find((b) => b.maitre); if (m) { m.but = Math.max(m.but, B.r * lisse(0, .85, B.t)); if (B.t > .85) m.but = B.r; if (this.finir && m.r > B.r * .97 && Math.hypot(m.x - B.x, m.y - B.y) < 1.5) { this.finir(); this.finir = null; } } }
    for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; if (b.bue || b.x < -60 || b.x > W + 60 || b.y > H + 60 || b.y < -60) l.splice(i, 1); }
    if (!B && !calme && l.length < this.compte && Math.random() < dt * 9) this.condenser();
    return vif || this.jour < .985 || Boolean(this.doigt);
  }
  boire(a, b, dx, dy) {
    const m = a.but ** 3, n = b.but ** 3, d = Math.hypot(dx, dy) || 1; b.bue = true;
    if (!a.maitre) { a.x += dx * n / (m + n); a.y += dy * n / (m + n); a.vx += b.vx * n / (m + n); a.vy += b.vy * n / (m + n); }
    a.but = Math.min(this.but ? this.but.r : 40, Math.cbrt(m + n)); a.neuve = true; a.ax = dx / d; a.ay = dy / d; a.ve += Math.min(5, 9 * b.r / a.r);
    if (this.doigt && b.r > 5 && this.surRencontre) this.surRencontre();
  }

  // --- le dessin

  dessiner() {
    const gl = this.gl, s = this.scene, D = this.donnees; let n = 0;
    for (const b of this.l) { if (b.r < .4 || n >= 640) continue; D.set([b.x, b.y, b.r, b.ax, b.ay, borne(b.e, -.45, .6), b.g], n * 7); n++; }
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.cadre); gl.viewport(0, 0, this.lc, this.hc); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.pC.p); gl.uniform2f(this.pC.u.uTaille, s.W, s.H); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.tampon); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 7);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    const m = this.mot, ecrit = this.ecrit * this.montre; if (m && ecrit > .002) {
      const w = m.l / (1 - 2 * this.M.marge), x = m.x - w * this.M.marge, y = m.y - w * this.M.marge, q = this.pM; gl.useProgram(q.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tMot);
      gl.uniform1i(q.u.tMot, 0); gl.uniform2f(q.u.uTaille, s.W, s.H); gl.uniform4f(q.u.uPlace, x, y, w, w * this.M.rapport); gl.uniform1f(q.u.uM, ecrit); gl.uniform1f(q.u.uPente, this.M.pente / w); gl.uniform1f(q.u.uDemi, this.M.demi * w);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, s.canvas.width, s.canvas.height); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const p = this.pE, u = p.u, T = this.teintes; gl.useProgram(p.p);
    [this.champ, this.tLimbe, this.tRelief, s.textures.get('reflet'), this.tMot].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform1i(u.tChamp, 0); gl.uniform1i(u.tLimbe, 1); gl.uniform1i(u.tRelief, 2); gl.uniform1i(u.tEnv, 3); gl.uniform1i(u.tMot, 4);
    gl.uniform1f(u.uMot, m ? ecrit : 0); if (m) { const w = m.l / (1 - 2 * this.M.marge); gl.uniform4f(u.uPlace, m.x - w * this.M.marge, m.y - w * this.M.marge, w, w * this.M.rapport); }
    const lx = -.52 + s.incl.x * .35, ly = -.72 + s.incl.y * .25, k = Math.hypot(lx, ly);
    gl.uniform2f(u.uTaille, s.W, s.H); gl.uniform2f(u.uIncl, s.incl.x, s.incl.y); gl.uniform2f(u.uLumiere, lx / k, ly / k);
    gl.uniform2f(u.uFoyer, s.W * (this.foyer[0] + Math.sin(this.t * .11) * .05 + s.incl.x * .10), s.H * (this.foyer[1] + Math.sin(this.t * .083 + 1) * .025 + s.incl.y * .05));
    gl.uniform1f(u.uDensite, this.lc / s.W); gl.uniform1f(u.uZoom, this.zoom); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uOpacite, this.op); gl.uniform1f(u.uJour, .25 + .75 * this.jour);
    gl.uniform1f(u.uVoileHaut, this.voile[0]); gl.uniform1f(u.uVoileBas, this.voile[1]); gl.uniform3fv(u.uSoleil, T.soleil); gl.uniform3fv(u.uOmbre, T.ombre);
    gl.bindVertexArray(this.plein); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST);
  }
}
