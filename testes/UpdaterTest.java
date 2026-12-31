package com.fabricio.lagann;
import com.sun.net.httpserver.*;
import java.io.*; import java.net.*; import java.nio.file.*; import java.util.*;
/** Testa o atualizador contra um GitHub de mentira: java -cp ... com.fabricio.lagann.UpdaterTest */
public class UpdaterTest {
    static Map<String, String> repo = new TreeMap<>(), corrupt = new HashMap<>(); static int hits, fail; static String commit = "a".repeat(40);
    static void ok(String n, boolean v) { System.out.println((v ? "OK    " : "FALHA ") + n); if (!v) System.exit(1); }
    static String cat(File d, String n) throws Exception { File f = new File(d, n); return f.isFile() ? new String(Files.readAllBytes(f.toPath())) : null; }
    public static void main(String[] a) throws Exception {
        final Map<String, String> apk = new TreeMap<>();
        apk.put("index.html", "um"); apk.put("lib.js", "lib"); apk.put("engine/motor.js", "motor"); apk.put("versao.json", "{\"versao\":\"7.0.0\",\"apkMinimo\":700}");
        repo.putAll(apk);
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        s.createContext("/", x -> { String p = x.getRequestURI().getPath(), b = null; hits++;
            try { if (fail > 0) { fail--; x.sendResponseHeaders(502, -1); return; }
                if (p.equals("/api/commits/main")) b = "{\"sha\":\"" + commit + "\",\"commit\":{\"committer\":{\"date\":\"2027-01-01T00:00:00Z\"}}}";
                else if (p.startsWith("/api/git/trees/")) { StringBuilder t = new StringBuilder(); for (Map.Entry<String, String> f : repo.entrySet()) t.append(t.length() > 0 ? "," : "").append("{\"type\":\"blob\",\"path\":\"www/" + f.getKey() + "\",\"size\":" + f.getValue().length() + ",\"sha\":\"" + Updater.sha(f.getValue().getBytes("UTF-8")) + "\"}"); b = "{\"truncated\":false,\"tree\":[{\"type\":\"blob\",\"path\":\"LEIA.md\",\"size\":1,\"sha\":\"x\"}," + t + "]}"; }
                else { String n = p.replaceFirst("^/raw/[^/]+/www/", ""); b = corrupt.getOrDefault(n, repo.get(n)); }
            } catch (Exception e) { throw new IOException(e); }
            if (b == null) { x.sendResponseHeaders(404, -1); return; } byte[] d = b.getBytes("UTF-8"); x.sendResponseHeaders(200, d.length); x.getResponseBody().write(d); x.close(); });
        s.start(); String base = "http://127.0.0.1:" + s.getAddress().getPort();
        File root = Files.createTempDirectory("upd").toFile();
        Updater.Assets as = new Updater.Assets() { public List<String> list() { return new ArrayList<>(apk.keySet()); } public InputStream open(String n) throws IOException { return new ByteArrayInputStream(apk.get(n).getBytes("UTF-8")); } };
        Updater u = new Updater("x/y", "main", "www/", root, as); u.api = base + "/api"; u.raw = base + "/raw/";
        ok("sem atualização usa o APK", u.begin(700) == null);
        ok("igual ao APK = nada a baixar", !u.check().changed);
        commit = "b".repeat(40); repo.put("lib.js", "lib 2 ção"); repo.put("novo/arquivo.css", "css"); repo.put("versao.json", "{\"versao\":\"7.0.1\",\"apkMinimo\":700,\"novidades\":[\"ok\"]}");
        fail = 1; Updater.Plan p = u.check();
        ok("insiste após erro 502 e acha 3 mudanças", p.changed && p.download.size() == 3 && p.version.equals("7.0.1"));
        corrupt.put("lib.js", "adulterado"); boolean threw = false; try { u.apply(p, 700, null); } catch (IOException e) { threw = e.getMessage().contains("não confere"); }
        ok("arquivo adulterado é recusado e nada muda", threw && u.begin(700) == null);
        corrupt.clear(); u.apply(p, 700, null); File d = u.begin(700);
        ok("baixa só o que mudou", "lib 2 ção".equals(cat(d, "lib.js")) && "css".equals(cat(d, "novo/arquivo.css")) && cat(d, "index.html") == null);
        u.confirm(); ok("aprovada continua ativa", d.equals(u.begin(700)) && d.equals(u.begin(700)) && d.equals(u.begin(700)) && d.equals(u.begin(700)));
        ok("depois de atualizar está em dia", !u.check().changed);
        commit = "c".repeat(40); repo.put("index.html", "QUEBRADO"); p = u.check(); int h = hits; u.apply(p, 700, null);
        ok("aproveita arquivos já baixados", hits - h == 1);
        File q = u.begin(700); ok("abre a nova em teste", "QUEBRADO".equals(cat(q, "index.html")) && "css".equals(cat(q, "novo/arquivo.css")));
        u.begin(700); File back = u.begin(700); ok("não abriu: volta sozinha para a anterior", d.equals(back) && u.state().getString("ruim").equals(commit));
        ok("APK novo descarta a interface antiga", u.begin(701) == null && u.begin(701) == null && root.listFiles(File::isDirectory).length == 0);
        repo.put("versao.json", "{\"versao\":\"8\",\"apkMinimo\":800}"); p = u.check(); threw = false; try { u.apply(p, 701, null); } catch (IOException e) { threw = true; } ok("exige APK novo quando preciso", p.minApk == 800 && threw);
        repo.put("../fora.js", "x"); threw = false; try { u.check(); } catch (IOException e) { threw = true; } ok("recusa caminho malicioso", threw);
        s.stop(0); System.exit(0);
    }
}
