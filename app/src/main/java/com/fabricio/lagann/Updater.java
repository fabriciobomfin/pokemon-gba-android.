package com.fabricio.lagann;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Atualiza a interface direto do GitHub, sem baixar APK.
 *
 * O Git já guarda o SHA-1 de cada arquivo. Comparamos essa lista com o que veio no APK e com a última atualização:
 * só o que mudou é baixado, e cada arquivo é conferido pelo SHA-1 antes de valer. A pasta nova só passa a ser usada
 * quando está completa; se ela não abrir direito, o app volta sozinho para a anterior.
 *
 * Classe sem dependência do Android para poder ser testada no computador (veja testes/UpdaterTest.java).
 */
class Updater {
    interface Assets { List<String> list() throws IOException; InputStream open(String path) throws IOException; }
    interface Progress { void at(int done, int total); }

    static final int MAX_FILE = 40 * 1024 * 1024;
    String api, raw; // trocados nos testes
    final String branch, prefix;
    final File root;
    final Assets assets;
    private Map<String, String> bundled;

    Updater(String repo, String branch, String prefix, File root, Assets assets) {
        this.api = "https://api.github.com/repos/" + repo;
        this.raw = "https://raw.githubusercontent.com/" + repo + "/";
        this.branch = branch;
        this.prefix = prefix;
        this.root = root;
        this.assets = assets;
    }

    /** Resultado da comparação com o GitHub. */
    static class Plan {
        String commit = "", date = "", version = "", notes = "[]", apkPath = "", apkSha = "";
        int minApk;
        long bytes;
        final Map<String, String> files = new HashMap<String, String>();
        final Map<String, Long> download = new HashMap<String, Long>();
        boolean changed;
    }

    // ---------- estado: "atual" e "anterior" são nomes de pasta; "teste" conta aberturas ainda não confirmadas ----------
    synchronized JSONObject state() {
        try { return new JSONObject(new String(read(new FileInputStream(new File(root, "estado.json")), 65536), "UTF-8")); } catch (Exception e) { return new JSONObject(); }
    }
    private synchronized void save(JSONObject s) throws IOException {
        root.mkdirs();
        File t = new File(root, "estado.tmp");
        write(t, s.toString().getBytes("UTF-8"));
        if (!t.renameTo(new File(root, "estado.json"))) throw new IOException("Falha ao gravar o estado da atualização.");
    }

    /** Pasta a usar nesta abertura, ou null para usar o que veio no APK. */
    synchronized File begin(int apkCode) {
        JSONObject s = state();
        try {
            if (s.optInt("apk", apkCode) != apkCode) { // APK novo instalado: ele traz arquivos mais recentes
                save(new JSONObject().put("apk", apkCode));
                clean("", "");
                return null;
            }
            String cur = s.optString("atual", "");
            if (cur.isEmpty()) return null;
            int tries = s.optInt("teste", 0);
            if (tries >= 3 || !new File(root, cur).isDirectory()) { // duas aberturas falharam: volta
                String prev = s.optString("anterior", "");
                s.put("ruim", s.optString("commit", "")).put("atual", prev).put("anterior", "").put("commit", s.optString("commitAnterior", "")).put("teste", 0);
                save(s);
                return prev.isEmpty() || !new File(root, prev).isDirectory() ? null : new File(root, prev);
            }
            if (tries > 0) { s.put("teste", tries + 1); save(s); }
            return new File(root, cur);
        } catch (Exception e) { return null; }
    }

    /** A interface abriu inteira: a atualização está aprovada. */
    synchronized void confirm() {
        JSONObject s = state();
        if (s.optInt("teste", 0) == 0) return;
        try { s.put("teste", 0); save(s); clean(s.optString("atual", ""), s.optString("anterior", "")); } catch (Exception ignored) { }
    }

    Plan check() throws Exception {
        JSONObject head = new JSONObject(text(api + "/commits/" + branch, 4 * 1024 * 1024));
        Plan p = new Plan();
        p.commit = head.getString("sha");
        if (!p.commit.matches("[0-9a-f]{40}")) throw new IOException("Resposta inesperada do GitHub.");
        p.date = head.getJSONObject("commit").getJSONObject("committer").getString("date");
        JSONObject tree = new JSONObject(text(api + "/git/trees/" + p.commit + "?recursive=1", 8 * 1024 * 1024));
        if (tree.optBoolean("truncated")) throw new IOException("Repositório grande demais para comparar.");
        JSONArray l = tree.getJSONArray("tree");
        Map<String, String> have = installed();
        for (int i = 0; i < l.length(); i++) {
            JSONObject f = l.getJSONObject(i);
            if (!"blob".equals(f.getString("type"))) continue;
            String path = f.getString("path"), sha = f.getString("sha");
            if (path.equals("apk/Lagann-Emulator.apk")) { p.apkPath = path; p.apkSha = sha; }
            if (!path.startsWith(prefix)) continue;
            String name = path.substring(prefix.length());
            if (!safe(name)) throw new IOException("Nome de arquivo inválido: " + name);
            p.files.put(name, sha);
            if (!sha.equals(have.get(name))) {
                long size = f.optLong("size");
                if (size > MAX_FILE) throw new IOException("Arquivo grande demais: " + name);
                p.download.put(name, size);
                p.bytes += size;
            }
        }
        if (!p.files.containsKey("index.html") || !p.files.containsKey("versao.json")) throw new IOException("O repositório não tem os arquivos do app.");
        p.changed = !p.download.isEmpty();
        JSONObject v = new JSONObject(new String(blob(p, "versao.json"), "UTF-8"));
        p.version = v.optString("versao");
        p.minApk = v.optInt("apkMinimo");
        p.notes = v.optJSONArray("novidades") == null ? "[]" : v.getJSONArray("novidades").toString();
        return p;
    }

    /** Baixa e ativa. Devolve o nome da pasta criada. */
    String apply(Plan p, int apkCode, Progress progress) throws Exception {
        if (p.minApk > apkCode) throw new IOException("Esta atualização precisa do APK novo.");
        JSONObject s = state();
        String cur = s.optString("atual", ""), name = "w-" + p.commit.substring(0, 12);
        if (name.equals(cur)) name += "b";
        File dir = new File(root, name), from = cur.isEmpty() ? null : new File(root, cur);
        delete(dir);
        Map<String, String> apk = bundled();
        int done = 0;
        for (Map.Entry<String, String> f : p.files.entrySet()) {
            String n = f.getKey(), sha = f.getValue();
            if (sha.equals(apk.get(n))) continue; // igual ao do APK: nem ocupa espaço
            File to = new File(dir, n), old = from == null ? null : new File(from, n);
            to.getParentFile().mkdirs();
            byte[] data = null;
            if (old != null && old.isFile()) { byte[] o = read(new FileInputStream(old), MAX_FILE); if (sha.equals(sha(o))) data = o; }
            if (data == null) { data = blob(p, n); if (progress != null) progress.at(++done, Math.max(done, p.download.size())); }
            write(to, data);
        }
        dir.mkdirs();
        s = state();
        s.put("apk", apkCode).put("anterior", cur).put("commitAnterior", s.optString("commit", "")).put("atual", name).put("commit", p.commit).put("versao", p.version).put("teste", 1);
        save(s);
        clean(name, cur);
        return name;
    }

    byte[] apk(Plan p) throws Exception {
        if (p.apkPath.isEmpty()) throw new IOException("O APK não está no repositório.");
        byte[] d = get(raw + p.commit + "/" + p.apkPath, MAX_FILE);
        if (!p.apkSha.equals(sha(d))) throw new IOException("O APK baixado não confere.");
        return d;
    }

    /** Arquivos em uso agora (nome -> SHA-1 do Git). */
    Map<String, String> installed() throws Exception {
        Map<String, String> m = new HashMap<String, String>(bundled());
        String cur = state().optString("atual", "");
        if (!cur.isEmpty()) walk(new File(root, cur), "", m);
        return m;
    }
    private void walk(File d, String at, Map<String, String> m) throws Exception {
        File[] l = d.listFiles();
        if (l != null) for (File f : l) if (f.isDirectory()) walk(f, at + f.getName() + "/", m); else m.put(at + f.getName(), sha(read(new FileInputStream(f), MAX_FILE)));
    }
    private synchronized Map<String, String> bundled() throws Exception {
        if (bundled == null) { Map<String, String> m = new HashMap<String, String>(); for (String n : assets.list()) m.put(n, sha(read(assets.open(n), MAX_FILE))); bundled = m; }
        return bundled;
    }

    private byte[] blob(Plan p, String name) throws Exception {
        byte[] d = get(raw + p.commit + "/" + (prefix + name).replace(" ", "%20"), MAX_FILE);
        if (!p.files.get(name).equals(sha(d))) throw new IOException("Arquivo baixado não confere: " + name);
        return d;
    }

    static boolean safe(String n) { return n.matches("[A-Za-z0-9._ /-]{1,200}") && !n.contains("..") && !n.startsWith("/") && !n.contains("//"); }
    static String sha(byte[] d) throws Exception {
        MessageDigest m = MessageDigest.getInstance("SHA-1");
        m.update(("blob " + d.length + "\0").getBytes("UTF-8"));
        StringBuilder s = new StringBuilder();
        for (byte b : m.digest(d)) s.append(String.format("%02x", b & 255));
        return s.toString();
    }
    private String text(String url, int max) throws Exception { return new String(get(url, max), "UTF-8"); }
    private byte[] get(String url, int max) throws Exception {
        for (int i = 0; ; i++) try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(12000);
            c.setReadTimeout(25000);
            c.setRequestProperty("User-Agent", "Lagann-Emulator");
            c.setRequestProperty("Cache-Control", "no-cache");
            int code = c.getResponseCode();
            if (code == 403 || code == 429) throw new Stop("O GitHub limitou as consultas. Tente de novo em alguns minutos.");
            if (code == 404) throw new Stop("Atualização não encontrada. O repositório precisa ser público.");
            if (code != 200) throw new IOException("O GitHub respondeu com erro " + code + ".");
            return read(c.getInputStream(), max);
        } catch (Stop e) { throw e; } catch (IOException e) { if (i >= 2) throw e; Thread.sleep(700L * (i + 1)); }
    }
    static class Stop extends IOException { Stop(String m) { super(m); } }

    static byte[] read(InputStream in, int max) throws IOException {
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            int n;
            while ((n = in.read(b)) > 0) { if (o.size() + n > max) throw new IOException("Arquivo grande demais."); o.write(b, 0, n); }
            return o.toByteArray();
        } finally { in.close(); }
    }
    private static void write(File f, byte[] d) throws IOException {
        FileOutputStream o = new FileOutputStream(f);
        try { o.write(d); o.getFD().sync(); } finally { o.close(); }
    }
    private void clean(String keep, String keep2) {
        File[] l = root.listFiles();
        if (l != null) for (File f : l) if (f.isDirectory() && f.getName().startsWith("w-") && !f.getName().equals(keep) && !f.getName().equals(keep2)) delete(f);
    }
    private static void delete(File f) { File[] l = f.listFiles(); if (l != null) for (File c : l) delete(c); f.delete(); }
}
