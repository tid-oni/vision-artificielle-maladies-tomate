// Rosée : l'eau, la feuille et le fruit, écrits en GLSL.
// Une règle tient tout le dessin : l'eau trouble veut dire « on ne sait pas encore ».
// Elle couvre la photo pendant l'analyse, puis elle s'écoule quand la réponse arrive.

export const COMMUN = `
precision highp float;
precision highp sampler2D;

float alea(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// Ce que l'eau et la peau reflètent : la serre, lue selon la direction du reflet.
vec3 env(sampler2D t, vec3 r, float lod){
  vec2 q = vec2(.5 + atan(r.x, r.z) * .3183, .5 - asin(clamp(r.y, -1., 1.)) * .3183);
  vec3 c = textureLod(t, q, lod).rgb;
  return c * c;
}
`;

// ---------------------------------------------------------------- la feuille

export const FEUILLE_VS = `
precision highp float;
layout(location=0) in vec2 a;
uniform mat4 uPV, uM;
uniform vec4 uForme;            // pli, courbure, onde, temps
uniform vec2 uDemi;             // demi-largeur, demi-hauteur
uniform float uFace;            // +1 dessus, -1 dessous
out vec2 vUv; out vec3 vN, vT, vB, vP;

vec3 forme(vec2 g){
  float u = (g.x - .497) * 2., v = g.y * 2. - 1.;
  float au = sqrt(u * u + .015);
  vec3 p = vec3(u * uDemi.x * (1. - .16 * uForme.x * au), v * uDemi.y, 0.);
  p.z += uForme.x * (au - .1225) * .42;
  p.z -= uForme.y * (v + .3) * (v + .3) * .5;
  float m = u * u * (1. + .35 * v);
  p.z += uForme.z * m * (sin(v * 8.5 + u * 2.2 + uForme.w * .9) + .55 * sin(v * 15. - u * 3.6 - uForme.w * .63)) * .5;
  return p;
}

void main(){
  vec3 p = forme(a), q = forme(a + vec2(.004, 0.)), r = forme(a + vec2(0., .004));
  vec3 T = normalize(q - p), B = normalize(r - p), N = normalize(cross(T, B)) * uFace;
  mat3 R = mat3(uM);
  vT = normalize(R * T); vB = normalize(R * B); vN = normalize(R * N);
  vec4 w = uM * vec4(p, 1.);
  vP = w.xyz; vUv = vec2(a.x, 1. - a.y);
  gl_Position = uPV * w;
}
`;

export const FEUILLE_FS = COMMUN + `
in vec2 vUv; in vec3 vN, vT, vB, vP;
uniform sampler2D tA, tB, tRelief, tEnv;
uniform float uMelange;         // 0 : image A, 1 : image B
uniform float uRosee;           // quantité de gouttelettes
uniform float uOpacite, uRapport;
uniform vec3 uOeil, uLum, uTeinte;
uniform vec4 uGouttes[5];       // les gouttes qui coulent : x, y, rayon
out vec4 sortie;

// Fines gouttes de rosée : une goutte au plus par case, donc une seule lecture.
vec3 perles(vec2 p, float n, float graine, float qte){
  vec2 c = floor(p * n), f = fract(p * n) - .5;
  float h = alea(c + graine);
  if (h > qte) return vec3(0.);
  vec2 d = f - (vec2(alea(c + graine + 7.1), alea(c + graine + 3.7)) - .5) * .5;
  float r = .10 + .17 * fract(h * 57.3), k = dot(d, d) / (r * r);
  return k < 1. ? vec3(d / r, 1.) : vec3(0.);
}

void main(){
  vec4 cA = texture(tA, vUv), cB = texture(tB, vUv);
  vec4 tex = mix(cA, cB, uMelange);
  float alpha = cA.a;
  if (alpha < .02) discard;

  vec2 p = vec2(vUv.x * uRapport, vUv.y);
  vec2 pente = texture(tRelief, vUv, .6).xy * 2. - 1.;
  vec3 N = normalize(vN), T = normalize(vT), B = normalize(vB), V = normalize(uOeil - vP);

  // --- la vraie feuille, dans la lumière du moment
  vec3 n = normalize(N + T * pente.x * .46 + B * pente.y * .46);
  vec3 alb = tex.rgb * tex.rgb;
  float nl = dot(n, uLum), nv = max(dot(n, V), 0.);
  vec3 H = normalize(uLum + V);
  vec3 feuille = alb * (.46 + .98 * max(nl, 0.)) * vec3(1.04, 1.03, .98);
  feuille += alb * vec3(1.0, 1.35, .30) * max(-nl, 0.) * 1.1;                 // lumière à travers le limbe
  feuille += vec3(.80, .92, .86) * (pow(max(dot(n, H), 0.), 26.) * .12 + pow(1. - nv, 3.) * (.08 + .10 * max(N.y, 0.)));
  feuille *= uTeinte;

  // --- la rosée : la goutte grossit ce qu'elle couvre, sombre du côté de la lumière, claire de l'autre
  if (uRosee > .001){
    vec3 g = perles(p, 11., 2., uRosee * .34);
    if (g.z < .5) g = perles(p + 3.3, 23., 9., uRosee * .42);
    if (g.z > .5){
      vec2 d = g.xy;
      vec3 na = normalize(N * sqrt(max(1. - dot(d, d) * .8, .05)) + T * d.x * .85 - B * d.y * .85);
      vec3 sous = mix(texture(tA, vUv - d * .008), texture(tB, vUv - d * .008), uMelange).rgb;
      sous *= sous;
      float cote = dot(normalize(vec3(d.x, -d.y, .4)), normalize(vec3(uLum.xy, .4)));
      vec3 eau = sous * (1.02 - .62 * cote) * uTeinte + env(tEnv, reflect(-V, na), 2.) * (.05 + .55 * pow(1. - max(dot(na, V), 0.), 3.));
      eau += uTeinte * pow(max(dot(na, H), 0.), 150.) * 2.2;
      feuille = mix(feuille, eau, .92);
    }
  }

  // --- les gouttes qui coulent
  float f = 0.; vec2 df = vec2(0.);
  for (int i = 0; i < 5; i++){
    vec4 g = uGouttes[i];
    if (g.z > .0005){ vec2 d = p - g.xy; float d2 = dot(d, d) + 1e-6, w = g.z * g.z / d2; f += w; df += d * w / d2; }
  }
  if (f > 1.){
    vec2 d = normalize(df) * sqrt(1. / f);
    vec3 na = normalize(N * sqrt(max(1. - dot(d, d) * .85, .04)) + T * d.x * .9 - B * d.y * .9);
    vec3 sous = mix(texture(tA, vUv - d * .022), texture(tB, vUv - d * .022), uMelange).rgb; sous *= sous;
    float cote = dot(normalize(vec3(d.x, -d.y, .4)), normalize(vec3(uLum.xy, .4)));
    vec3 eau = sous * (1.05 - .66 * cote) * uTeinte + env(tEnv, reflect(-V, na), 1.) * (.05 + .7 * pow(1. - max(dot(na, V), 0.), 3.));
    eau += uTeinte * pow(max(dot(na, H), 0.), 220.) * 3.;
    feuille = mix(feuille, eau, smoothstep(1., 1.10, f));
  } else if (f > .55) feuille *= 1. - .34 * smoothstep(.55, 1., f);           // ombre au pied des gouttes

  vec3 col = sqrt(max(feuille, 0.));
  float al = alpha * uOpacite;
  sortie = vec4(col * al, al);
}
`;

// ---------------------------------------------------------------- la photo sous l'eau

export const PHOTO_FS = COMMUN + `
in vec2 vUv; in vec3 vN, vT, vB, vP;
uniform sampler2D tA, tEnv;
uniform vec4 uCadre;            // recadrage de la photo : échelle xy, décalage xy
uniform float uEau, uSens, uT, uOpacite, uRapport, uRayon;    // uEau : 1 couverte, 0 sèche ; uSens : 1 l'eau quitte par le bas, -1 elle arrive par le haut
uniform vec3 uOeil, uLum, uTeinte;
uniform vec4 uRonds[4];         // x, y, âge, force
out vec4 sortie;

// La surface : sept ondes qui se croisent. Rend la pente (g) et la courbure (h : xx, yy, xy), qui dessine les filets de lumière.
void ondes(vec2 q, float t, out vec2 g, out vec3 h){
  g = vec2(0.); h = vec3(0.); float a = 1.;
  q += .22 * vec2(sin(q.y * 1.3 + t * .43), sin(q.x * 1.5 - t * .37));
  for (int i = 0; i < 7; i++){
    float f = float(i), an = f * 2.39996 + .4, k = 1. + f * .52;
    vec2 d = vec2(cos(an), sin(an)) * k; float ph = dot(q, d) + t * (.55 + .42 * sqrt(k)) + f * 1.7;
    g += a * d * cos(ph); h -= a * sin(ph) * vec3(d.x * d.x, d.y * d.y, d.x * d.y);
    a *= .70;
  }
}
// Le bord de l'eau n'est pas droit : elle coule plus vite par endroits.
float ordre(vec2 p){
  float c = sin(p.x * 7.3 + 1.3) * .5 + sin(p.x * 17.7 + p.y * 2.1 + 4.) * .3 + sin(p.x * 33. - p.y * 3.) * .14;
  float y = uSens > 0. ? p.y : 1. - p.y;
  return y * .72 + .14 + c * .12 + sin(p.y * 9. + p.x * 6.) * .02;
}
float coins(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float fenetre(vec2 p, vec2 b, float r){                 // p : depuis le centre, y vers le bas
  float haut = b.x - b.y;                               // centre du cintre
  return p.y < haut ? length(p - vec2(0., haut)) - b.x : coins(p, b, r);
}
vec3 lire(vec2 uv, float lod){ vec3 c = textureLod(tA, clamp(uv, .002, .998) * uCadre.xy + uCadre.zw, lod).rgb; return c * c; }

void main(){
  vec2 p = vec2(vUv.x * uRapport, vUv.y), demi = vec2(uRapport, 1.) * .5;
  float d = fenetre(p - demi, demi, uRayon);
  float alpha = 1. - smoothstep(-fwidth(d), fwidth(d) * .2, d);
  if (alpha < .01) discard;
  vec3 N = normalize(vN), T = normalize(vT), B = normalize(vB), V = normalize(uOeil - vP), H = normalize(uLum + V);
  vec3 photo = texture(tA, vUv * uCadre.xy + uCadre.zw).rgb; photo *= photo;
  photo *= .92 + .10 * max(dot(N, uLum), 0.);

  float seuil = 1.16 - uEau * 1.32, o = ordre(p), ep = o - seuil;
  float net = max(fwidth(ep), .002), couvert = smoothstep(0., net * 1.5, ep);
  vec3 col = photo;

  if (couvert < 1.){
    float sec = -ep;                                      // la photo qui sort de l'eau : une ombre au bord, puis des perles qui restent
    col *= 1. - .30 * smoothstep(.05, 0., sec) * (1. - couvert);
    float reste = smoothstep(.0, .03, sec) * smoothstep(.62, .02, sec) * smoothstep(0., .10, uEau);
    for (int i = 0; i < 2; i++){
      float n = i == 0 ? 15. : 31.; vec2 c = floor(p * n), f = fract(p * n) - .5; float a = alea(c + float(i) * 5. + 3.);
      if (a < reste * .5){
        vec2 e = f - (vec2(alea(c + 7.1), alea(c + 3.7)) - .5) * .5; float r = (.09 + .16 * fract(a * 57.3)) * smoothstep(0., .25, reste * .5 - a + .12), k = dot(e, e) / (r * r);
        if (k < 1.){
          vec2 g = e / r; float cote = dot(normalize(vec3(g.x, -g.y, .4)), normalize(vec3(uLum.xy, .4)));
          col = lire(vUv - g * .012, 0.) * (1.06 - .66 * cote) + vec3(1.) * pow(max(dot(normalize(vec3(g.x * .9, -g.y * .9, sqrt(1.05 - k))), normalize(uLum + vec3(0., 0., 1.))), 0.), 90.) * 1.6;
        }
      }
    }
  }
  if (couvert > 0.){
    float e = .006;
    vec2 gr = vec2(ordre(p + vec2(e, 0.)) - o, ordre(p + vec2(0., e)) - o) / e;
    float bord = 1. - clamp(ep / .075, 0., 1.);
    vec2 pl = -gr * bord * bord * 1.5;                    // l'épaisseur de l'eau, à son bord
    float ourlet = 1. - clamp(-d / .045, 0., 1.);
    if (ourlet > 0.){                                     // et contre le cadre
      vec2 c0 = p - demi, h0 = vec2(.004, 0.);
      vec2 gd = vec2(fenetre(c0 + h0.xy, demi, uRayon) - fenetre(c0 - h0.xy, demi, uRayon), fenetre(c0 + h0.yx, demi, uRayon) - fenetre(c0 - h0.yx, demi, uRayon)) / .008;
      pl += gd * ourlet * ourlet * .9;
    }
    for (int i = 0; i < 4; i++){
      vec4 r = uRonds[i];
      if (r.w > .001){
        vec2 v = p - r.xy; float l = length(v) + 1e-4, x = l - r.z * .55;
        pl += (v / l) * sin(x * 58.) * exp(-x * x * 90.) * exp(-r.z * 1.5) * r.w * .9;
      }
    }
    vec2 g; vec3 h; ondes(p * 7.4, uT * 1.15, g, h);
    float D = .175; float det = (1. + D * h.x) * (1. + D * h.y) - D * D * h.z * h.z;
    float filet = min(1. / sqrt(det * det + .020), 5.);   // la lumière se serre là où la surface fait loupe
    vec2 s = g * .115 + pl;
    vec2 uv = vUv + vec2(s.x / uRapport, s.y) * .060;
    vec3 sous = vec3(lire(uv + s * .006, 1.9).r, lire(uv, 1.9).g, lire(uv - s * .006, 1.9).b);
    vec3 eau = sous * vec3(.70, .95, .82) * (.34 + .40 * filet) + vec3(.35, .72, .50) * (.016 + .030 * filet);
    vec3 na = normalize(N + T * s.x * 1.25 - B * s.y * 1.25); float fr = pow(1. - max(dot(na, V), 0.), 3.);
    eau += env(tEnv, reflect(-V, na), 2.6) * (.05 + .75 * fr);
    eau += vec3(1., 1., .94) * (pow(max(dot(na, H), 0.), 190.) * 1.7 + pow(max(dot(na, H), 0.), 24.) * .10);
    eau *= mix(1., .58, smoothstep(.022, 0., ep) * (1. - smoothstep(.97, 1., uEau)));      // trait sombre au contact
    col = mix(col, eau, couvert);
  }
  col = sqrt(max(col * mix(vec3(1.), uTeinte, .35 * couvert), 0.));
  float al = alpha * uOpacite;
  sortie = vec4(col * al, al);
}
`;

// ---------------------------------------------------------------- la tomate du plan

export const TOMATE_VS = `
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 n;
layout(location=2) in vec2 uv;
uniform mat4 uPV, uM;
out vec2 vUv; out vec3 vN, vP, vL;
void main(){
  vec4 w = uM * vec4(a, 1.); vP = w.xyz; vN = normalize(mat3(uM) * n); vUv = uv; vL = a;
  gl_Position = uPV * w;
}
`;

export const TOMATE_FS = COMMUN + `
in vec2 vUv; in vec3 vN, vP, vL;
uniform sampler2D tA, tEnv;
uniform vec3 uOeil, uLum, uTeinte;
uniform float uMur, uOpacite;
out vec4 sortie;
// courbe de tons : approximation d'ACES publiée par Krzysztof Narkowicz (2016)
vec3 courbe(vec3 c){ return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
void main(){
  vec3 c = texture(tA, vUv).rgb;
  float peau = smoothstep(.06, .24, c.r - c.g);
  float cl = dot(c, vec3(.45, .45, .1));
  // la couleur monte par le bas du fruit, comme sur un vrai plant
  float mur = clamp(uMur * 1.5 - .25 + (-vL.y) * .28 * (1. - abs(uMur * 2. - 1.)) + (alea(floor(vUv * 90.)) - .5) * .02, 0., 1.);
  vec3 vert = vec3(.42, .54, .25), casse = vec3(.88, .68, .28), orange = vec3(.90, .42, .16);
  vec3 pigment = mur < .34 ? mix(vert, casse, mur / .34) : mix(casse, orange, (mur - .34) / .33);
  vec3 jeune = pigment * (.55 + cl * 1.05);
  vec3 alb = mix(c, mix(jeune, c, smoothstep(.62, 1., mur)), peau);
  alb *= alb;
  vec3 N = normalize(vN), V = normalize(uOeil - vP), H = normalize(uLum + V), R = reflect(-V, N);
  float nl = dot(N, uLum), nv = max(dot(N, V), 0.), fr = pow(1. - nv, 4.);
  // un fruit rond a une ombre : la lumière contourne un peu la peau, le dessous ne reçoit que le vert sombre de la serre
  float jour = pow(clamp((nl + .35) / 1.35, 0., 1.), 1.6);
  vec3 col = alb * (mix(vec3(.07, .09, .07), vec3(.30, .28, .27), N.y * .5 + .5) + .80 * jour) * mix(.52, 1., pow(nv, .7));
  col += peau * alb.r * vec3(.15, .030, .008) * jour * (1. - nv);
  col = mix(vec3(dot(col, vec3(.2126, .7152, .0722))), col, .90);
  col += env(tEnv, R, 3.2) * mix(.03, .045 + .36 * fr, peau);
  col += vec3(1.) * pow(max(dot(N, H), 0.), 46.) * .24 * peau;
  col = sqrt(courbe(col * uTeinte * 1.0) * .98);
  sortie = vec4(col * uOpacite, uOpacite);
}
`;
