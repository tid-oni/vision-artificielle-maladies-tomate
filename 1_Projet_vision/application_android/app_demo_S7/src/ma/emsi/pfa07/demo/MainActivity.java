package ma.emsi.pfa07.demo;

// PFA 07 - Jalon S7 - Demonstrateur (cahier des charges, section 8.4).
// Photographier ou importer une feuille, analyse locale, classe et scores calibres,
// abstention sous le seuil tau, fiche descriptive, avertissements permanents.
// Le modele, T et tau viennent de assets/config.json, ecrit au gel du modele ;
// l'empreinte SHA-256 du modele est verifiee au demarrage.

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.view.WindowInsets;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import ma.emsi.pfa07.vision.Classifieur;
import ma.emsi.pfa07.vision.ImageFeuille;

public class MainActivity extends Activity {

    static final int PHOTO = 1, IMPORT = 2;
    private final ExecutorService fil = Executors.newSingleThreadExecutor();
    private JSONObject config;
    private String[] classes, titres, fiches;
    private double seuil;
    private String avertissement = "";
    private Classifieur classifieur;            // utilise uniquement sur "fil"

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        setContentView(R.layout.principal);
        final ScrollView racine = findViewById(R.id.defilement);
        racine.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
                v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(),
                        i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom());
                return i;
            }
        });
        try {
            config = new JSONObject(new String(lireTout(getAssets().open("config.json")), StandardCharsets.UTF_8));
            JSONArray c = config.getJSONArray("classes");
            classes = new String[c.length()]; titres = new String[c.length()]; fiches = new String[c.length()];
            for (int k = 0; k < c.length(); k++) {
                JSONObject o = c.getJSONObject(k);
                classes[k] = o.getString("nom"); titres[k] = o.getString("titre"); fiches[k] = o.getString("fiche");
            }
            seuil = config.getDouble("seuil");
            avertissement = config.optString("avertissement", "");         // resultat du test final, rappele sous chaque reponse
            ((TextView) findViewById(R.id.modele_texte)).setText(config.getString("description"));
        } catch (Exception e) { erreur("Configuration illisible : " + e.getMessage()); return; }
        fil.execute(new Runnable() { public void run() { chargerModele(); } });
        findViewById(R.id.bouton_photo).setOnClickListener(new View.OnClickListener() { public void onClick(View v) { photographier(); } });
        findViewById(R.id.bouton_import).setOnClickListener(new View.OnClickListener() { public void onClick(View v) { importer(); } });
        if (etat == null) partage(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); partage(i); }
    @Override protected void onDestroy() { fil.shutdown(); super.onDestroy(); }

    private void partage(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
        if (u != null) analyser(u);
    }

    private static byte[] lireTout(InputStream in) throws java.io.IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] t = new byte[1 << 16];
            for (int n; (n = i.read(t)) > 0; ) o.write(t, 0, n);
            return o.toByteArray();
        }
    }

    private void chargerModele() {
        try {
            byte[] m = lireTout(getAssets().open("modele.tflite"));
            StringBuilder s = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(m)) s.append(String.format("%02x", b));
            if (!s.toString().equals(config.getString("sha256"))) throw new Exception("empreinte du modele inattendue");
            ByteBuffer b = ByteBuffer.allocateDirect(m.length).order(ByteOrder.nativeOrder());
            b.put(m).rewind();
            classifieur = new Classifieur(b, config.getString("normalisation"), config.getDouble("temperature"), seuil, 4);
        } catch (final Throwable t) {
            runOnUiThread(new Runnable() { public void run() { erreur("Le modèle n'a pas pu être chargé : " + t.getMessage()); } });
        }
    }

    private void photographier() {
        try {
            File f = PhotoProvider.fichier(this);
            f.delete();
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, PhotoProvider.PHOTO)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(i, PHOTO);
        } catch (ActivityNotFoundException e) { erreur("Aucune application photo n'est disponible."); }
    }

    private void importer() {
        Intent i = Build.VERSION.SDK_INT >= 33 ? new Intent(MediaStore.ACTION_PICK_IMAGES)
                : new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(i.setType("image/*"), IMPORT); }
        catch (ActivityNotFoundException e) { erreur("Aucun sélecteur d'images n'est disponible."); }
    }

    @Override
    protected void onActivityResult(int code, int resultat, Intent data) {
        super.onActivityResult(code, resultat, data);
        if (resultat != RESULT_OK) return;
        if (code == PHOTO) analyser(PhotoProvider.PHOTO);
        else if (code == IMPORT && data != null && data.getData() != null) analyser(data.getData());
    }

    private void visible(int id, boolean v) { findViewById(id).setVisibility(v ? View.VISIBLE : View.GONE); }

    private void etat(int montre) {
        for (int id : new int[]{R.id.accueil, R.id.attente, R.id.resultat, R.id.erreur}) visible(id, id == montre);
        boolean libre = montre != R.id.attente;
        findViewById(R.id.bouton_photo).setEnabled(libre);
        findViewById(R.id.bouton_import).setEnabled(libre);
        findViewById(R.id.bouton_photo).setAlpha(libre ? 1f : .5f);
        findViewById(R.id.bouton_import).setAlpha(libre ? 1f : .5f);
    }

    private void erreur(String m) {
        etat(R.id.erreur);
        ((TextView) findViewById(R.id.erreur_texte)).setText(m);
    }

    private void analyser(final Uri u) {
        final long t0 = SystemClock.elapsedRealtimeNanos();
        etat(R.id.attente);
        ((ScrollView) findViewById(R.id.defilement)).smoothScrollTo(0, 0);
        fil.execute(new Runnable() {
            public void run() {
                try {
                    if (classifieur == null) {                             // sans cela, l'ecran d'attente resterait affiche
                        runOnUiThread(new Runnable() { public void run() { erreur("Le modèle n'a pas pu être chargé. Réinstallez l'application."); } });
                        return;
                    }
                    byte[] f = PhotoProvider.PHOTO.equals(u) ? java.nio.file.Files.readAllBytes(PhotoProvider.fichier(MainActivity.this).toPath())
                            : lireTout(getContentResolver().openInputStream(u));
                    long t1 = SystemClock.elapsedRealtimeNanos();
                    final ImageFeuille im = ImageFeuille.lire(f);
                    classifieur.preparer(im.rgb, 0);
                    long t2 = SystemClock.elapsedRealtimeNanos();
                    final float[] p = classifieur.executer();
                    long t3 = SystemClock.elapsedRealtimeNanos();
                    final double[] q = classifieur.calibrer(p);
                    final long analyse = SystemClock.elapsedRealtimeNanos() - t1, pre = t2 - t1, inf = t3 - t2;
                    runOnUiThread(new Runnable() { public void run() { afficher(im, q, analyse, pre, inf, t0); } });
                } catch (final OutOfMemoryError e) {
                    runOnUiThread(new Runnable() { public void run() { erreur("Cette image est trop grande pour la mémoire du téléphone. Choisissez une photo de résolution plus faible."); } });
                } catch (final Exception e) {
                    runOnUiThread(new Runnable() { public void run() { erreur("Le fichier choisi n'a pas pu être lu comme une image."); } });
                }
            }
        });
    }

    private int px(float dp) { return Math.round(dp * getResources().getDisplayMetrics().density); }

    private void afficher(final ImageFeuille im, double[] q, final long analyse, final long pre, final long inf, final long t0) {
        final int k = Classifieur.argmax(q);
        final boolean ok = q[k] >= seuil;
        int[] c = new int[224 * 224];
        for (int i = 0; i < c.length; i++)
            c[i] = 0xFF000000 | (im.rgb[3 * i] & 255) << 16 | (im.rgb[3 * i + 1] & 255) << 8 | (im.rgb[3 * i + 2] & 255);
        ((ImageView) findViewById(R.id.image)).setImageBitmap(Bitmap.createBitmap(c, 224, 224, Bitmap.Config.ARGB_8888));

        TextView sur = findViewById(R.id.surtitre), titre = findViewById(R.id.classe), detail = findViewById(R.id.detail);
        GradientDrawable fond = new GradientDrawable();
        fond.setCornerRadius(px(16));
        fond.setColor(getColor(ok ? R.color.vert_clair : R.color.ambre_clair));
        findViewById(R.id.verdict).setBackground(fond);
        titre.setTextColor(getColor(ok ? R.color.vert_fonce : R.color.ambre));
        sur.setTextColor(getColor(R.color.encre));
        detail.setTextColor(getColor(R.color.encre));
        if (ok) {
            sur.setText("Le modèle reconnaît surtout");
            titre.setText(titres[k]);
            detail.setText(String.format(Locale.FRENCH, "Confiance %.0f %%. C'est une aide à l'observation, pas un diagnostic.", Math.floor(q[k] * 100)));
        } else {
            sur.setText("Aucune conclusion");
            titre.setText(R.string.incertain_titre);
            detail.setText(getString(R.string.incertain_texte) + String.format(Locale.FRENCH,
                    "\n\nClasse la plus proche : %s (%.0f %%, seuil %.0f %%).", titres[k], Math.floor(q[k] * 100), Math.ceil(seuil * 100)));
        }

        visible(R.id.avertissement, ok && !avertissement.isEmpty());
        ((TextView) findViewById(R.id.avertissement)).setText(avertissement);

        LinearLayout barres = findViewById(R.id.barres);
        barres.removeAllViews();
        Integer[] ordre = {0, 1, 2, 3, 4};
        final double[] qq = q;
        java.util.Arrays.sort(ordre, new java.util.Comparator<Integer>() { public int compare(Integer a, Integer b) { return Double.compare(qq[b], qq[a]); } });
        for (int j : ordre) barres.addView(barre(titres[j], q[j], j == k && ok));

        ((TextView) findViewById(R.id.temps)).setText(String.format(Locale.FRENCH,
                "Analyse locale : %.0f ms (préparation %.0f ms, réseau %.0f ms). Image d'origine : %d × %d pixels.",
                analyse / 1e6, pre / 1e6, inf / 1e6, im.largeur, im.hauteur));
        visible(R.id.bloc_fiche, ok);
        ((TextView) findViewById(R.id.fiche_titre)).setText(getString(R.string.fiche) + " : " + titres[k].toLowerCase(Locale.FRENCH));
        ((TextView) findViewById(R.id.fiche_texte)).setText(fiches[k]);
        etat(R.id.resultat);
        ((Button) findViewById(R.id.bouton_photo)).setText(R.string.photographier);

        // delai ressenti : du choix de l'image au premier dessin du resultat
        final View v = findViewById(R.id.resultat);
        final double score = q[k];
        v.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            public boolean onPreDraw() {
                v.getViewTreeObserver().removeOnPreDrawListener(this);
                v.post(new Runnable() { public void run() { journal(im, k, score, ok, analyse, pre, inf, SystemClock.elapsedRealtimeNanos() - t0); } });
                return true;
            }
        });
    }

    private View barre(String nom, double p, boolean retenue) {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setPadding(0, px(12), 0, 0);
        LinearLayout t = new LinearLayout(this);
        TextView a = new TextView(this), b = new TextView(this);
        a.setText(nom);
        b.setText(p < 0.01 ? "< 1 %" : String.format(Locale.FRENCH, "%.0f %%", Math.floor(p * 100)));
        for (TextView x : new TextView[]{a, b}) { x.setTextSize(15); x.setTextColor(getColor(R.color.encre)); }
        if (retenue) a.setTypeface(a.getTypeface(), android.graphics.Typeface.BOLD);
        t.addView(a, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        t.addView(b);
        l.addView(t);
        FrameLayout piste = new FrameLayout(this);
        GradientDrawable g = new GradientDrawable(), h = new GradientDrawable();
        g.setCornerRadius(px(5)); h.setCornerRadius(px(5));
        g.setColor(getColor(R.color.barre_fond));
        h.setColor(getColor(retenue ? R.color.vert : R.color.barre));
        piste.setBackground(g);
        LinearLayout cadre = new LinearLayout(this);
        View plein = new View(this), vide = new View(this);
        plein.setBackground(h);
        float part = (float) Math.max(p, 0.005);
        cadre.addView(plein, new LinearLayout.LayoutParams(0, px(10), part));
        cadre.addView(vide, new LinearLayout.LayoutParams(0, px(10), 1 - part));
        piste.addView(cadre);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, px(10));
        lp.topMargin = px(5);
        l.addView(piste, lp);
        l.setContentDescription(nom + ", " + b.getText());
        return l;
    }

    /** Journal technique local, sans image : sert aux mesures de delai (addendum 1.5, section 10). */
    private void journal(ImageFeuille im, int k, double score, boolean ok, long analyse, long pre, long inf, long ressenti) {
        try (FileOutputStream f = new FileOutputStream(new File(getFilesDir(), "usage.csv"), true)) {
            f.write(String.format(Locale.ROOT, "%d,%d,%d,%d,%s,%.6f,%d,%.1f,%.1f,%.1f,%.1f,%d\n", System.currentTimeMillis(), im.largeur, im.hauteur,
                    im.orientation, classes[k], score, ok ? 1 : 0, pre / 1e6, inf / 1e6, analyse / 1e6, ressenti / 1e6,
                    android.os.Debug.getPss()).getBytes(StandardCharsets.UTF_8));
        } catch (java.io.IOException e) { /* le journal n'est pas indispensable */ }
    }
}
