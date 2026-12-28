package ma.emsi.pfa07.demo;

// Donne a l'application photo du telephone un seul fichier ou ecrire : la photo
// en cours d'analyse, dans le cache prive. Elle n'entre pas dans la galerie et
// est effacee a la photo suivante.

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;

public class PhotoProvider extends ContentProvider {
    static final Uri PHOTO = Uri.parse("content://ma.emsi.pfa07.demo.photo/feuille.jpg");

    static File fichier(android.content.Context c) { return new File(c.getCacheDir(), "feuille.jpg"); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/jpeg"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!PHOTO.equals(u)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(fichier(getContext()), ParcelFileDescriptor.parseMode(mode));
    }
    @Override public Cursor query(Uri u, String[] a, String b, String[] c, String d) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
