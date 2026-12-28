// Rosée : le bouton « Scanner ». Une vraie goutte d'eau : elle grossit les nervures de la feuille qu'elle couvre,
// rassemble la lumière d'un côté, et le doigt y fait des ronds.
import { contexte, programme, image, texture } from './gl.js';
import { suivre } from './horloge.js';

const VS = `layout(location=0) in vec2 a; out vec2 p; void main(){ p = a; gl_Position = vec4(a, 0., 1.); }`;
const FS = `
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 sortie;                                // de -1 à 1, y vers le haut
uniform sampler2D tLoupe, tEnv;
uniform float uT, uAppui, uChoc, uPixel, uRond, uForce;
uniform vec2 uIncl, uDoigt; uniform vec3 uSoleil, uOmbre;
vec3 env(vec3 r){
  vec2 q = vec2(.5 + atan(r.x, r.z) * .3183, .5 - asin(clamp(r.y, -1., 1.)) * .3183);
  vec3 c = textureLod(tEnv, q, 3.6).rgb; return c * c;
}
vec3 feuille(vec2 q){ return texture(tLoupe, vec2(.5, .5) + vec2(q.x * .94 - q.y * .34, -q.x * .34 - q.y * .94)).rgb; }
void main(){
  float l = length(p), an = atan(p.y, p.x);
  float onde = sin(an * 2. + uT * 1.10) * .011 + sin(an * 3. - uT * .83 + 1.) * .008 + sin(an * 5. + uT * 1.40) * .003 + uChoc * sin(an * 2. + 1.57) * .10;
  float R = .74 * (1. + onde) * (1. + uAppui * .035), s = l / R, bord = uPixel * 1.1 / R;
  vec2 d = p / max(l, 1e-4), L = normalize(vec2(-.52 + uIncl.x * .35, .72 - uIncl.y * .25));

  // sous la goutte : son ombre, puis la lumière qu'elle a rassemblée
  float om = length(p + L * .13) / R, o = .52 * (1. - smoothstep(.70, 1.30, om));
  vec4 c = vec4(vec3(.004, .030, .016) * o, o);
  float foyer = exp(-pow((s - 1.08) / .10, 2.)) * pow(max(dot(d, -L), 0.), 7.);
  c.rgb += sqrt(uSoleil) * vec3(.42, .62, .30) * foyer * .62;

  if (s < 1. + bord){
    vec2 v = p - uDoigt; float lv = length(v) + 1e-4, x = lv - uRond * 1.15;
    vec2 rond = v / lv * sin(x * 30.) * exp(-x * x * 46.) * uForce;
    float q = min(s, 1.), q2 = q * q, vers = dot(d, L);
    vec3 n = normalize(vec3(d * q * .94 + rond * .50, sqrt(max(1. - q2 * .8836, .04))));

    // la feuille, vue à travers : grande au centre, serrée au bord, avec un soupçon d'arc-en-ciel
    vec2 a = d * (q * .235 + q2 * q2 * q * .20) + uIncl * .045 - rond * .055, b = d * q2 * .010;
    vec3 f = vec3(feuille(a - b).r, feuille(a).g, feuille(a + b).b); f *= f;
    float gain = 1.02 - .58 * vers * smoothstep(.08, 1., q) + 3.1 * pow(max(-vers, 0.), 2.6) * smoothstep(.34, .94, q);
    gain += dot(rond, L) * 2.2;
    vec3 eau = f * (uOmbre * 1.1 + uSoleil * .74) * gain;
    eau *= mix(.34, 1., smoothstep(.06, .82, q));                                              // le milieu reste profond : l'icône blanche s'y lit
    eau *= 1. - .72 * smoothstep(.72, 1., q) * smoothstep(-.45, .55, vers);                   // liseré sombre du côté de la lumière

    vec3 re = reflect(vec3(0., 0., -1.), n); float fr = pow(1. - n.z, 3.4);
    eau += env(re) * uSoleil * (.07 + .80 * fr);
    // le toit de la serre, courbé par la goutte : une vitre claire le long du bord, coupée par un montant
    vec2 g = d * (q + .10 * dot(rond, d)), M = normalize(L + vec2(uIncl.x, -uIncl.y) * .22); float a1 = dot(g, vec2(M.y, -M.x)), a2 = dot(g, M), ry = length(g);
    float vitre = smoothstep(.56, .60, ry) * (1. - smoothstep(.855, .895, ry)) * (1. - smoothstep(.43, .47, abs(a1))) * step(0., a2);
    vitre *= 1. - smoothstep(.022, .008, abs(a1 - .10 * ry));
    eau += uSoleil * vitre * mix(.16, .78, smoothstep(.56, .88, ry)) * (1. - .45 * smoothstep(.10, -.46, a1));
    vec2 e = g - M * .40 - vec2(.02, 0.); eau += uSoleil * (exp(-dot(e, e) * 1900.) * 2.6 + exp(-dot(e, e) * 130.) * .07);
    float bas = smoothstep(.80, .94, dot(d, -M)) * smoothstep(.80, .86, ry) * (1. - smoothstep(.90, .95, ry)); eau += uSoleil * vec3(.72, 1., .58) * bas * .42;

    eau = eau * (2.51 * eau + .03) / (eau * (2.43 * eau + .59) + .14); eau = sqrt(clamp(eau, 0., 1.));
    float al = 1. - smoothstep(1. - bord, 1. + bord, s);
    c = vec4(eau * al + c.rgb * (1. - al), al + c.a * (1. - al));
  }
  sortie = c;
}`;

export class Goutte {
  constructor(bouton, { base = 'img/', calme = false } = {}) {
    this.bouton = bouton; this.canvas = bouton.querySelector('canvas'); this.base = base; this.calme = calme;
    this.t = 0; this.prec = 0; this.appui = 0; this.vAppui = 0; this.choc = 0; this.vChoc = 0; this.rond = 9; this.doigt = [0, 0]; this.visible = true;
    this.incl = { x: 0, y: 0 }; this.teintes = { soleil: [1.34, 1.38, 1.12], ombre: [.15, .20, .17] };
    const bas = (e) => {
      const r = bouton.getBoundingClientRect(); this.doigt = [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2];
      this.presse = true; this.rond = 0; this.reveiller();
    }, haut = () => { this.presse = false; this.reveiller(); };
    bouton.addEventListener('pointerdown', bas); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) bouton.addEventListener(e, haut);
    document.addEventListener('visibilitychange', () => { this.prec = 0; this.reveiller(); });
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.pret = false; });
    this.canvas.addEventListener('webglcontextrestored', () => { this.preparer().catch(() => {}); });
  }
  async preparer() {
    const gl = this.gl = this.gl || contexte(this.canvas, { antialias: false }); if (!gl) throw new Error('WebGL2 absent');
    this.p = programme(gl, VS, FS); this.dimensionner();
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const [a, b] = await Promise.all([image(`${this.base}loupe.webp`), image(`${this.base}reflet.webp`, 256)]);
    this.tLoupe = texture(gl, a, { miroir: true }); this.tEnv = texture(gl, b, { miroir: true }); a.close(); b.close(); gl.clearColor(0, 0, 0, 0);
    this.pret = true; this.reveiller();
  }
  /** La boîte du bouton vient de la page ; la goutte en occupe 74 %. */
  dimensionner() { const cote = Math.round((this.bouton.offsetWidth || 188) * Math.min(2, window.devicePixelRatio || 1)); if (!this.gl || this.canvas.width === cote) return; this.canvas.width = this.canvas.height = cote; this.gl.viewport(0, 0, cote, cote); this.pixel = 2 / cote; this.reveiller(); }
  montrer(oui) { this.visible = oui; if (oui) this.reveiller(); }
  heurter(force = 1) { this.vChoc += 9 * force; this.rond = 0; this.doigt = [0, 0]; this.reveiller(); }
  reveiller() { if (this.pret && this.visible && !document.hidden) suivre(this); }
  pas(ms) {
    if (!this.pret || !this.visible || document.hidden) { this.prec = 0; return false; }
    const pas = this.prec ? ms - this.prec : 33;
    const calmeplat = !this.presse && Math.abs(this.choc) < .01 && Math.abs(this.vChoc) < .05 && this.appui < .01 && this.rond > 1.9;
    const dt = Math.min(.05, pas / 1000); this.prec = ms; if (!this.calme) this.t += dt; this.rond += dt * 1.25;
    this.vAppui += ((this.presse ? 1 : 0) - this.appui) * 260 * dt - this.vAppui * 22 * dt; this.appui += this.vAppui * dt;
    this.vChoc += -this.choc * 210 * dt - this.vChoc * 7 * dt; this.choc += this.vChoc * dt;
    this.peindre(this.calme || this.rond > 2 ? 0 : Math.exp(-this.rond * 2.1), this.appui, this.calme ? 0 : Math.max(-.6, Math.min(.6, this.choc)));
    if (!calmeplat) return 'vite';
    if (!this.calme) return 'repos';
    this.prec = 0; return false;
  }
  /** La goutte au repos, sans la ride du doigt ni le rebond : c'est ce dessin-là qui grandit quand l'appareil photo s'ouvre. */
  immobile() { if (!this.pret) return null; this.peindre(0, 0, 0); return this.canvas; }
  peindre(force, appui, choc) {
    const gl = this.gl, u = this.p.u, T = this.teintes; gl.useProgram(this.p.p); gl.clear(gl.COLOR_BUFFER_BIT);
    [this.tLoupe, this.tEnv].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(u.tLoupe, 0); gl.uniform1i(u.tEnv, 1);
    gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uAppui, appui); gl.uniform1f(u.uChoc, choc); gl.uniform1f(u.uPixel, this.pixel);
    gl.uniform1f(u.uRond, this.rond); gl.uniform1f(u.uForce, force); gl.uniform2f(u.uDoigt, ...this.doigt);
    gl.uniform2f(u.uIncl, this.incl.x, this.incl.y); gl.uniform3fv(u.uSoleil, T.soleil); gl.uniform3fv(u.uOmbre, T.ombre);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
