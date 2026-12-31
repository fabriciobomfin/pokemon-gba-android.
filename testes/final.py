import asyncio,sys,base64
exec(open('ds.py').read().split('async def main')[0].replace('8125','8127').replace('/home/claude/lagann/www',sys.argv[1]+'/assets/www'))
MOCK="""window.CALLS=[];let buf=[];window.LagannNative=new Proxy({},{get:(t,k)=>(...a)=>{if(k==='fileBegin'){buf=[];return true}if(k==='fileChunk'){buf.push(atob(a[0]));return true}if(k==='fileEnd'){window.FILE={name:a[0],data:buf.join('')};return}CALLS.push(k+':'+a.join());return k==='battery'?77:k==='info'?'mock':undefined}})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    ctx=await b.new_context(viewport={'width':392,'height':872},device_scale_factor=2.75,has_touch=True,is_mobile=True);await ctx.add_init_script(MOCK);g=await ctx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
    ok=lambda n,v:print(('OK  ' if v is True else 'FALHA ')+n,'' if v is True else v)
    async def ch(js,f):
      async with g.expect_file_chooser() as fc: await g.evaluate(f"void {js}")
      await (await fc.value).set_files(f)
    rdy=lambda:g.wait_for_function("typeof ready!=='undefined'&&ready",timeout=30000)
    await g.goto('http://127.0.0.1:8127/');await g.wait_for_timeout(300)
    open('/tmp/ruim.gba','wb').write(b'xx');await ch('importRoms()',['Teste GBA (BR).gba','Teste DS.nds','/tmp/ruim.gba']);await g.wait_for_timeout(1000);ok('recusa ROM invalida',await g.evaluate("games.length==2&&$('#toast').textContent.includes('ruim.gba')"))
    # .sav de fora
    open('/tmp/fora.sav','wb').write(bytes([7])+b'\xff'*32767)
    await ch("importSram(games.find(g=>g.sys=='gba'))",'/tmp/fora.sav');await g.wait_for_selector('.dlg [data-y]');await g.click('.dlg [data-y]');await g.wait_for_timeout(300)
    # ZIP de outra versao
    import zipfile
    with zipfile.ZipFile('/tmp/velho.zip','w') as z:z.writestr('saves/Teste GBA (BR).srm',bytes([9])+b'\xff'*32767);z.writestr('config.json','{}')
    await g.click('article:has-text("Teste GBA") .cv');await rdy();await g.wait_for_timeout(600);ok('.sav externo carregado (7)',await g.evaluate("gm.getSaveFile(true)[0]==7"))
    ok('ponte: tela cheia/orientacao/tela ligada',await g.evaluate("CALLS.includes('setImmersive:true')&&CALLS.includes('setOrientation:auto')&&CALLS.includes('keepOn:true')"))
    for fx in('hq','crt','scan','lcd'):
      await g.evaluate(f"C.fx='{fx}';change('fx')");await g.wait_for_timeout(400);await g.screenshot(path=f'/home/claude/f/fx_{fx}.png',clip={'x':0,'y':0,'width':392,'height':262})
    f0=await g.evaluate("gm.getFrameNum()");await g.wait_for_timeout(400);ok('roda com filtros',await g.evaluate(f"gm.getFrameNum()>{f0}"))
    await g.evaluate("C.fx='none';change('fx');C.rewind=true;saveC()");await g.wait_for_timeout(5200)
    await g.evaluate("lagannPause()");await g.wait_for_timeout(900);n=await g.evaluate("gm.getFrameNum()");await g.wait_for_timeout(300);ok('segundo plano pausa e grava',await g.evaluate(f"paused&&gm.getFrameNum()=={n}&&DB.states(GID).then(l=>l.some(s=>s.kind=='resume'))"))
    await g.evaluate("lagannResume()");await g.wait_for_timeout(300);ok('volta sozinho',await g.evaluate("!paused"))
    await g.evaluate("setTimeout(leave,0)&&0");await g.wait_for_selector('.hero');await g.wait_for_timeout(200);await g.click('.hero [data-a=retomar]');await rdy();await g.wait_for_timeout(500)
    await g.evaluate("gm.simulateInput(0,7,1)");await g.wait_for_timeout(1200);await g.evaluate("gm.simulateInput(0,7,0)")
    X="""(async()=>{const u=await gm.screenshot(),b=await createImageBitmap(new Blob([u])),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,b.width,b.height).data;for(let i=20*b.width;i<b.width*b.height;i++)if(d[i*4]>240&&d[i*4+1]>240&&d[i*4+2]>240)return i%b.width;return -1})()"""
    a=await g.evaluate(X);await g.evaluate("rewind(true)");await g.wait_for_timeout(700);await g.evaluate("rewind(false)");await g.wait_for_timeout(200);c=await g.evaluate(X);ok('voltar no tempo',c<a or (a,c))
    await g.evaluate("setTimeout(leave,0)&&0");await g.wait_for_selector('.hero');await g.wait_for_timeout(300)
    await ch('restoreBackup()','/tmp/velho.zip');await g.wait_for_selector('.dlg [data-y]');ok('casou save antigo pelo nome',await g.evaluate("$('.dlg select').value.startsWith('gba')"));await g.click('.dlg [data-y]');await g.wait_for_timeout(400);ok('save do backup antigo (9)',await g.evaluate("DB.get('srams',games.find(g=>g.sys=='gba').id).then(s=>s.data[0]==9)"))
    await g.evaluate("exportBackup()");await g.wait_for_timeout(500);ok('exporta pela ponte Android',await g.evaluate("FILE.name.endsWith('.zip')&&FILE.data.startsWith('PK')&&!!fflate.unzipSync(Uint8Array.from(FILE.data,c=>c.charCodeAt(0)))['manifest.json']"))
    # muda de tema em todas e procura erro
    ok('28 temas',await g.evaluate("THEMES.length==28&&THEMES.every(t=>{G.theme=t.id;applyTheme();return CSS.supports('background',bodyBG(t))})"))
    print('erros de pagina:',[e for e in errs if 'fetch' not in e]);await b.close()
asyncio.run(main())
