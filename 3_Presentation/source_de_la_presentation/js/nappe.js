// Présentation : quand on change de partie, la goutte du bouton grandit jusqu'à couvrir l'écran.
// C'est l'ouverture de l'appareil photo de l'application, avec la partie suivante au fond de l'eau.
import { contexte, programme } from './gl.js';
import { borne, lisse } from './dom.js';

const VS = 'layout(location=0) in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const ENTETE = `precision highp float;
out vec4 sortie;
const vec2 JOUR = vec2(-.53, -.848);
`;

function plein(gl) {
  gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
function vide(gl, teinte = [29, 59, 44, 255]) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(teinte));
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
/** Le contexte et le programme sont faits une fois ; si le téléphone reprend la carte graphique, on les refait. */
class Eau {
  constructor(canvas, fs, options) {
    this.canvas = canvas; this.fs = fs; this.options = options; this.pret = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.pret = false; this.cadre = this.promis = null; this.change(); });
    canvas.addEventListener('webglcontextrestored', () => { this.preparer(); this.change(); });
  }
  /** La carte graphique vient d'être reprise, ou rendue. */
  change() { }
  preparer() {
    if (this.pret) return true;
    try {
      const gl = this.gl = this.gl || contexte(this.canvas, { antialias: false, depth: false, ...this.options }); if (!gl || gl.isContextLost()) return false;
      this.p = programme(gl, VS, ENTETE + this.fs); plein(gl); this.vue = vide(gl); gl.useProgram(this.p.p); gl.clearColor(0, 0, 0, 0); this.pret = true;
    } catch (e) { console.warn('eau de l’appareil photo indisponible :', e.message); }
    return this.pret;
  }
  /** L'image vue dans l'eau : une vidéo ou un canevas. */
  montrer(source) {
    if (!this.pret) return false; const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.vue);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); return true; } catch { return false; }
  }
  oublier() { if (this.pret) { this.gl.deleteTexture(this.vue); this.vue = vide(this.gl); } }
  peindre(valeurs) {
    const { gl, p: { u } } = this; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const k in valeurs) if (u[k]) { const v = valeurs[k]; if (v.length === 3) gl.uniform3f(u[k], ...v); else if (v.length) gl.uniform2f(u[k], ...v); else gl.uniform1f(u[k], v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// ---------------------------------------------------------------- la goutte qui s'ouvre

const FS_NAPPE = `
uniform vec2 uEcran, uC, uF, uCouvre;      // écran, centre de la goutte, point de l'image vu en son centre, part de l'image visible
uniform float uPx, uR, uT, uOnde, uEau, uFond, uVue, uE;     // uEau : opacité ; uFond : de l'eau claire (0) à l'eau profonde (1)
uniform float uBouton, uIcone, uPart;        // ce qu'il reste du dessin du bouton, de 1 à 0 ; de son icône, qui s'efface la première ; le rayon de la goutte dans ce dessin
uniform vec3 uCoeur, uNuit;
uniform sampler2D tVue, tBouton, tIcone;
vec3 profond(vec2 p, vec2 ecran){ return mix(uCoeur, uNuit, clamp(length((p - ecran * vec2(.5, .40)) / (ecran * vec2(1.2, .66))) / .74, 0., 1.)); }      // le même dégradé que .cam-vue
vec3 dedans(vec2 p){
  vec2 q = uF + (p - uC) / uE; vec3 c = mix(vec3(.66, .84, .74), profond(p, uEcran), uFond);
  c += vec3(.15, .30, .21) * (1. - uFond * .45) * smoothstep(-.15, 1.1, dot(p - uC, -JOUR) / uR);        // la lumière qui a traversé la goutte
  vec2 v = q / uEcran - .5; float hors = length(max(abs(v) - .485, 0.));                          // au-delà de l'image, l'eau garde ses couleurs, de plus en plus floues
  if (uVue > .003) c = mix(c, texture(tVue, .5 + clamp(v, -.5, .5) * uCouvre, min(5.2, hors * 34.)).rgb, uVue);
  if (uBouton > .003) {
    vec2 b = (p - uC) / uR; b *= uPart * min(1., .96 / max(length(b), 1e-3)); vec4 i = texture(tIcone, .5 + b) * uIcone;          // l'icône occupe le milieu du bouton
    c = mix(c, texture(tBouton, .5 + b * .5).rgb * (1. - i.a) + i.rgb, uBouton);
  }
  return c;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uEcran.y * uPx - gl_FragCoord.y) / uPx, d = p - uC; float l = length(d), a = atan(d.y, d.x);
  float R = uR + uOnde * (.52 * sin(2. * a + uT * 6.) + .33 * sin(3. * a - uT * 8. + 1.) + .15 * sin(5. * a + uT * 11. + 2.));
  float e = R - l, bord = clamp(R * .30, 14., 46.), nu = 1. - uBouton;                             // nu : le bouton a déjà ses reflets, la nappe ajoute les siens quand il s'efface
  if (e > bord + 1.) { sortie = vec4(dedans(p), 1.) * uEau; return; }
  if (e < -.8) { float o = .30 * exp(-max(0., length(d - vec2(0., 9.)) - R + 6.) / 20.) * uEau * nu; sortie = vec4(vec3(.02, .07, .045) * o, o); return; }
  vec2 n = d / max(l, 1e-3); float h = clamp(1. - e / bord, 0., 1.), f = dot(n, JOUR), vif = mix(1., .42, smoothstep(110., 420., uR)) * nu;      // h : 0 au cœur, 1 au bord ; f : 1 du côté de la lumière ; vif : une grande nappe brille moins qu'une goutte
  vec3 c = dedans(p - n * bord * 1.5 * nu * h * h * h);                                               // au bord, l'eau montre ce qui est plus au centre
  c *= 1. - .36 * vif * h * h * smoothstep(-.4, 1., f);
  c += vec3(.72, .95, .80) * .50 * vif * smoothstep(.12, 1., -f) * smoothstep(.15, .80, h) * smoothstep(1., .84, h);
  c += .78 * vif * exp(-pow((h - .60) / .085, 2.)) * pow(max(f, 0.), 7.);
  c += .34 * vif * smoothstep(.90, .985, h) * (.35 + .65 * abs(f));
  float al = smoothstep(-.7, .7, e * uPx) * mix(uEau, sqrt(uEau), h);
  sortie = vec4(c, 1.) * al;
}`;

export class Nappe extends Eau {
  constructor(canvas) { super(canvas, FS_NAPPE, { powerPreference: 'high-performance' }); this.marche = false; this.r = 0; this.v = 0; this.t = 0; this.fondu = 0; this.peau = 0; this.voit = false; this.habit = 0; this.icone = null; this.teintes = {}; }
  /** Plus de carte graphique au milieu du mouvement : on arrive tout de suite. */
  change() { if (!this.pret && this.marche) { this.marche = false; this.quand(); } }
  preparer() {
    const neuf = !this.pret; if (!super.preparer()) return false; if (!neuf) return true;
    const { gl, p: { u } } = this; ['tBouton', 'tIcone'].forEach((nom, i) => { gl.activeTexture(gl.TEXTURE1 + i); vide(gl, [0, 0, 0, 0]); gl.uniform1i(u[nom], i + 1); });
    gl.activeTexture(gl.TEXTURE0); this.habit = 0; if (this.icone) this.marquer(this.icone); return true;
  }
  coller(rang, dessin) {
    const gl = this.gl; let fait = true; gl.activeTexture(gl.TEXTURE0 + rang); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, dessin); } catch { fait = false; }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE0); return fait;
  }
  /** L'icône du bouton, tracée une fois : elle s'efface dès que la goutte grandit. */
  marquer(icone) { this.icone = icone; if (this.pret) this.coller(2, icone); }
  /** Le dessin du bouton, et le rayon de la goutte dans ce dessin : la nappe part de lui et y revient. Sans lui, elle naît d'eau claire. */
  habiller(dessin, part) { this.habit = dessin && this.pret && this.coller(1, dessin) ? part : 0; }
  /** Un dessin minuscule, qui sert de répétition : la carte graphique finit de préparer le programme maintenant, pas au premier appui. */
  repeter() {
    if (this.marche || !this.preparer()) return; this.canvas.width = this.canvas.height = 32; this.montrer(this.icone || this.canvas);
    this.peindre({ ...this.teintes, uEcran: [32, 32], uC: [16, 16], uF: [16, 16], uCouvre: [1, 1], uPx: 1, uR: 12, uT: 0, uOnde: 1, uEau: 1, uFond: 1, uBouton: .5, uIcone: 1, uPart: .74, uVue: .5, uE: 1 });
  }
  /** `de` : place et rayon du bouton. `vise` : le point qui reste au centre quand la goutte devient petite. */
  partir(sens, de, vise, quand) {
    if (!this.preparer()) return false;
    const L = innerWidth, H = innerHeight, px = Math.min(1.6, devicePixelRatio || 1), neuf = !this.marche;
    if (neuf || this.L !== L || this.H !== H) { this.L = L; this.H = H; this.px = px; this.canvas.width = Math.round(L * px); this.canvas.height = Math.round(H * px); }
    this.de = de; this.vise = vise; this.quand = quand; this.sens = sens;
    this.grand = Math.hypot(Math.max(de.x, L - de.x), Math.max(de.y, H - de.y)) + 24;                 // jusqu'au coin le plus loin
    if (neuf) { this.r = sens > 0 ? de.r : this.grand; this.v = sens > 0 ? 420 : 0; this.fondu = sens > 0 ? 0 : 1; this.peau = sens > 0 ? 1 : 0; this.voit = false; this.prec = 0; }
    this.marche = true; return true;
  }
  montrer(source) {
    if (!super.montrer(source)) return false; const gl = this.gl; gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return true;
  }
  /** Part visible d'une image de l x h posée en plein écran. */
  couvrir(l, h) { const e = Math.max(this.L / l, this.H / h); this.part = [this.L / (l * e), this.H / (h * e)]; }
  /** Avance d'une image. Vrai tant que la goutte bouge. */
  pas(ms) {
    if (!this.marche) return false;
    const dt = this.prec ? Math.min(1 / 40, (ms - this.prec) / 1000) : 1 / 90; this.prec = ms; this.t += dt;      // une image en retard ralentit la goutte, elle ne la fait pas sauter
    const ouvre = this.sens > 0, w = ouvre ? 10.4 : 12.4, z = ouvre ? 1 : .84, but = ouvre ? this.grand + 70 : this.de.r;                 // on vise un peu plus loin que le coin : la fin ne traîne pas
    for (let i = 0, n = Math.ceil(dt / .003), s = dt / n; i < n; i++) { this.v += ((but - this.r) * w * w - 2 * z * w * this.v) * s; this.r += this.v * s; }
    this.fondu += ((ouvre && !this.voit ? 0 : 1) - this.fondu) * Math.min(1, dt * (ouvre ? 12 : 9));      // en s'ouvrant, l'eau montre l'image en direct dès qu'elle est là
    const part = borne((this.r - this.de.r) / (this.grand - this.de.r)), r0 = this.de.r, k = this.r / r0, fin = ouvre ? this.r >= this.grand : (this.r < r0 * 1.03);
    this.peau += borne((ouvre ? Math.min(1 - lisse(1.3, 8.5, k), 1 - this.fondu) : 1 - lisse(1.06, 2.9, k)) - this.peau, -dt * 16, dt * 16);      // les nervures de la feuille restent dans l'eau qui grandit, puis laissent la place
    const F = [this.vise.x + (this.de.x - this.vise.x) * part, this.vise.y + (this.de.y - this.vise.y) * part];
    this.peindre({ ...this.teintes, uEcran: [this.L, this.H], uC: [this.de.x, this.de.y], uF: F, uCouvre: this.part || [1, 1], uPx: this.canvas.width / this.L, uR: Math.max(2, this.r), uT: this.t, uOnde: 15 * lisse(0, .22, part) * (1 - .55 * part) + 1.5, uEau: this.habit ? 1 : .34 * lisse(1, 1.25, k) + .66 * lisse(1.3, 3.4, k), uFond: this.habit ? 1 : lisse(1.1, 4, k), uBouton: this.habit ? this.peau : 0, uIcone: 1 - lisse(1.02, 1.9, k), uPart: this.habit, uVue: this.fondu, uE: .34 + .66 * lisse(0, .85, part) });
    if (fin) { this.marche = false; this.quand(); }
    return this.marche;
  }
  /** Rend la mémoire : le canevas plein écran ne sert qu'une demi-seconde. */
  ranger() { this.marche = false; this.oublier(); this.canvas.width = this.canvas.height = 1; }
}
