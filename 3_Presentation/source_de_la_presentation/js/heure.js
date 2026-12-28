// Rosée : la lumière suit l'heure du téléphone. Aube, jour, soir doré, nuit : la même serre, la même feuille, une autre lumière.
const MOMENTS = [[5, 'nuit'], [9, 'aube'], [17, 'jour'], [20, 'dore'], [24, 'nuit']];

export const LUMIERES = {
  aube: { soleil: [1.34, 1.26, 1.18], ombre: [.16, .19, .20], teinte: [1.04, .99, .97] },
  jour: { soleil: [1.34, 1.38, 1.12], ombre: [.15, .20, .17], teinte: [1.00, 1.00, 1.00] },
  dore: { soleil: [1.90, 1.36, .72], ombre: [.15, .17, .15], teinte: [1.18, 1.00, .78] },
  nuit: { soleil: [.74, 1.12, 1.30], ombre: [.06, .11, .16], teinte: [.74, .92, 1.02] },
};

export function moment(d = new Date()) {
  const f = document.documentElement.dataset.heureForcee; if (f && LUMIERES[f]) return f;
  return MOMENTS.find(([fin]) => d.getHours() < fin)[1];
}
/** Pose la lumière du moment sur la page, la feuille 3D et la rosée. */
export function eclairer(app) {
  const m = moment(), l = LUMIERES[m]; document.documentElement.dataset.heure = m;
  if (app.goutte) { app.goutte.teintes = l; app.goutte.reveiller(); }
  if (app.scene) { app.scene.teinte = l.teinte; app.scene.perles.teintes = l; app.scene.reveiller(); }
  return m;
}
