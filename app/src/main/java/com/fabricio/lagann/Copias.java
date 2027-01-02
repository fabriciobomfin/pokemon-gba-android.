package com.fabricio.lagann;

import android.content.ContentProvider;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Alguns celulares informam um tamanho errado (até 0 B) para um arquivo que tem conteúdo,
 * e o WebView acredita no número. Aqui o arquivo escolhido é conferido; se o tamanho não bate,
 * é lido até o fim para uma cópia temporária, entregue com o tamanho certo.
 */
public class Copias extends ContentProvider {
    private static final String AUTORIDADE = "com.fabricio.lagann.copias";

    private static File pasta(Context c) { return new File(c.getCacheDir(), "escolhidos"); }

    static void limpar(Context c) { apagar(pasta(c)); }

    private static void apagar(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File x : l) apagar(x);
        f.delete();
    }

    /** Devolve o próprio endereço quando está tudo certo, ou o da cópia. Rodar fora da tela principal. */
    static Uri conferir(Context c, Uri u, int posicao, boolean copiarSempre) {
        try {
            ContentResolver r = c.getContentResolver();
            long informado = -1, real = -1;
            String nome = "arquivo";
            try (Cursor q = r.query(u, null, null, null, null)) {
                if (q != null && q.moveToFirst()) {
                    int n = q.getColumnIndex(OpenableColumns.DISPLAY_NAME), s = q.getColumnIndex(OpenableColumns.SIZE);
                    if (n >= 0 && q.getString(n) != null) nome = q.getString(n);
                    if (s >= 0 && !q.isNull(s)) informado = q.getLong(s);
                }
            }
            try (ParcelFileDescriptor p = r.openFileDescriptor(u, "r")) {
                if (p != null) real = p.getStatSize();
            } catch (Exception ignored) { }
            if (informado > 0 && informado == real && !(copiarSempre && nome.startsWith("copia-"))) return u;

            nome = nome.replaceAll("[\\\\/\\p{Cntrl}]", "_");
            if (nome.equals(".") || nome.equals("..")) nome = "arquivo";
            File dir = new File(pasta(c), String.valueOf(posicao));
            dir.mkdirs();
            File f = new File(dir, nome);
            long total = 0;
            try (InputStream in = r.openInputStream(u); OutputStream o = new FileOutputStream(f)) {
                byte[] b = new byte[65536];
                int n;
                while ((n = in.read(b)) >= 0) { o.write(b, 0, n); total += n; }
            }
            if (total == 0) return u;
            return new Uri.Builder().scheme("content").authority(AUTORIDADE)
                    .appendPath(String.valueOf(posicao)).appendPath(nome).build();
        } catch (Exception e) {
            return u;
        }
    }

    private File arquivo(Uri u) throws FileNotFoundException {
        try {
            File raiz = pasta(getContext()).getCanonicalFile(), f = new File(raiz, u.getPath()).getCanonicalFile();
            if (f.getPath().startsWith(raiz.getPath() + File.separator) && f.isFile()) return f;
        } catch (IOException ignored) { }
        throw new FileNotFoundException(String.valueOf(u));
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        return ParcelFileDescriptor.open(arquivo(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Cursor query(Uri u, String[] colunas, String s, String[] a, String o) {
        if (colunas == null) colunas = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor m = new MatrixCursor(colunas);
        try {
            File f = arquivo(u);
            Object[] linha = new Object[colunas.length];
            for (int i = 0; i < colunas.length; i++) {
                if (OpenableColumns.DISPLAY_NAME.equals(colunas[i])) linha[i] = f.getName();
                else if (OpenableColumns.SIZE.equals(colunas[i])) linha[i] = f.length();
            }
            m.addRow(linha);
        } catch (FileNotFoundException ignored) { }
        return m;
    }

    @Override public String getType(Uri u) { return "application/octet-stream"; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
