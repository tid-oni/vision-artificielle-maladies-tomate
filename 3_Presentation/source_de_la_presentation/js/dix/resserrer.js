// Version de 10 minutes : des animations plus courtes, faites avec les étapes des animations complètes. Aucun dessin et aucun calcul ne change.
import { lisse, borne } from '../dessin.js';

const FONDU = .5;                                       // le passage d'une image à une autre qui ne la suit pas, en secondes

/**
 * etapes : [{ t, phrase, pause, de: [[animation, étape d'origine, part du temps = 1, début = 0, fin = 1], …] }]. La première étape est l'image de départ.
 * Quand deux morceaux ne se suivent pas dans l'animation d'origine, l'ancienne image s'efface pendant que la nouvelle arrive.
 */
export function composer(titre, etapes) {
  let avant = null; const defs = new Set(), plans = etapes.map(({ t, de }) => {
    const total = de.reduce((s, [, , part = 1]) => s + part, 0); let c = 0;
    return de.map(([def, k, part = 1, debut = 0, fin = 1]) => {
      const suit = avant && avant.def === def && ((avant.k === k - 1 && avant.fin === 1 && !debut) || (avant.k === k && avant.fin === debut)), a = c; c += part / total; defs.add(def);
      return (avant = { def, k, a, b: c, debut, fin, ancien: suit ? null : avant, fondu: t ? Math.min(FONDU / t, (part / total) * .5) : 0 });
    });
  });
  return {
    titre, vivant: true, images: [...new Set([...defs].flatMap((d) => d.images || []))], etapes: etapes.map(({ de, ...e }) => e),
    dessiner(g, k, p, t) {
      const l = plans[k], m = l.find((x) => p < x.b) || l[l.length - 1], u = Math.min(1, Math.max(0, (p - m.a) / (m.b - m.a))), q = m.ancien && m.fondu ? borne((p - m.a) / m.fondu) : 1, jouer = () => m.def.dessiner(g, m.k, m.debut + (m.fin - m.debut) * u, t);
      if (q >= 1) { jouer(); return; } const a = 1 - lisse(0, .52, q), b = lisse(.48, 1, q);   // l'une après l'autre : deux grilles de nombres ne se mélangent jamais
      if (a > 0) g.avec({ o: a }, () => m.ancien.def.dessiner(g, m.ancien.k, m.ancien.fin, t)); if (b > 0) g.avec({ o: b }, jouer);
    },
  };
}
