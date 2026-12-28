package ma.emsi.pfa07.vision;

// PFA 07 - Jalon S7 - Du fichier image au tenseur 224 x 224 x 3 (uint8, R G B),
// avec la chaine de reference PIL : Image.open -> exif_transpose -> convert("RGB")
// -> resize((224, 224), BILINEAR).
//
//   1. decodage par BitmapFactory, ARGB_8888, sans mise a l'echelle ni alpha
//      premultiplie ;
//   2. profil couleur : PIL l'ignore, Android l'applique. Le segment ICC d'un
//      JPEG est donc retire AVANT decodage (les pixels codes sont inchanges) ;
//      pour les autres formats, l'espace du bitmap est redeclare sRGB ;
//   3. orientation EXIF et redimensionnement par RedimPIL.

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ColorSpace;
import android.media.ExifInterface;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

public final class ImageFeuille {

    public static final int T = 224;

    public byte[] rgb;                 // T x T x 3
    public int largeur, hauteur, orientation;
    public boolean profilRetire;
    public long decodageNs, redimNs;

    private ImageFeuille() { }

    static boolean estJpeg(byte[] f) {
        return f.length > 3 && (f[0] & 255) == 0xFF && (f[1] & 255) == 0xD8;
    }

    /** Retire les segments APP2 "ICC_PROFILE" d'un JPEG ; renvoie f lui-meme s'il n'y en a pas. */
    public static byte[] sansProfil(byte[] f) {
        if (!estJpeg(f)) return f;
        ByteArrayOutputStream out = null;
        int i = 2, copie = 0;
        while (i + 4 <= f.length && (f[i] & 255) == 0xFF) {
            int m = f[i + 1] & 255;
            if (m == 0xFF) { i++; continue; }
            if (m == 0xDA || m == 0xD9) break;                       // debut des donnees codees
            int n = ((f[i + 2] & 255) << 8 | (f[i + 3] & 255)) + 2;  // marqueur compris
            if (m == 0xE2 && n >= 16 && i + 15 < f.length && f[i + 4] == 'I' && f[i + 5] == 'C'
                    && f[i + 6] == 'C' && f[i + 7] == '_') {
                if (out == null) out = new ByteArrayOutputStream(f.length);
                out.write(f, copie, i - copie);
                copie = i + n;
            }
            i += n;
        }
        if (out == null) return f;
        out.write(f, copie, f.length - copie);
        return out.toByteArray();
    }

    public static int orientation(byte[] f) {
        try {
            int o = new ExifInterface(new ByteArrayInputStream(f))
                    .getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            return o >= 1 && o <= 8 ? o : 1;
        } catch (IOException | RuntimeException e) {
            return 1;
        }
    }

    public static Bitmap decoder(byte[] f) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inPreferredConfig = Bitmap.Config.ARGB_8888;
        o.inScaled = false;
        o.inPremultiplied = false;
        Bitmap b = BitmapFactory.decodeByteArray(f, 0, f.length, o);
        if (b == null) throw new IOException("image illisible");
        if (b.getConfig() != Bitmap.Config.ARGB_8888) b = b.copy(Bitmap.Config.ARGB_8888, false);
        ColorSpace srgb = ColorSpace.get(ColorSpace.Named.SRGB);
        if (b.getColorSpace() != null && !b.getColorSpace().equals(srgb)) {
            try { b.setColorSpace(srgb); } catch (IllegalArgumentException e) { /* garde tel quel */ }
        }
        return b;
    }

    public static RedimPIL.Lecteur lecteur(final Bitmap b) {
        return new RedimPIL.Lecteur() {
            public int largeur() { return b.getWidth(); }
            public int hauteur() { return b.getHeight(); }
            public void lire(int[] dst, int x, int y, int l, int h) { b.getPixels(dst, 0, l, x, y, l, h); }
        };
    }

    public static ImageFeuille lire(byte[] fichier) throws IOException {
        ImageFeuille r = new ImageFeuille();
        long t0 = System.nanoTime();
        r.orientation = orientation(fichier);
        byte[] f = sansProfil(fichier);
        r.profilRetire = f != fichier;
        Bitmap b = decoder(f);
        r.largeur = b.getWidth();
        r.hauteur = b.getHeight();
        long t1 = System.nanoTime();
        r.rgb = RedimPIL.versCarre(lecteur(b), r.orientation, T);
        b.recycle();
        r.decodageNs = t1 - t0;
        r.redimNs = System.nanoTime() - t1;
        return r;
    }
}
