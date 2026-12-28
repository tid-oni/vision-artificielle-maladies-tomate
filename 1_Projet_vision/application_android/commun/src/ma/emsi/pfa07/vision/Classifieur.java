package ma.emsi.pfa07.vision;

// PFA 07 - Jalon S7 - Inference locale LiteRT, puis temperature et abstention.
// Le modele, sa normalisation, T et tau viennent d'un fichier de configuration :
// aucun nombre n'est ecrit en dur dans l'application.

import org.tensorflow.lite.Interpreter;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

public final class Classifieur implements AutoCloseable {

    public static final int T = ImageFeuille.T, K = 5, N = T * T * 3;

    private final Interpreter interprete;
    /** Noyaux LiteRT reellement utilises : "xnnpack", ou "integres" si l'accelerateur refuse le fichier. */
    public final String noyaux;
    private final String normalisation;            // brut | e0 | v2
    private final double temperature, seuil;
    private final ByteBuffer entree = ByteBuffer.allocateDirect(N * 4).order(ByteOrder.nativeOrder());
    private final float[] tampon = new float[N];
    private final float[][] sortie = new float[1][K];

    public Classifieur(ByteBuffer modele, String normalisation, double temperature, double seuil, int fils) {
        Interpreter it;
        String n = "xnnpack";
        try {
            it = new Interpreter(modele, options(fils, true));
        } catch (RuntimeException refus) {
            // meme repli que sur PC (exporter_litert_S7.py) ; il est ecrit dans les mesures
            it = new Interpreter(modele, options(fils, false));
            n = "integres";
        }
        this.interprete = it;
        this.noyaux = n;
        this.normalisation = normalisation;
        this.temperature = temperature;
        this.seuil = seuil;
    }

    private static Interpreter.Options options(int fils, boolean xnnpack) {
        Interpreter.Options o = new Interpreter.Options();
        o.setNumThreads(fils);
        o.setUseXNNPACK(xnnpack);
        return o;
    }

    /** Normalisation de donnees.normaliser, en float32. */
    public void preparer(byte[] rgb, int debut) {
        final float[] f = tampon;
        if (normalisation.equals("e0")) {
            for (int i = 0; i < N; i++) f[i] = (float) (rgb[debut + i] & 0xFF) / 255.0f;
        } else if (normalisation.equals("v2")) {
            for (int i = 0; i < N; i++) f[i] = (float) (rgb[debut + i] & 0xFF) / 127.5f - 1.0f;
        } else {
            for (int i = 0; i < N; i++) f[i] = (float) (rgb[debut + i] & 0xFF);
        }
        entree.rewind();
        entree.asFloatBuffer().put(f, 0, N);
        entree.rewind();
    }

    /** Probabilites brutes du reseau ; appeler preparer() avant. */
    public float[] executer() {
        interprete.run(entree, sortie);
        return sortie[0].clone();
    }

    /** softmax(log(p) / T), comme la calibration faite sur PC. */
    public static double[] calibrer(float[] p, double temperature) {
        double[] z = new double[p.length];
        double max = Double.NEGATIVE_INFINITY, somme = 0;
        for (int k = 0; k < p.length; k++) {
            z[k] = Math.log(Math.max(p[k], 1e-12)) / temperature;
            max = Math.max(max, z[k]);
        }
        for (int k = 0; k < z.length; k++) { z[k] = Math.exp(z[k] - max); somme += z[k]; }
        for (int k = 0; k < z.length; k++) z[k] /= somme;
        return z;
    }

    public double[] calibrer(float[] p) { return calibrer(p, temperature); }

    public static int argmax(double[] p) {
        int m = 0;
        for (int k = 1; k < p.length; k++) if (p[k] > p[m]) m = k;
        return m;
    }

    /** Vrai si la probabilite maximale calibree atteint le seuil. */
    public boolean accepte(double[] calibrees) { return calibrees[argmax(calibrees)] >= seuil; }

    @Override
    public void close() { interprete.close(); }
}
