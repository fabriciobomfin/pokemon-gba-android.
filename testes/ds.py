import asyncio
from playwright.async_api import async_playwright
import threading,http.server,functools
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8125),functools.partial(H,directory='/home/claude/lagann/www'));threading.Thread(target=srv.serve_forever,daemon=True).start()
PX="""(async()=>{const u=await gm.screenshot(),b=await createImageBitmap(new Blob([u])),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,b.width,b.height).data;let n=0,l=[];for(let i=192*b.width;i<b.width*b.height;i++)if(d[i*4]>200&&d[i*4+1]>200&&d[i*4+2]<90){n++;if(l.length<2||n%40==0)l.push(i%b.width+','+((i/b.width|0)-192))}return n+' '+l.slice(0,12).join(' ')})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader'])
    for ptype in('touch','mouse'):
      ctx=await b.new_context(viewport={'width':360,'height':800},device_scale_factor=3,has_touch=True,is_mobile=True);g=await ctx.new_page()
      await g.goto('http://127.0.0.1:8125/');await g.wait_for_timeout(300)
      async with g.expect_file_chooser() as fc: await g.click('.empty [data-a=importar]')
      await (await fc.value).set_files(['Teste DS.nds']);await g.wait_for_timeout(700);await g.click('.g .cv');await g.wait_for_function("typeof ready!=='undefined'&&ready");await g.wait_for_timeout(500)
      await g.evaluate(f"gm.setVariable('desmume_pointer_type','{ptype}')")
      print(ptype,'canvas',await g.evaluate("[E.canvas.width,E.canvas.height,E.canvas.clientWidth]"),'alvo',await g.evaluate("(()=>{const r=screenRect();const e=document.elementFromPoint(r.x+r.w/2,r.y+r.h*.75);return e.tagName+'.'+e.className})()"))
      r=await g.evaluate("screenRect()");c=await ctx.new_cdp_session(g)
      async def ev(t,pts):await c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':pts})
      P=lambda fx,fy:[{'x':r['x']+r['w']*fx,'y':r['y']+r['h']*(.5+fy/2)}]
      print(' antes',await g.evaluate(PX))
      await ev('touchStart',P(.25,.25));await g.wait_for_timeout(300);print(' toque 64,48:',await g.evaluate(PX))
      for i in range(10): await ev('touchMove',P(.25+.05*i,.25+.05*i));await g.wait_for_timeout(40)
      await ev('touchEnd',[]);await g.wait_for_timeout(200);print(' arraste:',await g.evaluate(PX))
      await ctx.close()
    await b.close()
asyncio.run(main())
