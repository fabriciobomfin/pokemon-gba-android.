import asyncio,sys
exec(open('ds.py').read().split('async def main')[0].replace('8125','8151'))
MOCK=open('final.py').read().split('MOCK="""')[1].split('"""')[0]
O='/home/claude/f/r_'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    ctx=await b.new_context(viewport={'width':800,'height':360},device_scale_factor=2,has_touch=True,is_mobile=True);await ctx.add_init_script(MOCK);g=await ctx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'load resource' not in m.text else None)
    ok=lambda n,v:print(('OK  ' if v is True else 'FALHA ')+n,'' if v is True else v);S=lambda n:g.screenshot(path=O+n+'.png')
    await g.goto('http://127.0.0.1:8151/');await g.wait_for_timeout(500);await S('intro');await g.wait_for_timeout(1400)
    async with g.expect_file_chooser() as fc: await g.click('.empty [data-a=importar]')
    await (await fc.value).set_files(['Teste GBA (BR).gba','Teste DS.nds']);await g.wait_for_timeout(900)
    await g.evaluate("G.theme='champagne';saveG();applyTheme();void play(games.find(x=>x.sys=='gba').id,'none')");await g.wait_for_function("typeof ready!=='undefined'&&ready");await g.wait_for_timeout(1000)
    await g.evaluate("C.batt=C.clock=C.fps=true;saveC();readBatt();draw()");await g.wait_for_timeout(1300);ok('placar',await g.evaluate("$('#hud').textContent.includes('77%')&&$('#hud').textContent.includes('FPS')"));ok('imagem na altura inteira',await g.evaluate("Math.abs(screenRect().h-innerHeight)<1"))
    for d in('disco','cruz','arcade','vidro','retro','mini','neon','setas'):
      await g.evaluate(f"C.design='{d}';draw();ptr.set(9,{{keys:['right','a']}});sync()");await g.wait_for_timeout(420);await S('d_'+d);await g.evaluate("ptr.clear();sync()")
    c=await ctx.new_cdp_session(g)
    async def tch(t,pts):await c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    async def drag(a,q,n=8):
      await tch('touchStart',[a])
      for i in range(1,n+1):await tch('touchMove',[(a[0]+(q[0]-a[0])*i/n,a[1]+(q[1]-a[1])*i/n)])
      await tch('touchEnd',[]);await g.wait_for_timeout(120)
    await g.evaluate("C.design='cruz';saveC();draw();openMenu()");await g.wait_for_timeout(900);await S('m_partida');await g.click('#menu [data-v=imagem]');await g.wait_for_timeout(700);await S('m_img');await g.evaluate("$('.mp').scrollTop=250");await g.wait_for_timeout(200);await S('m_img2');await g.click('#menu [data-v=controles]');await g.wait_for_timeout(700);await S('m_ctl')
    await g.click('[data-design=arcade]');ok('design pela galeria',await g.evaluate("C.design=='arcade'"));await g.click('[data-m=editar]');await g.wait_for_timeout(500);await S('ed')
    h=await g.locator('.eh b').bounding_box();p0=await g.evaluate("[$('#edit').offsetLeft,$('#edit').offsetTop]");await drag((h['x']+20,h['y']+10),(h['x']-130,h['y']+10+20));p1=await g.evaluate("[$('#edit').offsetLeft,$('#edit').offsetTop]");ok('painel arrasta',abs(p1[0]-p0[0]+150)<3 or [p0,p1])
    a=await g.evaluate("[L.a.x,L.a.y]");await drag(a,(a[0]-60,a[1]-37));n=await g.evaluate("[L.a.x,L.a.y]");ok('botao move',abs(n[0]-a[0]+60)<9 and abs(n[1]-a[1]+37)<9);await g.click('[data-e=undo]');ok('desfazer',await g.evaluate(f"Math.abs(L.a.x-{a[0]})<1"))
    hu=await g.evaluate("[L.hud.x,L.hud.y]");await drag((hu[0]+60,hu[1]),(hu[0]+200,hu[1]-20));ok('placar move',await g.evaluate(f"Math.abs(L.hud.x-{hu[0]+140})<9"));await g.select_option('#edit select','b');await g.evaluate("$('#es').value=165;$('#es').dispatchEvent(new Event('input',{bubbles:true}))");ok('tamanho',await g.evaluate("C.layout.land.b.s==1.65&&$('#ev').textContent=='165%'"));await S('ed2');await g.click('[data-e=reset]');await g.click('[data-e=ok]');await g.wait_for_timeout(300)
    await g.click('#menu [data-m=fechar] >> nth=0');await g.wait_for_timeout(500)
    for f in('lcd','crt','mono','quente','fria','suave','nitidez','hq','vivida','gb','sepia','cinema','scan'):
      await g.evaluate(f"M.fx('{f}')");await g.wait_for_timeout(450);r=await g.evaluate("screenRect()");await g.screenshot(path=O+'f_'+f+'.png',clip={'x':r['x'],'y':0,'width':r['w'],'height':r['h']})
    f0=await g.evaluate("gm.getFrameNum()");await g.wait_for_timeout(300);ok('roda apos filtros',await g.evaluate(f"gm.getFrameNum()>{f0}"));await g.evaluate("M.fx('none')")
    for f in('int','folga','zoom','fill','full'):
      await g.evaluate(f"C.fit='{f}';draw()");await g.wait_for_timeout(200);await S('fit_'+f)
    await g.evaluate("quickSave()");await g.wait_for_timeout(200);await S('fly');await g.evaluate("pause()");await g.wait_for_timeout(900);await S('pausa');ok('pausa visivel',await g.evaluate("!$('#idle').hidden&&$('#hud').textContent.includes('Pausado')"));bb=await g.evaluate("(r=>[r.x+r.width/2,r.y+r.height/2])($('#idle button').getBoundingClientRect())");await g.touchscreen.tap(*bb);await g.wait_for_timeout(200);ok('continua pelo botao',await g.evaluate("!paused"))
    await g.set_viewport_size({'width':392,'height':872});await g.wait_for_timeout(600);await S('pe');await g.evaluate("openMenu()");await g.wait_for_timeout(700);await g.click('#menu [data-v=imagem]');await g.wait_for_timeout(600);await S('pe_img');await g.click('#menu [data-v=controles]');await g.wait_for_timeout(600);await S('pe_ctl');await g.click('[data-m=editar]');await g.wait_for_timeout(500);await S('pe_ed');await g.click('[data-e=ok]')
    await g.evaluate("void setTimeout(leave,0)");await g.wait_for_selector('.hero');await g.wait_for_timeout(500);await g.click('#nav [data-k=ajustes]');await g.wait_for_timeout(900);await S('aj')
    await c.detach();c=await ctx.new_cdp_session(g);await c.send('Emulation.setCPUThrottlingRate',{'rate':4})
    J="""(async(k)=>{let l=performance.now(),m=0,on=true,big=0;const f=t=>{const n=performance.now();const d=n-l;l=n;if(d>m)m=d;if(d>50)big+=d-16;if(on)requestAnimationFrame(f)};requestAnimationFrame(f);const s=performance.now();await A.tema({k});const e=performance.now()-s;on=false;return 'maior pausa '+Math.round(m)+' ms, travado '+Math.round(big)+' ms, total '+Math.round(e)+' ms'})"""
    for t in('aurora','violeta','neon'): print('  tema',t,await g.evaluate(J+f"('{t}')"))
    await c.send('Emulation.setCPUThrottlingRate',{'rate':1});await g.evaluate("lastTap=[200,600];void A.tema({k:'aurora'})");await g.wait_for_timeout(210);await S('wipe1');await g.wait_for_timeout(260);await S('wipe2');await g.wait_for_timeout(1500);await S('aurora');ok('tema aplicado',await g.evaluate("CUR=='aurora'&&!$('.wipe')&&$('.thm .on').dataset.k=='aurora'"))
    await g.evaluate("for(const k of ['lua','brasa','jade'])A.tema({k})");await g.wait_for_timeout(1800);ok('toques rapidos: fica o ultimo',await g.evaluate("CUR=='jade'&&!$('.wipe')"))
    await g.click('[data-a=stab][data-k=pers]');await g.wait_for_timeout(600);await g.evaluate("scrollTo(0,520)");await g.wait_for_timeout(500);await S('pers');ok('largura',await g.evaluate("document.documentElement.scrollWidth<=392"))
    print('erros',[e for e in errs if 'fetch' not in e]);await b.close()
asyncio.run(main())
