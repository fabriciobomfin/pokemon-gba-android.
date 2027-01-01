import asyncio,sys
exec(open('ds.py').read().split('async def main')[0].replace('8125',sys.argv[1]).replace('/home/claude/lagann/www','/home/claude/lagann/app/src/main/assets/www'))
MOCK=open('final.py').read().split('MOCK="""')[1].split('"""')[0].replace("k==='info'?'mock':undefined","k==='info'?'mock':k==='updateInfo'?'{\"apk\":'+(window.APKV||710)+'}':undefined")
O='/home/claude/f/c_'
GAPS="""(async(f,ms)=>{let l=performance.now(),on=true;const g=[];const q=()=>{const n=performance.now();g.push(n-l);l=n;if(on)requestAnimationFrame(q)};requestAnimationFrame(q);f();await new Promise(r=>setTimeout(r,ms));on=false;return [Math.round(Math.max(...g)),g.filter(x=>x>34).length,g.length]})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader'])
    ctx=await b.new_context(viewport={'width':392,'height':872},device_scale_factor=2,has_touch=True,is_mobile=True);await ctx.add_init_script(MOCK);g=await ctx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' and 'load resource' not in m.text else None)
    ok=lambda n,v:print(('OK  ' if v is True else 'FALHA ')+n,'' if v is True else v)
    await g.goto(f'http://127.0.0.1:{sys.argv[1]}/');await g.wait_for_timeout(2600);await g.screenshot(path=O+'vazia.png');ok('abertura some',await g.evaluate("!$('.intro')&&document.body.className.indexOf('hold')<0"));ok('titulo',await g.title()=='Multi Emulator')
    async with g.expect_file_chooser() as fc: await g.click('.empty [data-a=importar]')
    await (await fc.value).set_files(['Teste GBA (BR).gba','Teste DS.nds']);await g.wait_for_timeout(1200)
    await g.evaluate("""(async()=>{const B=(await DB.get('games',games[0].id))||games[0];const n=['Esmeralda','Aventura no Gelo','Corrida Turbo','Zona Lunar','Metal Azul','Quebra Cabeças','Ilha Perdida','Dragão Rubi','Heróis do Sul'];for(let i=0;i<n.length;i++)await DB.put('games',{...B,id:'x'+i,name:n[i],sys:i%3?'gba':'nds',fav:i%4==0,added:Date.now()-i*1e6,last:i<4?Date.now()-i*9e6:0})})()""") 
    await g.evaluate("load().then(()=>render())");await g.wait_for_timeout(1500);ok('11 jogos',await g.evaluate("games.length")==11)
    await g.screenshot(path=O+'lib.png');c=await ctx.new_cdp_session(g)
    # quadros da abertura, com a animação congelada em tempos exatos
    fr=[]
    async def cast():
      c.on('Page.screencastFrame',lambda e:(fr.append((e['metadata']['timestamp'],e['data'])),asyncio.ensure_future(c.send('Page.screencastFrameAck',{'sessionId':e['sessionId']}))))
      await c.send('Page.startScreencast',{'format':'jpeg','quality':80,'maxWidth':392,'maxHeight':872})
    await g.evaluate("sessionStorage.clear()");await cast();await g.reload();await g.wait_for_timeout(3200);n0=len(fr);await g.click('.chips [data-k=gba]');await g.wait_for_timeout(800);n1=len(fr);await g.click('[data-a=visao]');await g.wait_for_timeout(800);n2=len(fr);await c.send('Page.stopScreencast')
    import base64,io;from PIL import Image
    def sheet(l,name,k):
      l=[l[round(i*(len(l)-1)/(k-1))] for i in range(k)] if len(l)>k else l;im=[Image.open(io.BytesIO(base64.b64decode(d))).convert('RGB') for _,d in l];im=[i.resize((257,572)) for i in im];C=Image.new('RGB',(7*262,-(-len(im)//7)*577),(90,90,90));[C.paste(i,(j%7*262,j//7*577)) for j,i in enumerate(im)];C.save('/home/claude/f/'+name)
    t0=fr[0][0];sheet([x for x in fr[:n0] if x[0]-t0<2.9],'i1.png',21);sheet(fr[n0:n1],'i2.png',7);sheet(fr[n1:n2],'i3.png',7)
    ok('lista',await g.evaluate("$('.games').classList.contains('list')&&$$('.g').length==games.filter(x=>x.sys=='gba').length"));await g.evaluate("$('.chips').scrollLeft=0");await g.click('.chips [data-k=all]');await g.click('[data-a=visao]');await g.wait_for_timeout(900);ok('sem sobras',await g.evaluate("$$('#lib>.cv').length==0&&!$('.flip')&&$$('.g').length==11"))
    await g.select_option('[data-sel=sort]','name');await g.wait_for_timeout(700);ok('ordena',await g.evaluate("$('.g h3').textContent=='Aventura no Gelo'"));await g.fill('#q','dra');await g.wait_for_timeout(700);ok('busca',await g.evaluate("$$('.g').length==1&&document.activeElement.id=='q'"));await g.fill('#q','');await g.wait_for_timeout(600)
    for _ in range(3):
      await g.evaluate("for(const k of ['gba','nds','fav','all'])$(`.chips [data-k=${k}]`).click()")
    await g.wait_for_timeout(900);ok('toques rapidos',await g.evaluate("$$('.g').length==11&&$$('#lib>.cv').length==0&&$$('.chips .sel').length==1"))
    await g.evaluate("scrollTo(0,420)");await g.wait_for_timeout(500);await g.screenshot(path=O+'scr.png');ok('cabecalho fixo',await g.evaluate("Math.abs($('.top').getBoundingClientRect().top)<1&&document.body.classList.contains('scr')"));await g.evaluate("scrollTo(0,0)")
    await g.evaluate("view='ajustes';stab='atual';render()");await g.wait_for_timeout(900);ok('cartao do icone no APK antigo',await g.evaluate("!!$('.set [data-a=updApk]')"));await g.screenshot(path=O+'upd.png');await g.evaluate("window.APKV=720;render()");await g.wait_for_timeout(300);ok('sem cartao no APK novo',await g.evaluate("!$('.set [data-a=updApk]')"));await g.evaluate("go('jogos')");await g.wait_for_timeout(900)
    await g.evaluate("window.PL=1;void play(games.find(x=>x.name=='Teste GBA (BR)').id,'none')");await g.wait_for_function("typeof ready!=='undefined'&&ready",timeout=60000);await g.wait_for_timeout(600);await g.evaluate("void setTimeout(leave,0)");await g.wait_for_selector('.hero');ok('abertura nao repete',await g.evaluate("!$('.intro')"));await g.wait_for_timeout(250);await g.screenshot(path=O+'volta.png');await g.wait_for_timeout(900);ok('volta limpa',await g.evaluate("!$('.hero.ov')&&!sessionStorage.getItem('back')"))
    await g.evaluate("sessionStorage.clear()");await g.reload();await g.wait_for_timeout(350);await g.touchscreen.tap(200,700);await g.wait_for_timeout(1100);ok('toque encerra abertura sem abrir jogo',await g.evaluate("!$('.intro')&&location.pathname.indexOf('play')<0"))
    await g.evaluate("G.anim='off';saveG();sessionStorage.clear()");await g.reload();await g.wait_for_timeout(500);ok('sem animacoes: abre direto',await g.evaluate("!$('.intro')&&!document.body.classList.contains('hold')&&$$('.g').length==11"));await g.evaluate("G.anim='full';saveG()");await g.reload();await g.wait_for_timeout(1500)
    await c.send('Emulation.setCPUThrottlingRate',{'rate':4})
    for n,f in(('filtro',"()=>$('.chips [data-k=gba]').click()"),('grade/lista',"()=>$('[data-a=visao]').click()"),('rolagem',"()=>scrollTo({top:600,behavior:'smooth'})")):print('  4x mais lento:',n,'[maior pausa ms, quadros >34ms, total]',await g.evaluate(f"{GAPS}({f},900)"))
    ok('largura',await g.evaluate("document.documentElement.scrollWidth<=392"));print('erros',errs);await b.close()
asyncio.run(main())
