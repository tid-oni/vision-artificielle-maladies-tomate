// Rosée : les ressorts. Une masse au bout d'un vrai ressort : m x'' + c x' + k x = 0, avec m = 1.
// Les courbes linear() de css/mouvement.css sont calculées avec ces mêmes équations par outils/calculer_ressorts.mjs.

/** [réponse, amorti] : la durée d'une oscillation sans frottement, en secondes ; 1 = freine juste assez pour ne jamais dépasser. */
export const RESSORTS = {
  doux: [.42, 1],         // écrans, tiroirs : arrive et se pose, sans dépasser
  ferme: [.27, 1],        // messages, bandes, puces, fermetures : la même chose, plus court
  vif: [.34, .72],        // ce qu'un doigt vient de lâcher : dépasse de 4 %, une seule fois
  ample: [.46, .84],      // la photo qui passe d'un écran à l'autre
  elan: [2.04, 1],        // une photo lancée du doigt : elle ralentit seule, comme une page qui défile (325 ms)
};

/** Écart à la cible et vitesse, t secondes après être parti de l'écart e à la vitesse v. */
export function masse(nom, e, v, t) {
  const [rep, z] = RESSORTS[nom], w = 2 * Math.PI / rep, a = z * w, f = Math.exp(-a * t);
  if (z >= 1) { const b = v + w * e; return [(e + b * t) * f, (v - w * b * t) * f]; }
  const p = w * Math.sqrt(1 - z * z), b = (v + a * e) / p, c = Math.cos(p * t), s = Math.sin(p * t);
  return [(e * c + b * s) * f, ((b * p - a * e) * c - (e * p + a * b) * s) * f];
}

/** Une valeur au bout d'un ressort. On change sa cible à tout instant : la position et la vitesse du moment sont gardées. */
export class Ressort {
  constructor(nom, x = 0, seuil = .1) { this.nom = nom; this.x = this.cible = x; this.v = 0; this.seuil = seuil; this.pose = true; }
  viser(cible, { v = this.v, nom = this.nom } = {}) { this.nom = nom; this.cible = cible; this.e0 = this.x - cible; this.v0 = v; this.t = 0; this.pose = false; return this; }
  /** Un doigt tient la valeur : plus de ressort. */
  tenir(x, v = 0) { this.x = this.cible = x; this.v = v; this.pose = true; return this; }
  /** Avance de dt secondes ; faux une fois posé. La solution est exacte : la cadence de l'écran ne change rien. */
  avancer(dt) {
    if (this.pose) return false;
    const [e, v] = masse(this.nom, this.e0, this.v0, this.t += dt);
    if (Math.abs(e) < this.seuil && Math.abs(v) < this.seuil * 25) { this.x = this.cible; this.v = 0; this.pose = true; return false; }
    this.x = this.cible + e; this.v = v; return true;
  }
}
