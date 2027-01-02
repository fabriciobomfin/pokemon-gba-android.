#!/usr/bin/env python3
"""Testa o APK de depuração num Android de verdade (emulador), falando com o WebView pelo adb.
Uso: python3 testes/android.py [--atualizar]"""
import base64, json, subprocess, sys, time, urllib.request, pathlib
import websocket
PK = 'com.fabricio.lagann'; OUT = pathlib.Path('resultado'); OUT.mkdir(exist_ok=True); bad = 0
def adb(*a, **k): return subprocess.run(['adb', *a], capture_output=True, text=k.get('text', True)).stdout
def shot(n): (OUT / f'{n}.png').write_bytes(adb('exec-out', 'screencap', '-p', text=False))
def ok(n, v):
    global bad
    print(('OK    ' if v is True else 'FALHA ') + n, '' if v is True else repr(v), flush=True); bad += v is not True
class Page:
    def __init__(s): s.n = 0; s.connect()
    def connect(s):
        for _ in range(60):
            try:
                pid = adb('shell', 'pidof', PK).split()[0]
                adb('forward', 'tcp:9333', f'localabstract:webview_devtools_remote_{pid}')
                l = json.load(urllib.request.urlopen('http://127.0.0.1:9333/json', timeout=5))
                p = [x for x in l if x['type'] == 'page' and 'appassets' in x['url']][0]
                s.ws = websocket.create_connection(p['webSocketDebuggerUrl'], timeout=60, suppress_origin=True); return
            except Exception as e: err = e; time.sleep(2)
        raise SystemExit(f'WebView não respondeu: {err!r}\n' + adb('logcat', '-d', '-t', '200'))
    def js(s, code):
        s.n += 1; s.ws.send(json.dumps({'id': s.n, 'method': 'Runtime.evaluate', 'params': {'expression': code, 'awaitPromise': True, 'returnByValue': True}}))
        while True:
            m = json.loads(s.ws.recv())
            if m.get('id') == s.n:
                r = m.get('result', {}); 
                if 'exceptionDetails' in r: return 'ERRO ' + json.dumps(r['exceptionDetails'])[:300]
                return r.get('result', {}).get('value')
    def until(s, code, t=60):
        end = time.time() + t
        while time.time() < end:
            try:
                v = s.js(code)
                if v and not str(v).startswith('ERRO'): return True
            except Exception: s.connect()
            time.sleep(.5)
        return s.js(code)
adb('install', '-r', 'out/Lagann-Emulator.apk'); adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'); adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); adb('logcat', '-c')
adb('shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'); p = Page()
ok('biblioteca abre', p.until("typeof games!=='undefined'&&!!document.querySelector('.empty')")); print('      ', p.js('navigator.userAgent')); time.sleep(2); shot('1-biblioteca')
if '--atualizar' in sys.argv:
    NOVA = "typeof games!=='undefined'&&fetch('motion.css').then(r=>r.text()).then(t=>!t.includes('VERSAO-DE-TESTE'))"
    ok('automática: baixa e aplica sozinha, sem tocar em nada', p.until(NOVA, 60)); time.sleep(4)
def importar():
    for rom in sys.argv[1:]:
        if rom.startswith('--'): continue
        b = base64.b64encode(open(rom, 'rb').read()).decode(); n = pathlib.Path(rom).name
        p.js("window._b=''")
        for i in range(0, len(b), 60000): p.js(f"_b+={json.dumps(b[i:i+60000])}")
        p.js(f"(async()=>{{await addRom({json.dumps(n)},b64(_b).buffer);await load();await render()}})()")
importar()
ok('importa GBA e DS', p.js('games.length') == 2); shot('2-jogos')
def rot(): return int(next((l.split('=')[1].split()[0] for l in adb('shell', 'dumpsys', 'window').splitlines() if 'mCurrentRotation=' in l or 'mRotation=' in l), '-1').replace('ROTATION_', '') or -1)
for sy, name in (('gba', 'GBA'), ('nds', 'DS')):
    p.js(f"void play(games.find(g=>g.sys=='{sy}').id,'none')"); ok(f'{name} inicia', p.until("typeof ready!=='undefined'&&ready", 90)); time.sleep(3); shot(f'3-{sy}')
    ok(f'{name} quadros avançam', p.js("(async()=>{const a=gm.getFrameNum();await sleep(1500);return gm.getFrameNum()-a>5})()"))
    sp = p.js("(async()=>{const o=[];for(const v of [1,2,3]){setSpeed(v);await sleep(1200);const a=gm.getFrameNum(),t=performance.now();await sleep(3000);o.push(Math.round((gm.getFrameNum()-a)/(performance.now()-t)*1000))}setSpeed(1);return o})()"); print('       quadros/s em 1x, 2x, 3x (emulador sem GPU):', sp)
    if sy == 'gba':
        print('       janela em foco:', [l.strip() for l in adb('shell', 'dumpsys', 'window').splitlines() if 'mCurrentFocus' in l])
        w = p.js('document.elementFromPoint(L.b.x,L.b.y)?.dataset.k'); r = p.js('[L.b.x*RDPR,L.b.y*RDPR]')
        for _ in range(3): adb('shell', 'input', 'swipe', *[str(int(v)) for v in (r[0], r[1], r[0], r[1])], '180'); time.sleep(.3)
        v = p.js('gm.getSaveFile(true)[0]'); ok('toque no botão B chega ao jogo', v in (1, 2, 3, 4) or [v, w, r])
        ok('começa em pé', p.js('innerHeight>innerWidth')); adb('emu', 'rotate')
        ok('gira com o celular, mesmo com rotação bloqueada', p.until('innerWidth>innerHeight', 15)); time.sleep(1.5); shot('4-deitado')
        for _ in range(3): adb('emu', 'rotate'); time.sleep(1)
        ok('volta a ficar em pé', p.until('innerHeight>innerWidth', 15)); time.sleep(5)
    adb('shell', 'input', 'keyevent', '4'); ok(f'{name}: voltar abre o menu', p.until("document.querySelector('#menu')&&!document.querySelector('#menu').hidden", 15)); time.sleep(1); shot(f'5-menu-{sy}')
    adb('shell', 'input', 'keyevent', '4'); ok(f'{name}: voltar de novo sai', p.until("typeof games!=='undefined'&&games.length===2", 30))
    ok(f'{name}: retomada salva', p.until(f"DB.states(games.find(g=>g.sys=='{sy}').id).then(l=>l.some(s=>s.kind=='resume'))", 10))
p.js("void play(games.find(g=>g.sys=='gba').id,'resume')"); p.until("typeof ready!=='undefined'&&ready", 60); time.sleep(6)
adb('shell', 'input', 'keyevent', '3'); time.sleep(3); adb('shell', 'am', 'force-stop', PK); adb('shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'); p.connect()
ok('saves sobrevivem ao fechar o app à força', p.until("typeof games!=='undefined'&&games.length===2&&DB.keys('srams').then(k=>k.length>0)", 30))
# escolher um arquivo de verdade no seletor do Android: direto e passando pela cópia conferida
import re
def toque_no_texto(t):
    for tentativa in range(12):
        adb('shell', 'uiautomator', 'dump', '/sdcard/tela.xml'); x = adb('shell', 'cat', '/sdcard/tela.xml')
        m = re.search(r'text="' + re.escape(t) + r'"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)
        if m:
            a, b, c, d = map(int, m.groups()); adb('shell', 'input', 'tap', str((a + c) // 2), str((b + d) // 2)); return True
        if tentativa == 3:  # não está em Recentes: abre o menu de pastas e entra em Downloads
            r = re.search(r'content-desc="Show roots"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)
            if r:
                a, b, c, d = map(int, r.groups()); adb('shell', 'input', 'tap', str((a + c) // 2), str((b + d) // 2)); time.sleep(2); toque_no_texto('Downloads')
        time.sleep(1.5)
    return False
conteudo = bytes(range(256)) * 400
for nome in ('direto-teste.bin', 'copia-teste.bin'):
    pathlib.Path('/tmp/' + nome).write_bytes(conteudo); adb('push', '/tmp/' + nome, '/sdcard/Download/' + nome)
    adb('shell', 'am', 'broadcast', '-a', 'android.intent.action.MEDIA_SCANNER_SCAN_FILE', '-d', 'file:///sdcard/Download/' + nome); time.sleep(3)
    p.n += 1; p.ws.send(json.dumps({'id': p.n, 'method': 'Runtime.evaluate', 'params': {'userGesture': True, 'expression': "window._r=null;pick('').then(async f=>{if(!f.length)return _r='vazio';const u=new Uint8Array(await f[0].arrayBuffer());_r=[f[0].name,f[0].size,u.length,u[1000]].join()}).catch(e=>_r=String(e));1"}}))
    time.sleep(3); achou = toque_no_texto(nome); shot('6-' + nome.split('-')[0])
    p.until('window._r', 20); r = p.js('window._r')
    ok(f'seletor de arquivos: {nome} chega inteiro', r == f'{nome},{len(conteudo)},{len(conteudo)},{1000 % 256}' or [achou, r])
    if not achou: adb('shell', 'input', 'keyevent', '4'); time.sleep(2)
p.until("typeof games!=='undefined'"); p.js("void go('medalhas')"); ok('conquistas: tela abre com medalhas ganhas', p.until("document.querySelectorAll('.md').length>8&&document.querySelectorAll('.md.on').length>0", 20)); time.sleep(2); shot('7-medalhas'); p.js("void go('jogos')")
ok('base do painel carrega', p.js("PK.data().then(d=>d.sp.filter(Boolean).length)") == 386)
NOVO = "typeof games!=='undefined'&&fetch('motion.css').then(r=>r.text()).then(t=>!t.includes('VERSAO-DE-TESTE'))"
if '--atualizar' in sys.argv:
    # do zero e sem internet, para desligar a automática e provar o botão
    adb('shell', 'am', 'force-stop', PK); adb('shell', 'pm', 'clear', PK); adb('shell', 'svc', 'wifi', 'disable'); adb('shell', 'svc', 'data', 'disable'); time.sleep(4)
    adb('shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'); p.connect(); p.until("typeof games!=='undefined'&&!!document.querySelector('.empty')"); p.js('G.autoUpd=false;saveG()'); importar(); time.sleep(3)
    p.js("stab='atual';void go('ajustes')"); time.sleep(1); p.js('A.updCheck()'); ok('sem internet: avisa e não trava', p.until("U.estado==='erro'", 60)); print('       ', p.js('U.erro'))
    adb('shell', 'svc', 'wifi', 'enable'); adb('shell', 'svc', 'data', 'enable'); time.sleep(15)
    p.js("stab='atual';void go('ajustes')"); time.sleep(1); p.js('A.updCheck()'); ok('acha a atualização no GitHub', p.until("U.estado==='nova'", 60)); print('       ', p.js('JSON.stringify(U)')); shot('6-atualizacao')
    p.js('A.updGo()'); ok('baixa', p.until("U.estado==='pronta'", 90)); shot('7-pronta'); p.js('A.updNow()'); time.sleep(5); p.connect()
    ok('reinicia com a versão do GitHub', p.until("typeof games!=='undefined'&&fetch('motion.css').then(r=>r.text()).then(t=>!t.includes('VERSAO-DE-TESTE'))", 30)); ok('jogos continuam', p.until('games.length===2', 10))
    p.js('A.updCheck()'); ok('fica em dia', p.until("U.estado==='atual'", 60)); shot('8-em-dia')
    adb('shell', 'am', 'force-stop', PK); adb('shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'); p.connect(); ok('continua atualizado depois de reabrir', p.until("typeof games!=='undefined'&&fetch('motion.css').then(r=>r.text()).then(t=>!t.includes('VERSAO-DE-TESTE'))", 30))
cr = [l for l in adb('logcat', '-d').splitlines() if 'FATAL EXCEPTION' in l or ('chromium' in l and 'Uncaught' in l)]; ok('sem travamentos', not cr or cr[:5])
print('RESULTADO:', 'tudo certo' if not bad else f'{bad} falha(s)'); sys.exit(bool(bad))
