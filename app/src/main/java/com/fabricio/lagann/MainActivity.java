package com.fabricio.lagann;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.graphics.Color;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Vibrator;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.List;
import java.util.ArrayList;
import java.util.Map;

import org.json.JSONArray;
import org.json.JSONObject;

/** Casca Android: serve a interface dos assets, escolhe/salva arquivos e controla tela, vibração e orientação. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/index.html";
    static final int PICK = 1, SAVE = 2;
    static final String REPO = "fabriciobomfin/pokemon-gba-android."; // o ponto final faz parte do nome
    static final String INSTALLED = "com.fabricio.lagann.INSTALL";

    WebView web;
    ValueCallback<Uri[]> picker;
    File temp;
    Updater updater;
    File overlay; // interface baixada do GitHub; null = a do APK
    Updater.Plan plan;
    boolean updating;
    boolean immersive, visible;
    final Handler ui = new Handler();

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        temp = new File(getCacheDir(), "export.tmp");
        if (Build.VERSION.SDK_INT >= 28) try { // usa a área do recorte da câmera
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1);
            getWindow().setAttributes(p);
        } catch (Exception ignored) { }
        updater = new Updater(REPO, "main", "app/src/main/assets/www/", new File(getFilesDir(), "atualizacao"), new Updater.Assets() {
            public List<String> list() throws java.io.IOException { List<String> l = new ArrayList<String>(); walk("", l); return l; }
            public InputStream open(String n) throws java.io.IOException { return getAssets().open("www/" + n); }
            void walk(String at, List<String> l) throws java.io.IOException {
                for (String n : getAssets().list(at.isEmpty() ? "www" : "www/" + at)) {
                    String p = at.isEmpty() ? n : at + "/" + n;
                    String[] sub = getAssets().list("www/" + p);
                    if (sub != null && sub.length > 0) walk(p, l); else l.add(p);
                }
            }
        });
        overlay = updater.begin(code());
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        createWeb();
    }

    int code() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; } }

    void createWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(10, 13, 20));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "LagannNative");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        setContentView(web);
        web.loadUrl(HOME);
    }

    // ---------- páginas locais ----------
    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String scheme = u.getScheme();
            if ("blob".equals(scheme) || "data".equals(scheme)) return null;
            Map<String, String> h = new HashMap<String, String>();
            h.put("Cache-Control", "no-cache");
            if (HOST.equals(u.getHost()) && u.getPath() != null && !u.getPath().contains("..")) {
                String p = u.getPath().equals("/") ? "/index.html" : u.getPath();
                try {
                    File f = overlay == null ? null : new File(overlay, p.substring(1));
                    InputStream in = f != null && f.isFile() ? new FileInputStream(f) : getAssets().open("www" + p);
                    String m = mime(p);
                    boolean text = m.startsWith("text") || m.endsWith("json");
                    return new WebResourceResponse(m, text ? "utf-8" : null, 200, "OK", h, in);
                } catch (Exception ignored) { }
            }
            // a página nunca acessa a internet; só o Updater fala com o GitHub
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return !HOST.equals(Uri.parse(url).getHost());
        }

        // se o WebView cair (falta de memória), recomeça na biblioteca em vez de fechar o app
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            v.destroy();
            createWeb();
            return true;
        }
    }

    // ---------- escolher arquivos ----------
    class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picker != null) picker.onReceiveValue(null);
            picker = cb;
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            String[] t = p.getAcceptTypes();
            i.setType(t != null && t.length > 0 && t[0].startsWith("image/") ? "image/*" : "*/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try {
                startActivityForResult(i, PICK);
            } catch (Exception e) {
                picker.onReceiveValue(null);
                picker = null;
            }
            return true;
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK && picker != null) {
            Uri[] out = null;
            if (res == RESULT_OK && data != null) {
                ClipData c = data.getClipData();
                if (c != null) {
                    out = new Uri[c.getItemCount()];
                    for (int i = 0; i < out.length; i++) out[i] = c.getItemAt(i).getUri();
                } else if (data.getData() != null) out = new Uri[]{data.getData()};
            }
            final ValueCallback<Uri[]> cb = picker;
            picker = null;
            if (out == null) cb.onReceiveValue(null);
            else conferirEscolhidos(out, cb);
        }
        if (req == SAVE) {
            if (res != RESULT_OK || data == null || data.getData() == null) { temp.delete(); js("lagannSaved(false)"); return; }
            final Uri to = data.getData();
            new Thread(new Runnable() { public void run() {
                boolean ok = false;
                try {
                    InputStream in = new FileInputStream(temp);
                    OutputStream o = getContentResolver().openOutputStream(to, "w");
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                    o.close();
                    in.close();
                    ok = true;
                } catch (Exception ignored) { }
                temp.delete();
                final boolean r = ok;
                ui.post(new Runnable() { public void run() { js("lagannSaved(" + r + ")"); } });
            } }).start();
        }
    }

    private void conferirEscolhidos(final Uri[] lista, final ValueCallback<Uri[]> cb) {
        final boolean teste = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        new Thread(new Runnable() { public void run() {
            Copias.limpar(MainActivity.this);
            for (int i = 0; i < lista.length; i++) lista[i] = Copias.conferir(MainActivity.this, lista[i], i, teste);
            ui.post(new Runnable() { public void run() { cb.onReceiveValue(lista); } });
        } }).start();
    }

    // ---------- ponte chamada pelo JavaScript ----------
    class Bridge {
        FileOutputStream out;

        @JavascriptInterface public boolean fileBegin() {
            try { if (out != null) out.close(); out = new FileOutputStream(temp); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean fileChunk(String b64) {
            try { out.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void fileEnd(final String name, final String type) {
            try { out.close(); } catch (Exception ignored) { }
            out = null;
            ui.post(new Runnable() { public void run() {
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(type);
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, SAVE); } catch (Exception e) { js("lagannSaved(false)"); }
            } });
        }
        @SuppressWarnings("deprecation")
        @JavascriptInterface public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null) v.vibrate(Math.min(ms, 60));
        }
        @JavascriptInterface public void setOrientation(final String m) {
            ui.post(new Runnable() { public void run() {
                setRequestedOrientation("portrait".equals(m) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                        : "landscape".equals(m) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                        : "user".equals(m) ? ActivityInfo.SCREEN_ORIENTATION_FULL_USER
                        : ActivityInfo.SCREEN_ORIENTATION_SENSOR); // gira mesmo com a rotação do sistema bloqueada
            } });
        }
        /** Trava em ~60 Hz durante o jogo: sobra processador para a emulação. 0 = padrão do aparelho. */
        @JavascriptInterface public void setRefresh(final int hz) {
            ui.post(new Runnable() { public void run() {
                WindowManager.LayoutParams p = getWindow().getAttributes();
                p.preferredRefreshRate = hz;
                getWindow().setAttributes(p);
            } });
        }
        @JavascriptInterface public void setImmersive(final boolean on) {
            ui.post(new Runnable() { public void run() { immersive = on; bars(); } });
        }
        @JavascriptInterface public void keepOn(final boolean on) {
            ui.post(new Runnable() { public void run() {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } });
        }
        @JavascriptInterface public void setBars(final String color) {
            ui.post(new Runnable() { public void run() {
                try {
                    int c = Color.parseColor(color);
                    Window w = getWindow();
                    w.setStatusBarColor(c);
                    w.setNavigationBarColor(c);
                    if (web != null) web.setBackgroundColor(c);
                } catch (Exception ignored) { }
            } });
        }
        @JavascriptInterface public void copy(final String t) {
            ui.post(new Runnable() { public void run() {
                ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Lagann", t));
            } });
        }
        /** Consulta o GitHub. A resposta chega em lagannUpdate({...}). */
        @JavascriptInterface public void updateCheck() { background(new Job() { public void run() throws Exception {
            plan = updater.check();
            tell(new JSONObject().put("estado", plan.minApk > code() ? "apk" : plan.changed ? "nova" : "atual").put("ruim", plan.commit.equals(updater.state().optString("ruim")))
                    .put("versao", plan.version).put("data", plan.date).put("bytes", plan.bytes).put("arquivos", plan.download.size()).put("commit", plan.commit.substring(0, 7)).put("novidades", new JSONArray(plan.notes)));
        } }); }
        @JavascriptInterface public void updateApply() { background(new Job() { public void run() throws Exception {
            if (plan == null) plan = updater.check();
            updater.apply(plan, code(), new Updater.Progress() { public void at(int d, int t) { try { tell(new JSONObject().put("estado", "baixando").put("feito", d).put("total", t)); } catch (Exception ignored) { } } });
            tell(new JSONObject().put("estado", "pronta").put("versao", plan.version));
        } }); }
        /** Recarrega já com a versão baixada. */
        @JavascriptInterface public void updateRestart() { ui.post(new Runnable() { public void run() {
            overlay = updater.begin(code());
            web.clearCache(true);
            web.loadUrl(HOME);
        } }); }
        /** Parte nativa nova: baixa o APK do repositório e abre o instalador do Android por cima, sem apagar dados. */
        @JavascriptInterface public void updateApk() { background(new Job() { public void run() throws Exception {
            tell(new JSONObject().put("estado", "baixando").put("feito", 0).put("total", 1));
            byte[] apk = updater.apk(plan == null ? updater.check() : plan);
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            sp.setAppPackageName(getPackageName());
            int id = pi.createSession(sp);
            PackageInstaller.Session se = pi.openSession(id);
            OutputStream o = se.openWrite("lagann", 0, apk.length);
            o.write(apk);
            se.fsync(o);
            o.close();
            Intent back = new Intent(MainActivity.this, MainActivity.class).setAction(INSTALLED);
            se.commit(PendingIntent.getActivity(MainActivity.this, id, back, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 1 << 25 : 0)).getIntentSender());
            se.close();
            tell(new JSONObject().put("estado", "instalando"));
        } }); }
        /** A interface abriu por completo: aprova a atualização em teste. */
        @JavascriptInterface public void ready() { updater.confirm(); }
        @JavascriptInterface public String updateInfo() {
            try { JSONObject s = updater.state(); return new JSONObject().put("commit", s.optString("commit")).put("baixada", overlay != null).put("apk", code()).put("repo", REPO).toString(); } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public int battery() {
            return ((BatteryManager) getSystemService(BATTERY_SERVICE)).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        }
        @JavascriptInterface public String info() {
            String v = "?";
            try { PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0); v = p.versionName + " (" + p.versionCode + ")"; } catch (Exception ignored) { }
            return "App " + v + " · " + Build.MANUFACTURER + " " + Build.MODEL + " · Android " + Build.VERSION.RELEASE;
        }
    }

    interface Job { void run() throws Exception; }
    void background(final Job j) {
        synchronized (this) { if (updating) return; updating = true; }
        new Thread(new Runnable() { public void run() {
            try { j.run(); } catch (Exception e) {
                String m = e instanceof java.net.UnknownHostException || e instanceof java.net.SocketTimeoutException || e instanceof java.net.ConnectException ? "Sem conexão com a internet." : e.getMessage();
                try { tell(new JSONObject().put("estado", "erro").put("erro", m == null ? e.toString() : m)); } catch (Exception ignored) { }
            } finally { synchronized (MainActivity.this) { updating = false; } }
        } }).start();
    }
    void tell(JSONObject o) {
        final String code = "window.lagannUpdate&&lagannUpdate(" + o.toString().replace("\u2028", " ").replace("\u2029", " ") + ")";
        ui.post(new Runnable() { public void run() { js(code); } });
    }

    /** Resposta do instalador do Android. */
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!INSTALLED.equals(i.getAction())) return;
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -99);
        try {
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) startActivity(ask);
            } else if (st != PackageInstaller.STATUS_SUCCESS) {
                tell(new JSONObject().put("estado", "erro").put("erro", st == PackageInstaller.STATUS_FAILURE_ABORTED ? "Instalação cancelada." : "O Android recusou a instalação: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)));
            }
        } catch (Exception ignored) { }
    }

    // ---------- sistema ----------
    void js(String code) { if (web != null) web.evaluateJavascript(code, null); }

    @SuppressWarnings("deprecation")
    void bars() {
        getWindow().getDecorView().setSystemUiVisibility(immersive
                ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                  | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                : 0);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bars(); }

    @Override protected void onResume() { super.onResume(); visible = true; web.onResume(); js("window.lagannResume&&lagannResume()"); }

    /** Pausa e grava o ponto de retomada antes de o sistema congelar o app. */
    @Override protected void onPause() {
        visible = false;
        js("window.lagannPause&&lagannPause()");
        ui.postDelayed(new Runnable() { public void run() { if (!visible && web != null) web.onPause(); } }, 2500);
        super.onPause();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.lagannBack&&lagannBack())", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @Override protected void onDestroy() {
        if (web != null) { WebView w = web; web = null; w.destroy(); }
        super.onDestroy();
    }
}
