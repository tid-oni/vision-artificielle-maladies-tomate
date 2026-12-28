package ma.emsi.pfa07.vision;

// PFA 07 - Jalon S7 - Redimensionnement bilineaire identique a Pillow 12.2.0
// (addendum 1.5, section 10 ; expertise S6, reponse B et action N3).
//
// Pourquoi : l'application S6 utilisait Bitmap.createScaledBitmap. Ce filtre lit
// au plus 2 x 2 pixels sources par pixel de sortie ; Pillow, lui, elargit son
// filtre triangle en reduction (antialiasing). D'ou les trois echecs M3 de S6.
//
// Ce portage reproduit src/libImaging/Resample.c, cas 8 bits par canal :
//   - geometrie : centre du pixel de sortie i = (i + 0,5) x (entree / sortie) ;
//   - filtre triangle, support = max(entree / sortie, 1) ;
//   - coefficients en double, normalises a somme 1, puis entiers sur 22 bits
//     (arrondi au plus proche) ;
//   - passe horizontale puis verticale, resultat intermediaire en uint8 ;
//   - arrondi 1 << 21, decalage arithmetique de 22 bits, ecretage [0, 255].
//
// Java pur, sans dependance Android : le meme fichier est teste sur PC contre
// Pillow (outils/android/tests) et compile dans les deux applications.
//
// L'orientation EXIF est appliquee a la lecture, par permutation exacte des
// pixels (memes conventions que PIL.ImageOps.exif_transpose), par bandes, afin
// de ne jamais dupliquer en memoire une photographie de plusieurs dizaines de
// millions de pixels.
public final class RedimPIL {

    static final int BITS = 32 - 8 - 2;
    static final int BANDE = 32;

    private RedimPIL() { }

    /** Acces aux pixels sources, en ARGB 8 bits, sans orientation. */
    public interface Lecteur {
        int largeur();
        int hauteur();
        /** Copie le rectangle (x, y, l, h) ligne par ligne dans dst. */
        void lire(int[] dst, int x, int y, int l, int h);
    }

    static final class Coefs {
        int n;
        int[] debut, nombre, k;
    }

    static Coefs coefs(int entree, int sortie) {
        double echelle = (double) (float) entree / sortie;
        double filtre = echelle < 1.0 ? 1.0 : echelle;
        double support = 1.0 * filtre;
        Coefs c = new Coefs();
        c.n = (int) Math.ceil(support) * 2 + 1;
        c.debut = new int[sortie];
        c.nombre = new int[sortie];
        c.k = new int[sortie * c.n];
        double[] d = new double[c.n];
        double ss = 1.0 / filtre;
        for (int i = 0; i < sortie; i++) {
            double centre = (i + 0.5) * echelle;
            int min = (int) (centre - support + 0.5);
            if (min < 0) min = 0;
            int max = (int) (centre + support + 0.5);
            if (max > entree) max = entree;
            max -= min;
            double somme = 0.0;
            for (int x = 0; x < max; x++) {
                double v = (x + min - centre + 0.5) * ss;
                if (v < 0.0) v = -v;
                double w = v < 1.0 ? 1.0 - v : 0.0;
                d[x] = w;
                somme += w;
            }
            for (int x = 0; x < max; x++) {
                if (somme != 0.0) d[x] /= somme;
                c.k[i * c.n + x] = d[x] < 0 ? (int) (-0.5 + d[x] * (1 << BITS))
                                            : (int) (0.5 + d[x] * (1 << BITS));
            }
            c.debut[i] = min;
            c.nombre[i] = max;
        }
        return c;
    }

    static byte clip8(int s) {
        int v = s >> BITS;
        return (byte) (v < 0 ? 0 : (v > 255 ? 255 : v));
    }

    /** Lit n lignes de l'image ORIENTEE a partir de la ligne y0. */
    static void lignes(Lecteur src, int orientation, int y0, int n, int[] bande, int[] tampon) {
        final int w = src.largeur(), h = src.hauteur();
        if (orientation <= 4) {
            boolean bas = orientation == 3 || orientation == 4;
            boolean droite = orientation == 2 || orientation == 3;
            if (!bas && !droite) {
                src.lire(bande, 0, y0, w, n);
                return;
            }
            src.lire(tampon, 0, bas ? h - y0 - n : y0, w, n);
            for (int y = 0; y < n; y++) {
                int s = (bas ? n - 1 - y : y) * w, d = y * w;
                if (droite) for (int x = 0; x < w; x++) bande[d + x] = tampon[s + w - 1 - x];
                else System.arraycopy(tampon, s, bande, d, w);
            }
            return;
        }
        // 5 a 8 : les lignes de l'image orientee sont des colonnes de la source
        boolean inverse = orientation == 7 || orientation == 8;       // colonnes de droite a gauche
        boolean retourne = orientation == 6 || orientation == 7;      // colonnes lues de bas en haut
        src.lire(tampon, inverse ? w - y0 - n : y0, 0, n, h);
        for (int y = 0; y < n; y++) {
            int col = inverse ? n - 1 - y : y, d = y * h;
            if (retourne) for (int x = 0; x < h; x++) bande[d + x] = tampon[(h - 1 - x) * n + col];
            else for (int x = 0; x < h; x++) bande[d + x] = tampon[x * n + col];
        }
    }

    /**
     * Renvoie l'image orientee puis redimensionnee en t x t, octets R, G, B.
     * orientation : balise EXIF 1 a 8 ; toute autre valeur vaut 1.
     */
    public static byte[] versCarre(Lecteur src, int orientation, int t) {
        if (orientation < 1 || orientation > 8) orientation = 1;
        final boolean pivote = orientation >= 5;
        final int w = pivote ? src.hauteur() : src.largeur();
        final int h = pivote ? src.largeur() : src.hauteur();

        // passe horizontale
        final byte[] inter = new byte[h * t * 3];
        final boolean horiz = w != t;
        final Coefs ch = horiz ? coefs(w, t) : null;
        final int[] bande = new int[BANDE * w];
        final int[] tampon = orientation == 1 ? null : new int[BANDE * w];
        for (int y0 = 0; y0 < h; y0 += BANDE) {
            int n = Math.min(BANDE, h - y0);
            lignes(src, orientation, y0, n, bande, tampon);
            for (int y = 0; y < n; y++) {
                int s = y * w, d = (y0 + y) * t * 3;
                for (int i = 0; i < t; i++) {
                    if (!horiz) {
                        int p = bande[s + i];
                        inter[d++] = (byte) (p >> 16);
                        inter[d++] = (byte) (p >> 8);
                        inter[d++] = (byte) p;
                        continue;
                    }
                    int r = 1 << (BITS - 1), g = r, b = r;
                    int a = s + ch.debut[i], q = i * ch.n;
                    for (int fin = q + ch.nombre[i]; q < fin; q++, a++) {
                        int p = bande[a], k = ch.k[q];
                        r += ((p >> 16) & 0xFF) * k;
                        g += ((p >> 8) & 0xFF) * k;
                        b += (p & 0xFF) * k;
                    }
                    inter[d++] = clip8(r);
                    inter[d++] = clip8(g);
                    inter[d++] = clip8(b);
                }
            }
        }
        if (h == t) return inter;

        // passe verticale
        final Coefs cv = coefs(h, t);
        final byte[] out = new byte[t * t * 3];
        final int m = t * 3;
        final int[] somme = new int[m];
        for (int i = 0; i < t; i++) {
            java.util.Arrays.fill(somme, 1 << (BITS - 1));
            for (int j = 0; j < cv.nombre[i]; j++) {
                int k = cv.k[i * cv.n + j], s = (cv.debut[i] + j) * m;
                for (int x = 0; x < m; x++) somme[x] += (inter[s + x] & 0xFF) * k;
            }
            for (int x = 0; x < m; x++) out[i * m + x] = clip8(somme[x]);
        }
        return out;
    }
}
