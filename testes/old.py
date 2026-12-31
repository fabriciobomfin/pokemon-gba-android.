import asyncio,sys,json,base64,hashlib,zipfile
exec(open('ds.py').read().split('async def main')[0].replace('8125','8146'))
MOCK=open('final.py').read().split('MOCK="""')[1].split('"""')[0].replace("k==='info'?'mock':undefined","k==='info'?'mock':k==='updateCheck'?setTimeout(()=>lagannUpdate({estado:window.NEXT||'atual',versao:'7.0.1',arquivos:2,bytes:52000,novidades:['Exemplo']}),200):undefined")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader']);ctx=await b.new_context(viewport={'width':392,'height':872},device_scale_factor=2,has_touch=True,is_mobile=True);await ctx.add_init_script(MOCK);g=await ctx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    ok=lambda n,v:print(('OK  ' if v is True else 'FALHA ')+n,'' if v is True else v)
    await g.goto('http://127.0.0.1:8146/');await g.wait_for_timeout(300)
    async with g.expect_file_chooser() as fc: await g.click('.empty [data-a=importar]')
    await (await fc.value).set_files(['Teste GBA (BR).gba']);await g.wait_for_timeout(900);await g.click('.g .cvb');await g.wait_for_function("typeof ready!=='undefined'&&ready");await g.wait_for_timeout(500)
    st=await g.evaluate("(()=>{const u=gm.getState();let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)})()");await g.evaluate("void setTimeout(leave,0)");await g.wait_for_selector('.g');await g.wait_for_timeout(500)
    h=hashlib.sha256(open('Teste GBA (BR).gba','rb').read()).hexdigest();other='f'*64
    cov='data:image/jpeg;base64,'+base64.b64encode(open('/tmp/capa.jpg','rb').read()).decode()
    sav=base64.b64encode(bytes([12])+b'\xff'*32767).decode()
    man={'format':'fire-game-full','version':1,'count':2,'settings':{'preferences':{'meta:'+h:json.dumps({'name':'PK EMR.gba','notes':'Teste 2','cover':cov,'sessions':60,'seconds':16020})},'catalog':{h:{'name':'PK EMR.gba','system':'gba'},other:{'name':'Outro','system':'nds'}}}}
    with zipfile.ZipFile('/tmp/antigo.zip','w',zipfile.ZIP_DEFLATED) as z:
      z.writestr('manifest.json',json.dumps(man));z.writestr('cartridges.json',json.dumps({h:{'mGBA/rom.srm':sav}}))
      for i in range(2):z.writestr(f'point-{i}.json',json.dumps({'game':h,'time':1766000000000+i,'bytes':st,'name':'Antes do ginásio' if i else '','picture':cov}))
    async with g.expect_file_chooser() as fc: await g.evaluate("void restoreBackup()")
    await (await fc.value).set_files('/tmp/antigo.zip');await g.wait_for_selector('.dlg [data-y]');await g.click('.dlg [data-y]');await g.wait_for_timeout(1500)
    ok('jogo, notas, sessoes, tempo',await g.evaluate("(()=>{const x=games[0];return x.name=='PK EMR'&&x.notes=='Teste 2'&&x.sessions==60&&x.time>=16020&&!!covers[x.id]})()"));ok('save do cartucho',await g.evaluate("DB.get('srams',games[0].id).then(s=>s.data[0]==12)"));ok('pontos antigos',await g.evaluate("DB.states(games[0].id).then(l=>l.filter(s=>s.kind=='quick'&&s.at<1767000000000).length==2&&l.some(s=>s.label=='Antes do ginásio'&&s.thumb))"))
    sid=await g.evaluate("DB.states(games[0].id).then(l=>l.find(s=>s.label=='Antes do ginásio').id)");await g.evaluate(f"void play(games[0].id,{sid})");await g.wait_for_function("typeof ready!=='undefined'&&ready");await g.wait_for_timeout(600);ok('ponto antigo carrega no jogo',await g.evaluate("$('#toast').textContent=='Save restaurado.'"));await g.evaluate("void setTimeout(leave,0)");await g.wait_for_selector('.g');await g.wait_for_timeout(400)
    await g.evaluate("G.autoUpd=false;window.NEXT='nova';stab='atual';void go('ajustes')");await g.wait_for_timeout(400);await g.click('[data-a=updCheck]');await g.wait_for_timeout(500);ok('mostra a atualizacao',await g.locator('[data-a=updGo]').count()==1);await g.screenshot(path='/home/claude/f/n_upd.png');await g.click('[data-a=updGo]');await g.evaluate("lagannUpdate({estado:'baixando',feito:1,total:2})");await g.wait_for_timeout(300);await g.evaluate("lagannUpdate({estado:'pronta'})");await g.click('#nav [data-k=jogos]');await g.wait_for_timeout(700);ok('aviso na biblioteca',await g.locator('.upd [data-a=updNow]').count()==1);await g.screenshot(path='/home/claude/f/n_upd2.png')
    print('erros',errs);await b.close()
asyncio.run(main())
