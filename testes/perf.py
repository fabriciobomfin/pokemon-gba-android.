import asyncio,sys
P=sys.argv[2]
exec(open('ds.py').read().split('async def main')[0].replace('8125',P).replace('/home/claude/lagann/www',sys.argv[1]+'/assets/www'))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    for rom in('Teste GBA (BR).gba','Teste DS.nds'):
      ctx=await b.new_context(viewport={'width':392,'height':872},device_scale_factor=2.75,has_touch=True,is_mobile=True);g=await ctx.new_page();await g.goto(f'http://127.0.0.1:{P}/');await g.wait_for_timeout(300)
      async with g.expect_file_chooser() as fc: await g.click('.empty [data-a=importar]')
      await (await fc.value).set_files([rom]);await g.wait_for_timeout(900);c=await ctx.new_cdp_session(g);await c.send('Emulation.setCPUThrottlingRate',{'rate':4})
      id=await g.evaluate("games[0].id");await g.goto(f'http://127.0.0.1:{P}/play.html?g={id}&s=none');await g.wait_for_function("typeof ready!=='undefined'&&ready",timeout=60000)
      t=await g.evaluate("performance.now()");await g.wait_for_timeout(1500);out=[]
      for v in(1,2,3,0):
        await g.evaluate(f"setSpeed({v})");await g.wait_for_timeout(900);out.append(round(await g.evaluate("(async()=>{const a=gm.getFrameNum(),t=performance.now();await sleep(3000);return (gm.getFrameNum()-a)/(performance.now()-t)*1000})()")))
      print(rom[:9],'abre em',round(t),'ms | 1x 2x 3x max:',out,'canvas',await g.evaluate("[E.canvas.width,E.canvas.height]"));await ctx.close()
    await b.close()
asyncio.run(main())
