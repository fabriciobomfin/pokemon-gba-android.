package com.fabricio.gbaoffline;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.util.AtomicFile;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.*;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final int PICK_ROM = 12;
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/index.html";
    private static final String PLAY = "https://" + HOST + "/assets/play.html";
    private final ExecutorService imports = Executors.newSingleThreadExecutor();
    WebView web;
    private android.webkit.ValueCallback<Uri[]> coverCallback;
    private FullBackup fullBackup;
    private volatile boolean fullBackupBusy;
    private boolean immersiveMode;
    private boolean importing;
    private boolean backgrounded;
    private int pauseGeneration;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        fullBackup = new FullBackup(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setSoundEffectsEnabled(false);
        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.setBackgroundColor(android.graphics.Color.rgb(7,12,22));
        frame.addView(web);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            if(playing&&immersiveMode)view.setPadding(0,0,0,0);
            else view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(frame);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, android.webkit.ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (coverCallback != null) coverCallback.onReceiveValue(null);
                coverCallback = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("image/*");
                try { startActivityForResult(pick, 15); }
                catch (android.content.ActivityNotFoundException e) { coverCallback.onReceiveValue(null); coverCallback = null; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost())) return error(403, "Offline only");
                String path = uri.getPath();
                if (path == null || path.contains("..")) return error(404, "Not Found");
                try {
                    InputStream stream;
                    if (path.equals("/roms/" + getPreferences(MODE_PRIVATE).getString("romId", "game") + "." + getPreferences(MODE_PRIVATE).getString("romSystem", "gba"))) {
                        stream = new AtomicFile(new File(getFilesDir(), "game.gba")).openRead();
                    } else if (path.startsWith("/assets/")) {
                        stream = getAssets().open(path.substring(8));
                    } else return error(404, "Not Found");
                    HashMap<String, String> headers = new HashMap<>();
                    headers.put("Cache-Control", "no-store");
                    headers.put("X-Content-Type-Options", "nosniff");
                    return new WebResourceResponse(mime(path), null, 200, "OK", headers, stream);
                } catch (IOException e) { return error(404, "Not Found"); }
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        web.loadUrl(HOME);
    }

    private WebResourceResponse error(int code, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", code, reason, new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }
    private String mime(String path) {
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".wasm")) return "application/wasm";
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
    public class Bridge {
        @JavascriptInterface public String diagnosticDevice() {
            try {
                JSONObject device=new JSONObject().put("model",android.os.Build.MODEL).put("manufacturer",android.os.Build.MANUFACTURER).put("sdk",android.os.Build.VERSION.SDK_INT);
                if(android.os.Build.VERSION.SDK_INT>=26){android.content.pm.PackageInfo provider=WebView.getCurrentWebViewPackage();if(provider!=null)device.put("webview",provider.versionName);}
                return device.toString();
            }catch(Exception ignored){return "{}";}
        }
        @JavascriptInterface public void copyDiagnostic(String report) {
            if(report==null||report.length()>65536)return;
            runOnUiThread(()->{
                android.content.ClipboardManager clipboard=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
                clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Diagnóstico Fire Game",report));
                Toast.makeText(MainActivity.this,"Diagnóstico copiado. Cole na conversa.",Toast.LENGTH_LONG).show();
            });
        }
        @JavascriptInterface public String deviceStatus() {
            try {
                Intent battery=registerReceiver(null,new android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                int level=battery==null?-1:battery.getIntExtra(android.os.BatteryManager.EXTRA_LEVEL,-1);
                int scale=battery==null?0:battery.getIntExtra(android.os.BatteryManager.EXTRA_SCALE,0);
                int state=battery==null?0:battery.getIntExtra(android.os.BatteryManager.EXTRA_STATUS,0);
                return new JSONObject().put("battery",level<0||scale<=0?-1:Math.round(100f*level/scale)).put("charging",state==android.os.BatteryManager.BATTERY_STATUS_CHARGING||state==android.os.BatteryManager.BATTERY_STATUS_FULL).toString();
            }catch(Exception e){return "{\"battery\":-1,\"charging\":false}";}
        }
        @JavascriptInterface public boolean fullBackupRequest(boolean export,String metadata,int count) {
            if(playing||importing||fullBackupBusy)return false;
            try{if(export)fullBackup.prepareExport(metadata,count);}catch(Exception e){notifyUser(e.getMessage());return false;}
            fullBackupBusy=true;
            runOnUiThread(()->{
                Intent intent=new Intent(export?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType(export?"application/zip":"*/*");
                if(export)intent.putExtra(Intent.EXTRA_TITLE,"Fire-Game-Backup-Completo.zip");
                try{startActivityForResult(intent,export?17:18);}catch(android.content.ActivityNotFoundException e){fullBackupDone("Nenhum seletor de arquivos disponível.");}
            });return true;
        }
        @JavascriptInterface public String fullBackupCommitted(){return fullBackup.committed();}
        @JavascriptInterface public String fullBackupManifest(){return fullBackup.manifest();}
        @JavascriptInterface public String fullBackupPoint(int index){try{return fullBackup.point(index);}catch(Exception e){return "";}}
        @JavascriptInterface public boolean fullBackupInstall(){return fullBackupBusy&&!playing&&fullBackup.install();}
        @JavascriptInterface public boolean fullBackupRollback(){return fullBackup.rollback();}
        @JavascriptInterface public boolean fullBackupFinish(){return fullBackup.finish();}
        @JavascriptInterface public void fullBackupComplete(String message){fullBackupDone(message);}

        @JavascriptInterface public String library() {
            JSONObject games = new JSONObject();
            for (java.util.Map.Entry<String,?> entry : getPreferences(MODE_PRIVATE).getAll().entrySet())
                if (entry.getKey().startsWith("title.")) try {
                    games.put(entry.getKey().substring(6), entry.getValue());
                } catch (Exception ignored) {}
            try {
                JSONObject active = new JSONObject(info());
                if (active.getBoolean("available")) games.put(active.getString("id"), active.getString("name"));
            } catch (Exception ignored) {}
            return games.toString();
        }
        @JavascriptInterface public String librarySystems() {
            JSONObject result = new JSONObject();
            try {
                JSONObject games = new JSONObject(library());
                java.util.Iterator<String> ids = games.keys();
                while(ids.hasNext()) { String id=ids.next(); result.put(id,getPreferences(MODE_PRIVATE).getString("system."+id,"gba")); }
            } catch(Exception ignored) {}
            return result.toString();
        }
        @JavascriptInterface public String saveSummary() {
            JSONObject result = new JSONObject();
            File[] folders = new File(getFilesDir(), "saves").listFiles();
            if (folders == null) return result.toString();
            for (File folder : folders) {
                if (!folder.isDirectory() || !folder.getName().matches("[a-f0-9]{64}")) continue;
                long[] summary = new long[2];
                countSaves(folder, summary);
                try { result.put(folder.getName(), new JSONObject().put("count",summary[0]).put("updated",summary[1])); }
                catch (Exception ignored) {}
            }
            return result.toString();
        }
        @JavascriptInterface public void select(String id) {
            runOnUiThread(() -> {
                if(fullBackupBusy)return;
                if (id.equals(getPreferences(MODE_PRIVATE).getString("romId",""))) { play(); return; }
                if (id.matches("[a-f0-9]{64}")) {
                    File file = new File(getFilesDir(), id + "." + getPreferences(MODE_PRIVATE).getString("system."+id, "gba"));
                    if (file.exists()) importRom(Uri.fromFile(file));
                }
            });
        }
        @JavascriptInterface public void orientation(int value) {
            runOnUiThread(() -> { if (playing) setRequestedOrientation(value == 1 ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : value == 2 ? ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED); });
        }
        @JavascriptInterface public void immersive(boolean value) {
            runOnUiThread(() -> {
                immersiveMode=value;
                if(android.os.Build.VERSION.SDK_INT>=28){WindowManager.LayoutParams p=getWindow().getAttributes();p.layoutInDisplayCutoutMode=value?WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES:WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;getWindow().setAttributes(p);}
                getWindow().getDecorView().setSystemUiVisibility(value ? 5894 : 0);
                ((android.view.View)web.getParent()).requestApplyInsets();
            });
        }
        @JavascriptInterface public void pulse() {
            runOnUiThread(() -> web.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY));
        }
        @JavascriptInterface public boolean stagePoint(int index,String json) {
            try {
                if(index<0 || json.length()>67108864) return false;
                try(FileOutputStream out=new FileOutputStream(stage(index))) {out.write(json.getBytes("UTF-8"));}
                return true;
            } catch(IOException e){return false;}
        }
        @JavascriptInterface public String staged(int index) {
            try(FileInputStream in=new FileInputStream(stage(index))){return readEntry(in,67108864);}
            catch(IOException e){return "";}
        }
        @JavascriptInterface public void finishBackup(String message){notifyUser(message);}
        @JavascriptInterface public void exportPoints(int count){pointCount=count;backup(true);}
        @JavascriptInterface public void backup(boolean export) {
            runOnUiThread(() -> {
                Intent intent = new Intent(export ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(export ? "application/zip" : "*/*");
                if (export) intent.putExtra(Intent.EXTRA_TITLE,"Fire-Game-" + getPreferences(MODE_PRIVATE).getString("romId","game").substring(0,4) + ".zip");
                startActivityForResult(intent, export ? 13 : 14);
            });
        }
        @JavascriptInterface public void pick() {
            runOnUiThread(() -> {
                if (importing || fullBackupBusy) return;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.setType("*/*");
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                startActivityForResult(intent, PICK_ROM);
            });
        }
        @JavascriptInterface public String info() {
            JSONObject result = new JSONObject();
            try {
                result.put("available", new File(getFilesDir(), "game.gba").isFile());
                result.put("name", getPreferences(MODE_PRIVATE).getString("romName", "ROM GBA"));
                result.put("id", getPreferences(MODE_PRIVATE).getString("romId", "game"));
                result.put("system", getPreferences(MODE_PRIVATE).getString("romSystem", "gba"));
            } catch (Exception ignored) { }
            return result.toString();
        }
        @JavascriptInterface public void play() {
            runOnUiThread(() -> { if (!importing && !fullBackupBusy && new File(getFilesDir(), "game.gba").isFile()) openGame(); });
        }
        @JavascriptInterface public void home() { runOnUiThread(() -> { playing = false; setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT); immersive(false); web.loadUrl(HOME); }); }
        @JavascriptInterface public boolean saveFiles(String json) {
            try {
                if (json.length() > 64 * 1024 * 1024) return false;
                JSONObject files = new JSONObject(json);
                if (files.length() > 32) return false;
                File directory = saveDirectory();
                java.util.Iterator<String> names = files.keys();
                while (names.hasNext()) {
                    String name = names.next();
                    if (!safeSaveName(name)) return false;
                    byte[] bytes = android.util.Base64.decode(files.getString(name), android.util.Base64.DEFAULT);
                    if (bytes.length > 16 * 1024 * 1024) return false;
                    File destination = new File(directory, name);
                    File parent = destination.getParentFile();
                    if (!parent.isDirectory() && !parent.mkdirs()) return false;
                    AtomicFile file = new AtomicFile(destination);
                    FileOutputStream out = file.startWrite();
                    try { out.write(bytes); file.finishWrite(out); }
                    catch (IOException error) { file.failWrite(out); throw error; }
                }
                return true;
            } catch (Exception error) { return false; }
        }
        @JavascriptInterface public String loadFiles() {
            JSONObject result = new JSONObject();
            try {
                collectSaves(saveDirectory(), "", result);
            } catch (Exception ignored) { }
            return result.toString();
        }
    }

    private void collectSaves(File directory, String prefix, JSONObject result) throws Exception {
        File[] entries = directory.listFiles();
        if (entries == null) return;
        for (File entry : entries) {
            String name = prefix + entry.getName();
            if (!safeSaveName(name)) continue;
            if (entry.isDirectory()) {
                collectSaves(entry, name + "/", result);
            } else if (entry.isFile() && !name.endsWith(".new") && !name.endsWith(".bak") && entry.length() <= 16 * 1024 * 1024) {
                try (InputStream input = new AtomicFile(entry).openRead(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                    byte[] buffer = new byte[8192]; int count;
                    while ((count = input.read(buffer)) != -1) out.write(buffer, 0, count);
                    result.put(name, android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP));
                }
            }
        }
    }
    private void countSaves(File directory, long[] summary) {
        File[] entries = directory.listFiles();
        if (entries == null) return;
        for (File entry : entries) {
            if (entry.isDirectory()) countSaves(entry, summary);
            else if (entry.isFile() && !entry.getName().endsWith(".new") && !entry.getName().endsWith(".bak")) {
                summary[0]++;
                summary[1] = Math.max(summary[1], entry.lastModified());
            }
        }
    }
    private boolean safeSaveName(String name) {
        if (name.length() > 320) return false;
        String[] parts = name.split("/", -1);
        if (parts.length > 4) return false;
        for (String part : parts) {
            if (!part.matches("[a-zA-Z0-9._ -]{1,160}") || part.equals(".") || part.equals("..")) return false;
        }
        return true;
    }
    private File saveDirectory() throws IOException {
        String id = getPreferences(MODE_PRIVATE).getString("romId", "game");
        if (!id.matches("[a-zA-Z0-9_-]{1,80}")) throw new IOException("Invalid ROM id");
        File directory = new File(new File(getFilesDir(), "saves"), id);
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Unable to create save directory");
        return directory;
    }

    private volatile int pointCount;
    private File stage(int index){return new File(getCacheDir(),"checkpoint-"+index+".tmp");}
    private String readEntry(InputStream in,int max) throws IOException {
        ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
        while((n=in.read(buf))!=-1){if(out.size()+n>max)throw new IOException("Entrada muito grande");out.write(buf,0,n);}
        return out.toString("UTF-8");
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if(request==17||request==18){
            if(result!=RESULT_OK||data==null||data.getData()==null){fullBackupDone("Operação cancelada.");return;}
            fullBackupBusy=true;
            Uri uri=data.getData();
            imports.execute(()->{
                try{
                    if(request==17){fullBackup.exportTo(getContentResolver().openOutputStream(uri,"wt"));fullBackupDone("Backup completo exportado.");}
                    else{
                        fullBackup.importFrom(getContentResolver().openInputStream(uri));
                        runOnUiThread(()->web.evaluateJavascript("restoreFullBackup()",null));
                    }
                }catch(Exception e){fullBackupDone("Falha no backup completo: "+e.getMessage());}
            });return;
        }
        if (request == 15) {
            if (coverCallback != null) {
                coverCallback.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[]{data.getData()} : null);
                coverCallback = null;
            }
            return;
        }
        if ((request == 13 || request == 14) && result == RESULT_OK && data != null && data.getData() != null) {
            Uri uri = data.getData();
            imports.execute(() -> {
                try {
                    Bridge bridge = new Bridge();
                    String id = getPreferences(MODE_PRIVATE).getString("romId","game");
                    if (request == 13) {
                        JSONObject files = new JSONObject(bridge.loadFiles());
                        if(files.length()==0 && pointCount==0)throw new IOException("Nenhum save disponível.");
                        try(java.util.zip.ZipOutputStream zip=new java.util.zip.ZipOutputStream(getContentResolver().openOutputStream(uri,"wt"))){
                            zip.putNextEntry(new java.util.zip.ZipEntry("backup.json"));
                            zip.write(new JSONObject().put("version",2).put("rom",id).put("count",pointCount).put("saves",files).toString().getBytes("UTF-8"));
                            for(int i=0;i<pointCount;i++){
                                zip.putNextEntry(new java.util.zip.ZipEntry("point-"+i+".json"));
                                try(InputStream in=new FileInputStream(stage(i))){byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1)zip.write(buf,0,n);}
                            }
                        }
                        notifyUser("Backup exportado: "+pointCount+" pontos de save.");
                    } else try(BufferedInputStream input=new BufferedInputStream(getContentResolver().openInputStream(uri))){
                        input.mark(2);boolean zipped=input.read()==80;input.reset();
                        java.util.zip.ZipInputStream zip=zipped?new java.util.zip.ZipInputStream(input):null;
                        java.util.zip.ZipEntry header=zipped?zip.getNextEntry():null;
                        if(zipped && (header==null || !"backup.json".equals(header.getName())))throw new IOException("Formato inválido");
                        JSONObject backup=new JSONObject(readEntry(zipped?zip:input,67108864));
                        if(!id.equals(backup.getString("rom")))throw new IOException("Importe a mesma ROM antes de restaurar.");
                        int count=zipped?backup.getInt("count"):0;
                        if(count<0 || count>100000)throw new IOException("Contagem inválida");
                        for(int i=0;i<count;i++){
                            java.util.zip.ZipEntry entry=zip.getNextEntry();
                            if(entry==null || !entry.getName().equals("point-"+i+".json") || !bridge.stagePoint(i,readEntry(zip,67108864)))throw new IOException("Ponto inválido");
                        }
                        JSONObject saves=backup.getJSONObject("saves");
                        if(saves.length()>0 && !bridge.saveFiles(saves.toString()))throw new IOException("Progresso inválido");
                        runOnUiThread(()->web.evaluateJavascript("restorePoints("+count+","+JSONObject.quote(id)+")",null));
                    }
                } catch (Exception ex) { notifyUser("Falha no backup: " + ex.getMessage()); }
            });
        }
        if (request == PICK_ROM && result == RESULT_OK && data != null && data.getData() != null) importRom(data.getData());
    }

    private void fullBackupDone(String message){
        fullBackupBusy=false;
        runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript("fullBackupResult("+JSONObject.quote(message)+")",null);});
        notifyUser(message);
    }
    private void notifyUser(String message) {
        runOnUiThread(() -> Toast.makeText(this,message,Toast.LENGTH_LONG).show());
    }

    private void archiveActive() throws IOException {
        android.content.SharedPreferences prefs = getPreferences(MODE_PRIVATE);
        String id = prefs.getString("romId","");
        File current = new File(getFilesDir(),"game.gba");
        if (!id.matches("[a-f0-9]{64}") || !current.exists()) return;
        File archive = new File(getFilesDir(),id + "." + prefs.getString("romSystem","gba"));
        if (!archive.exists()) {
            File tmp = new File(getFilesDir(),"archive.tmp");
            try (InputStream input = new FileInputStream(current); OutputStream out = new FileOutputStream(tmp)) {
                byte[] buffer = new byte[65536]; int n;
                while ((n=input.read(buffer)) != -1) out.write(buffer,0,n);
            }
            if (!tmp.renameTo(archive)) throw new IOException("Falha ao guardar jogo anterior.");
        }
        prefs.edit().putString("title."+id,prefs.getString("romName","ROM GBA")).commit();
    }

    void importRom(Uri uri) {
        if (importing) return;
        importing = true;
        Toast.makeText(this, "Importando ROM…", Toast.LENGTH_SHORT).show();
        imports.execute(() -> {
            AtomicFile target = new AtomicFile(new File(getFilesDir(), "game.gba"));
            FileOutputStream output = null;
            try {
                String name = "ROM GBA";
                if ("file".equals(uri.getScheme())) name = getPreferences(MODE_PRIVATE).getString("title."+new File(uri.getPath()).getName().replaceFirst("\\.(gba|nds)$",""),"ROM GBA");
                else try (Cursor cursor = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                    if (cursor != null && cursor.moveToFirst()) name = cursor.getString(0);
                }
                if (name == null) name = "ROM GBA";
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                byte[] header = new byte[512];
                int total = 0;
                archiveActive();
                try (InputStream raw = getContentResolver().openInputStream(uri)) {
                    InputStream input = raw;
                    if (name.toLowerCase(java.util.Locale.ROOT).endsWith(".zip")) {
                        java.util.zip.ZipInputStream zip = new java.util.zip.ZipInputStream(raw);
                        java.util.zip.ZipEntry entry = zip.getNextEntry();
                        int entries = 0, skipped = 0;
                        byte[] skipBuffer = new byte[8192];
                        while (entry != null && (entry.isDirectory() || !entry.getName().toLowerCase(java.util.Locale.ROOT).matches(".*\\.(gba|nds)$"))) {
                            if (++entries > 256) throw new IOException("ZIP contém muitas entradas.");
                            int n;
                            while ((n=zip.read(skipBuffer)) != -1) {
                                skipped+=n;
                                if (skipped > 33554432) throw new IOException("ZIP muito grande.");
                            }
                            entry = zip.getNextEntry();
                        }
                        if (entry == null) throw new IOException("Nenhuma ROM .gba ou .nds no ZIP.");
                        name = new File(entry.getName()).getName();
                        input = zip;
                    }
                    if (input == null) throw new IOException("Não foi possível abrir o arquivo.");
                    output = target.startWrite();
                    byte[] buffer = new byte[65536];
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        if (count == 0) continue;
                        if ((long) total + count > 512L * 1024 * 1024) throw new IOException("ROM maior que 512 MB.");
                        if (total < header.length) System.arraycopy(buffer, 0, header, total, Math.min(count, header.length - total));
                        output.write(buffer, 0, count);
                        digest.update(buffer, 0, count);
                        total += count;
                    }
                }
                String system = identifySystem(header, total);
                target.finishWrite(output);
                output = null;
                StringBuilder hash = new StringBuilder();
                for (byte b : digest.digest()) hash.append(String.format("%02x", b & 255));
                getPreferences(MODE_PRIVATE).edit().putString("romName", name).putString("romId", hash.toString()).putString("romSystem", system).putString("system."+hash, system).commit();
                runOnUiThread(() -> { importing = false; if (!isDestroyed()) openGame(); });
            } catch (Exception e) {
                if (output != null) target.failWrite(output);
                String message = e.getMessage() == null ? "Não foi possível importar a ROM." : e.getMessage();
                runOnUiThread(() -> { importing = false; if (!isDestroyed()) Toast.makeText(this, message, Toast.LENGTH_LONG).show(); });
            }
        });
    }
    private long headerWord(byte[] header, int offset) {
        return java.nio.ByteBuffer.wrap(header).order(java.nio.ByteOrder.LITTLE_ENDIAN).getInt(offset) & 0xffffffffL;
    }
    private boolean validNdsCpu(byte[] header, int offset, int total) {
        long fileOffset=headerWord(header,offset),entry=headerWord(header,offset+4);
        long address=headerWord(header,offset+8),size=headerWord(header,offset+12);
        return fileOffset>=512 && size>0 && size<=16*1024*1024 && fileOffset+size<=total &&
            address>=0x02000000 && address+size<=0x04000000 && entry>=address && entry<address+size;
    }
    private String identifySystem(byte[] header,int total) throws IOException {
        if(total>=512 && (header[0x12]==0 || header[0x12]==2) &&
            validNdsCpu(header,0x20,total) && validNdsCpu(header,0x30,total)) return "nds";
        if(total>=192 && total<=32*1024*1024 && (header[0xb2]&255)==0x96) return "gba";
        throw new IOException("Arquivo inválido. Selecione uma ROM GBA ou Nintendo DS.");
    }
    private volatile boolean playing;
    private void openGame() {
        playing = true;
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        web.loadUrl(PLAY);
    }
    @Override protected void onPause() {
        backgrounded = true;
        final int generation = ++pauseGeneration;
        // Keep the WebView running until its synchronous native save has completed.
        web.evaluateJavascript("if(window.flushAndPause) flushAndPause()", result -> {
            if (backgrounded && generation == pauseGeneration && !isDestroyed()) web.onPause();
        });
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        backgrounded = false;
        ++pauseGeneration;
        if (web != null) { web.onResume(); web.evaluateJavascript("if(window.resumeGame) resumeGame()", null); }
    }
    @Override public void onBackPressed() {
        if (PLAY.equals(web.getUrl())) {
            web.evaluateJavascript("if(window.leaveGame) leaveGame()", null);
        } else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        imports.shutdown();
        web.removeJavascriptInterface("Android");
        web.destroy();
        super.onDestroy();
    }
}


