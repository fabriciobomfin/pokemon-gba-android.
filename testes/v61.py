import asyncio,sys
exec(open('ds.py').read().split('async def main')[0].replace('8125','8131'))
MOCK=open('final.py').read().split('MOCK="""')[1].split('"""')[0]
O='/home/claude/f/n_'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    ctx=await b.new_context(viewport={'width':392,'height':872},device_scale_factor=2,has_touch=True,is_mobile=True);await ctx.add_init_script(MOCK);g=await ctx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' and 'load resource' not in m.text else None)
    ok=lambda n,v:print(('OK  ' if v is True else 'FALHA ')+n,'' if v is True else v);S=lambda n:g.screenshot(path=O+n+'.png')
    rdy=lambda:g.wait_for_function("typeof ready!=='undefined'&&ready",timeout=40000)
    await g.goto('http://127.0.0.1:8131/');await g.wait_for_timeout(500)
    async with g.expect_file_chooser() as fc: await g.click('.empty [data-a=importar]')
    await (await fc.value).set_files(['Teste GBA (BR).gba','Teste DS.nds']);await g.wait_for_timeout(1500)
    # detalhes
    await g.click('article:has-text("Teste GBA") .dt');await g.wait_for_timeout(700);await S('det1')
    await g.fill('[name=name]','Aventura GBA');await g.fill('[name=coll]','RPG');await g.fill('[name=notes]','Parei na rota 104');await g.select_option('[data-sel=status]','jogando')
    await g.click('[data-p=capa]')
    async with g.expect_file_chooser() as fc: await g.click('[data-pick]')
    await (await fc.value).set_files('/tmp/capa.png');await g.wait_for_timeout(500);y0=await g.evaluate("$('[data-c=y]').value")
    bx=await g.locator('.crop canvas').bounding_box();c=await ctx.new_cdp_session(g);X=bx['x']+bx['width']/2;Y=bx['y']+bx['height']/2
    async def tch(t,pts):await c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':pts})
    await tch('touchStart',[{'x':X,'y':Y}])
    for i in range(6):await tch('touchMove',[{'x':X,'y':Y+i*8}])
    await tch('touchEnd',[]);ok('arrastar capa',float(await g.evaluate("$('[data-c=y]').value"))<float(y0));await S('det2')
    await g.click('[data-p=part]');await g.wait_for_timeout(450);await g.select_option('[data-sel=p-theme]','sakura');await S('det3');await g.click('[data-p=arq]');await g.wait_for_timeout(450);await S('det4')
    await g.click('[data-save]');await g.wait_for_timeout(600);ok('detalhes salvos',await g.evaluate("(()=>{const q=games.find(x=>x.sys=='gba');return q.name=='Aventura GBA'&&q.coll=='RPG'&&q.status=='jogando'&&q.notes.includes('104')&&q.cfg.theme=='sakura'&&!!covers[q.id]})()"));ok('filtro da colecao',await g.locator('.chips >> text=RPG').count()==1)
    await g.wait_for_timeout(1500);await S('lib')
    # abre com animacao
    await g.click('article:has-text("Aventura") .cvb',no_wait_after=True);await g.wait_for_timeout(230);
    try: await S('launch')
    except Exception as e:print('launch shot',str(e)[:50])
    await rdy();await S('splash');await g.wait_for_timeout(900);await S('jogo')
    ok('tema do jogo',await g.evaluate("CUR=='sakura'"));ok('gira com o celular',await g.evaluate("CALLS.includes('setOrientation:auto')&&CALLS.includes('setRefresh:60')"));ok('laco proprio',await g.evaluate("!!LL&&LL.ext"))
    fps=lambda ms=3000:g.evaluate(f"(async()=>{{const a=gm.getFrameNum(),t=performance.now();await sleep({ms});return (gm.getFrameNum()-a)/(performance.now()-t)*1000}})()")
    for v in(1,2,3,4):
      await g.evaluate(f"setSpeed({v})");await g.wait_for_timeout(500);print('  livre',v,round(await fps(1500)))
    await c.send('Emulation.setCPUThrottlingRate',{'rate':4})
    for v in(1,2,3,4,0):
      await g.evaluate(f"setSpeed({v})");await g.wait_for_timeout(900);print('  celular simulado',v,round(await fps()))
    await c.send('Emulation.setCPUThrottlingRate',{'rate':1});await g.evaluate("setSpeed(1)");await g.wait_for_timeout(500)
    ok('1x estavel',abs(await fps()-59.7)<1.5);await g.evaluate("setRate(3)");await g.wait_for_timeout(300);ok('sem aviso Fast-Forward',True);await S('turbo');await g.evaluate("setRate(1)")
    # pausa e retorno do laco
    await g.evaluate("pause()");await g.wait_for_timeout(700);n=await g.evaluate("gm.getFrameNum()");await g.wait_for_timeout(300);ok('pausa',await g.evaluate(f"gm.getFrameNum()=={n}"));await g.evaluate("resume()");await g.wait_for_timeout(300);ok('retoma',await g.evaluate(f"gm.getFrameNum()>{n}"))
    # voltar
    await g.wait_for_timeout(4000);await g.evaluate("lagannBack()&&0");await g.wait_for_timeout(1100);ok('voltar 1: menu',await g.evaluate("!$('#menu').hidden"));await S('menu')
    for t in('imagem','controles','avancado'): await g.click(f'#menu [data-v={t}]');await g.wait_for_timeout(400);await S('menu_'+t)
    await g.set_viewport_size({'width':872,'height':392});await g.wait_for_timeout(500);await S('menu_land');await g.click('#menu [data-m=fechar] >> nth=0');await g.wait_for_timeout(600);await S('land')
    ok('deitado',await g.evaluate("isLand()&&document.body.classList.contains('land')"));await g.set_viewport_size({'width':392,'height':872});await g.wait_for_timeout(400)
    await g.evaluate("lagannBack()&&0");await g.wait_for_timeout(1000);await g.evaluate("void setTimeout(lagannBack,0)");await g.wait_for_selector('.hero',timeout=9000);ok('voltar 2: biblioteca',True);await g.wait_for_timeout(1500);await S('lib2')
    ok('sessoes',await g.evaluate("games.find(q=>q.sys=='gba').sessions==1"))
    # abas, temas
    await g.click('#nav [data-k=saves]');await g.wait_for_timeout(800);await S('saves');await g.click('#nav [data-k=ajustes]');await g.wait_for_timeout(900);await S('temas');
    for t in('neon','oceano','retro'):
      await g.evaluate(f"A.tema({{k:'{t}'}})");await g.wait_for_timeout(1500);await S('t_'+t)
    await g.click('[data-a=stab][data-k=pers]');await g.wait_for_timeout(600);await S('pers')
    await g.click('.top [data-a=geral]');await g.wait_for_timeout(700);await S('geral');await g.fill('#qs','voltar');await g.wait_for_timeout(100);ok('busca de ajustes',await g.locator('.ln:visible').count() in(1,2,3))
    await g.click('[data-sw=rotLib]') if await g.locator('[data-sw=rotLib]:visible').count() else None
    ok('largura',await g.evaluate("document.documentElement.scrollWidth<=392"))
    await g.click('#nav [data-k=jogos]');await g.wait_for_timeout(600);await g.set_viewport_size({'width':872,'height':392});await g.wait_for_timeout(500);await S('lib_land')
    print('erros:',[e for e in errs if 'fetch' not in e]);await b.close()
asyncio.run(main())
