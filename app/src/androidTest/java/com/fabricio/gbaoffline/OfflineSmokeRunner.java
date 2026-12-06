package com.fabricio.gbaoffline;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileInputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Tests a homebrew that writes cartridge SRAM on A and shows green after a cold boot. */
public class OfflineSmokeRunner extends Instrumentation {
    private boolean coldBoot;
    private String phase;
    @Override public void onCreate(Bundle arguments) {
        super.onCreate(arguments);
        phase=arguments.getString("phase","");
        coldBoot = "battery-reopen".equals(phase);
        start();
    }
    private String js(MainActivity activity, String script) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        AtomicReference<String> value = new AtomicReference<>();
        runOnMainSync(() -> activity.web.evaluateJavascript(script, result -> {value.set(result); done.countDown();}));
        if (!done.await(10, TimeUnit.SECONDS)) throw new AssertionError("JavaScript timed out");
        return value.get();
    }
    private void waitJs(MainActivity activity, String script) throws Exception {
        for (int attempt=0; attempt<120; attempt++) {
            if ("true".equals(js(activity, script))) return;
            Thread.sleep(500);
        }
        throw new AssertionError("Condition timed out: " + script + " URL=" + js(activity,"location.href") + " body=" + js(activity,"document.body.innerText") + " errors=" + js(activity,"JSON.stringify(window.runtimeErrors)"));
    }
    private void capture(String name) throws Exception {
        android.graphics.Bitmap bitmap=getUiAutomation().takeScreenshot();
        if(bitmap==null)throw new AssertionError("Screenshot unavailable");
        try(java.io.ByteArrayOutputStream data=new java.io.ByteArrayOutputStream()){
            if(!bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,data))throw new AssertionError("Screenshot encoding failed");
            try(FileOutputStream out=new FileOutputStream(new File(getTargetContext().getCacheDir(),name))){out.write(data.toByteArray());out.flush();out.getFD().sync();}
        }finally{bitmap.recycle();}
    }
    private void require(boolean valid, String message) { if (!valid) throw new AssertionError(message); }
    private double measuredFps(MainActivity app, long durationMs) throws Exception {
        String coordinates=js(app,"JSON.stringify(['A','D'].map(id=>{const r=buttons[id].getBoundingClientRect();return [(r.left+r.width*(id==='D'?.8:.5))*devicePixelRatio,(r.top+r.height*.5)*devicePixelRatio]}))");
        org.json.JSONArray points=new org.json.JSONArray(new org.json.JSONArray("["+coordinates+"]").getString(0));
        int[] origin=new int[2];runOnMainSync(()->app.web.getLocationOnScreen(origin));
        js(app,"if(window.audioProbe)Object.assign(audioProbe,{sources:0,sounding:0,gaps:0,maxGapMs:0,lastEnd:0})");
        long first=Long.parseLong(js(app,"EJS_emulator.gameManager.getFrameNum()")),start=System.nanoTime();
        int index=0;
        while((System.nanoTime()-start)/1_000_000<durationMs){
            org.json.JSONArray point=points.getJSONArray(index++%2);
            float x=(float)point.getDouble(0)+origin[0],y=(float)point.getDouble(1)+origin[1];
            long down=android.os.SystemClock.uptimeMillis();
            android.view.MotionEvent press=android.view.MotionEvent.obtain(down,down,0,x,y,0);
            press.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);getUiAutomation().injectInputEvent(press,true);press.recycle();
            Thread.sleep(60);
            android.view.MotionEvent release=android.view.MotionEvent.obtain(down,android.os.SystemClock.uptimeMillis(),1,x,y,0);
            release.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);getUiAutomation().injectInputEvent(release,true);release.recycle();
            Thread.sleep(90);
        }
        long last=Long.parseLong(js(app,"EJS_emulator.gameManager.getFrameNum()"));
        android.util.Log.i("FireGameAudioDuringTouch",js(app,"JSON.stringify({speed:settings.speed,...audioProbe,buffer:[EJS_emulator.canvas.width,EJS_emulator.canvas.height]})"));
        return (last-first)*1_000_000_000.0/(System.nanoTime()-start);
    }


    private void fullBackupTests(MainActivity app) throws Exception {
        String missing="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
        File absentSave=new File(getTargetContext().getFilesDir(),"saves/"+missing+"/mGBA/"+missing+".srm");
        require(absentSave.getParentFile().mkdirs()||absentSave.getParentFile().isDirectory(),"Missing save directory");
        try(FileOutputStream out=new FileOutputStream(absentSave)){out.write(new byte[]{42,43,44});}
        js(app,"window.absentId='"+missing+"';write('meta:'+absentId,{name:'Aventura ausente',cover:gameMeta(info.id).cover,star:true});write('pocket:'+absentId,{volume:31,sizes:{A:140}});write('gba-visual-settings:'+absentId,{opacity:0.4});window.seedDone=false;historyDb().then(db=>{const tx=db.transaction('history','readwrite');tx.objectStore('history').put({game:absentId,time:987654,bytes:new Uint8Array([7,8,9]),name:'Ponto ausente'});tx.oncomplete=()=>{db.close();window.seedDone=true}});openFullBackup()");
        waitJs(app,"window.seedDone");
        File archive=new File(getTargetContext().getCacheDir(),"complete-backup.zip");
        ActivityMonitor exportMonitor=new ActivityMonitor(){
            @Override public ActivityResult onStartActivity(Intent intent){
                if(Intent.ACTION_CREATE_DOCUMENT.equals(intent.getAction()))return new ActivityResult(Activity.RESULT_OK,new Intent().setData(Uri.fromFile(archive)));
                return null;
            }
        };
        addMonitor(exportMonitor);js(app,"exportFullBackup()");
        waitJs(app,"!completeBackupBusy && el('full-backup-status').textContent==='Backup completo exportado.'");removeMonitor(exportMonitor);
        try(java.util.zip.ZipFile zip=new java.util.zip.ZipFile(archive)){
            require(zip.getEntry("manifest.json")!=null&&zip.getEntry("cartridges.json")!=null&&zip.getEntry("point-0.json")!=null,"Full backup incomplete");
            java.util.Enumeration<? extends java.util.zip.ZipEntry> entries=zip.entries();while(entries.hasMoreElements()){
                String n=entries.nextElement().getName();require(n.equals("manifest.json")||n.equals("cartridges.json")||n.matches("point-[0-9]+\\.json"),"Unexpected file/ROM in backup");
            }
        }
        try(FileOutputStream out=new FileOutputStream(absentSave)){out.write(new byte[]{0});}
        js(app,"localStorage.removeItem('meta:'+absentId);localStorage.removeItem('pocket:'+absentId);localStorage.removeItem('gba-visual-settings:'+absentId);window.seedDone=false;historyDb().then(db=>{const tx=db.transaction('history','readwrite');tx.objectStore('history').delete([absentId,987654]);tx.oncomplete=()=>{db.close();window.seedDone=true}})");waitJs(app,"window.seedDone");
        runOnMainSync(()->app.onActivityResult(18,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(archive))));
        waitJs(app,"!completeBackupBusy && el('full-backup-status').textContent.startsWith('Backup restaurado.')");
        try(FileInputStream in=new FileInputStream(absentSave)){require(in.read()==42,"Missing-ROM cartridge not restored");}
        require("true".equals(js(app,"gameMeta(absentId).name==='Aventura ausente' && !!gameMeta(absentId).cover && read('pocket:'+absentId,{}).volume===31 && read('gba-visual-settings:'+absentId,{}).opacity===0.4 && !Object.hasOwn(JSON.parse(Android.library()),absentId) && !el('waiting-games').hidden")),"Missing-ROM metadata or catalog incorrect");
        js(app,"window.restoredPoint=false;historyDb().then(async db=>{const p=await query(db,s=>s.get([absentId,987654]));window.restoredPoint=Array.from(p.bytes).join(',')==='7,8,9';window.fullCount=await query(db,s=>s.count());db.close()})");waitJs(app,"window.restoredPoint");
        js(app,"el('full-backup-status').textContent='Again'");
        runOnMainSync(()->app.onActivityResult(18,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(archive))));
        waitJs(app,"el('full-backup-status').textContent.startsWith('Backup restaurado.')");
        js(app,"window.noDuplicates=false;historyDb().then(async db=>{window.noDuplicates=(await query(db,s=>s.count()))===window.fullCount;db.close()})");waitJs(app,"window.noDuplicates");
        File bad=new File(getTargetContext().getCacheDir(),"bad-full.zip");
        try(java.util.zip.ZipOutputStream zip=new java.util.zip.ZipOutputStream(new FileOutputStream(bad))){zip.putNextEntry(new java.util.zip.ZipEntry("../manifest.json"));zip.write("{}".getBytes());zip.closeEntry();}
        runOnMainSync(()->app.onActivityResult(18,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(bad))));
        waitJs(app,"el('full-backup-status').textContent.startsWith('Falha no backup completo:')");
        try(FileInputStream in=new FileInputStream(absentSave)){require(in.read()==42,"Invalid backup modified cartridge");}
        require("true".equals(js(app,"read('pocket:'+absentId,{}).volume===31")),"Invalid backup modified settings");
        // The same hash selects the retained save, even without a library entry.
        String original=new org.json.JSONObject(app.new Bridge().info()).getString("id");
        app.getPreferences(Activity.MODE_PRIVATE).edit().putString("romId",missing).commit();
        try {require(new org.json.JSONObject(app.new Bridge().loadFiles()).has("mGBA/"+missing+".srm"),"Retained save is not accessible by ROM hash");}
        finally {app.getPreferences(Activity.MODE_PRIVATE).edit().putString("romId",original).commit();}
        // Interrupted native swap rolls back; a committed swap survives recovery cleanup.
        FullBackup recovery=new FullBackup(app);
        try(FileInputStream in=new FileInputStream(archive)){recovery.importFrom(in);}
        try(FileOutputStream out=new FileOutputStream(absentSave)){out.write(new byte[]{77});}
        require(recovery.install(),"Recovery test install failed");
        new FullBackup(app);
        try(FileInputStream in=new FileInputStream(absentSave)){require(in.read()==77,"Interrupted restore did not roll back");}
        try(FileInputStream in=new FileInputStream(archive)){recovery.importFrom(in);}
        require(recovery.install()&&recovery.finish(),"Recovery test commit failed");
        try(FileOutputStream out=new FileOutputStream(new File(app.getFilesDir(),"full-backup-pending"))){out.write(recovery.committed().getBytes("UTF-8"));}
        new FullBackup(app);
        try(FileInputStream in=new FileInputStream(absentSave)){require(in.read()==42,"Committed restore was rolled back");}
        js(app,"write('full-backup-rollback',{token:Android.fullBackupCommitted(),previous:{['pocket:'+absentId]:JSON.stringify({volume:9})}});location.reload()");
        waitJs(app,"!!el('full-backup-open') && typeof openFullBackup==='function' && !localStorage.getItem('full-backup-rollback')");
        require("true".equals(js(app,"read('pocket:'+'a'.repeat(64),{}).volume===31 && !localStorage.getItem('full-backup-rollback')")),"Committed preferences reverted on restart");
        js(app,"write('full-backup-rollback',{token:'interrupted',previous:{['pocket:'+'a'.repeat(64)]:JSON.stringify({volume:31})}});write('pocket:'+'a'.repeat(64),{volume:9});location.reload()");
        waitJs(app,"!!el('full-backup-open') && typeof openFullBackup==='function' && !localStorage.getItem('full-backup-rollback')");
        require("true".equals(js(app,"read('pocket:'+'a'.repeat(64),{}).volume===31 && !localStorage.getItem('full-backup-rollback')")),"Interrupted preference restore did not recover");
        js(app,"el('waiting-games').scrollIntoView({block:'center'})");Thread.sleep(500);capture("full-backup.png");
    }

    private int colorCount(android.graphics.Bitmap bitmap, int channel) {
        int count=0;
        for(int y=0;y<bitmap.getHeight();y+=3)for(int x=0;x<bitmap.getWidth();x+=3){
            int c=bitmap.getPixel(x,y),r=android.graphics.Color.red(c),g=android.graphics.Color.green(c),b=android.graphics.Color.blue(c);
            if(channel==0 && r>180 && g<70 && b<70 || channel==1 && g>180 && r<70 && b<70 || channel==2 && b>180 && r<70 && g<70)count++;
        }
        return count;
    }
    private void expectDsColors(int first,int second) throws Exception {
        int countFirst=0,countSecond=0;
        for(int attempt=0;attempt<30;attempt++){
            android.graphics.Bitmap bitmap=getUiAutomation().takeScreenshot();
            try{countFirst=colorCount(bitmap,first);countSecond=colorCount(bitmap,second);}finally{bitmap.recycle();}
            if(countFirst>600 && countSecond>600)return;
            Thread.sleep(200);
        }
        capture("ds-touch-failure.png");
        throw new AssertionError("DS screen colors missing: "+countFirst+","+countSecond);
    }
    private void touchDs(MainActivity app, boolean portrait) throws Exception {
        String result=js(app,"JSON.stringify({x:(el('game').getBoundingClientRect().left+el('game').clientWidth*"+(portrait?".5":".75")+")*devicePixelRatio,y:(el('game').getBoundingClientRect().top+el('game').clientHeight*"+(portrait?".75":".5")+")*devicePixelRatio})");
        org.json.JSONObject point=new org.json.JSONObject(new org.json.JSONArray("["+result+"]").getString(0));
        int[] origin=new int[2];runOnMainSync(()->app.web.getLocationOnScreen(origin));
        float x=(float)point.getDouble("x")+origin[0],y=(float)point.getDouble("y")+origin[1];
        long down=android.os.SystemClock.uptimeMillis();
        android.view.MotionEvent press=android.view.MotionEvent.obtain(down,down,0,x,y,0);
        press.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
        getUiAutomation().injectInputEvent(press,true);press.recycle();
        Thread.sleep(600);
        expectDsColors(0,1);
        android.view.MotionEvent release=android.view.MotionEvent.obtain(down,android.os.SystemClock.uptimeMillis(),1,x,y,0);
        release.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
        getUiAutomation().injectInputEvent(release,true);release.recycle();
        Thread.sleep(300);
        expectDsColors(0,2);
    }
    private void touchDsWindow(MainActivity app) throws Exception {
        String result=js(app,"JSON.stringify({x:(dsPreview.getBoundingClientRect().left+dsPreview.clientWidth*.5)*devicePixelRatio,y:(dsPreview.getBoundingClientRect().top+dsPreview.clientHeight*.5)*devicePixelRatio})");
        org.json.JSONObject point=new org.json.JSONObject(new org.json.JSONArray("["+result+"]").getString(0));
        int[] origin=new int[2];runOnMainSync(()->app.web.getLocationOnScreen(origin));
        float x=(float)point.getDouble("x")+origin[0],y=(float)point.getDouble("y")+origin[1];
        long now=android.os.SystemClock.uptimeMillis();
        android.view.MotionEvent event=android.view.MotionEvent.obtain(now,now,0,x,y,0);event.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);getUiAutomation().injectInputEvent(event,true);event.recycle();
        Thread.sleep(800);android.util.Log.i("FireGameDSTouch",js(app,"JSON.stringify({touch:window.dsLastTouch,errors:window.runtimeErrors})"));expectDsColors(0,1);
        event=android.view.MotionEvent.obtain(now,android.os.SystemClock.uptimeMillis(),1,x,y,0);event.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);getUiAutomation().injectInputEvent(event,true);event.recycle();
        Thread.sleep(500);android.util.Log.i("FireGameDSRelease",js(app,"JSON.stringify({touch:window.dsLastTouch,pointer:dsPointer,paused:EJS_emulator.paused,frame:EJS_emulator.gameManager.getFrameNum(),errors:window.runtimeErrors})"));expectDsColors(0,2);
    }
    private void testDsDisplay(MainActivity app) throws Exception {
        waitJs(app,"dsLayout==='top only' && settings.screen==='full'");Thread.sleep(700);
        android.graphics.Bitmap bitmap=getUiAutomation().takeScreenshot();
        try{require(colorCount(bitmap,0)>10000 && colorCount(bitmap,2)<100,"Single screen did not hide lower screen");}finally{bitmap.recycle();}
        capture("ds-single.png");
        js(app,"el('ds-swap').click()");waitJs(app,"dsLayout==='bottom only'");Thread.sleep(700);
        bitmap=getUiAutomation().takeScreenshot();try{require(colorCount(bitmap,2)>10000 && colorCount(bitmap,0)<100,"Swap did not show lower screen");}finally{bitmap.recycle();}
        js(app,"el('ds-swap').click();el('ds-popup').click()");waitJs(app,"dsLayout==='top/bottom' && !dsWindow.hidden");Thread.sleep(1000);
        expectDsColors(0,2);capture("ds-overlay-wide.png");touchDsWindow(app);
        js(app,"settings.orientation='vertical';apply();persist()");waitJs(app,"innerHeight>innerWidth");Thread.sleep(1000);
        expectDsColors(0,2);capture("ds-overlay-portrait.png");touchDsWindow(app);
        js(app,"settings.dsWindowPosition=[-20,140];settings.dsWindowSize=40;apply();persist()");
        require("true".equals(js(app,"dsWindow.getBoundingClientRect().left>=0 && dsWindow.getBoundingClientRect().bottom<=innerHeight")),"Floating DS window escaped viewport");
        js(app,"dsWindow.querySelector('button').click()");waitJs(app,"dsLayout==='top only' && dsWindow.hidden");
        js(app,"settings.dsMode='dual';settings.orientation='horizontal';apply();persist()");waitJs(app,"innerWidth>innerHeight && dsLayout==='left/right'");
    }
    private void testDs(MainActivity app) throws Exception {
        if("ds-reopen".equals(phase)){
            js(app,"window.cleaned=false;var req=indexedDB.deleteDatabase('/data/saves');req.onsuccess=()=>window.cleaned=true");
            waitJs(app,"window.cleaned");
            js(app,"Android.play()");
            waitJs(app,"window.EJS_emulator?.started && EJS_emulator.gameManager.getFrameNum()>120");
            Thread.sleep(600);expectDsColors(1,2);
            capture("ds-reopen.png");
            return;
        }
        File file=new File(getTargetContext().getCacheDir(),"ds-test.nds");
        try(FileOutputStream out=new FileOutputStream(file)){out.write(NdsTestProgram.create());}
        runOnMainSync(()->app.onActivityResult(12,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(file))));
        waitJs(app,"window.EJS_emulator?.started && EJS_emulator.gameManager.getFrameNum()>120");
        require("true".equals(js(app,"isDS && EJS_emulator.getCore()==='desmume2015' && innerWidth>innerHeight && !!buttons.X && !!buttons.Y && !!buttons.Mic")),"DS core, layout or controls missing");
        testDsDisplay(app);
        Thread.sleep(600);expectDsColors(0,2);capture("ds-wide.png");touchDs(app,false);
        js(app,"settings.orientation='vertical';apply();persist()");
        waitJs(app,"innerHeight>innerWidth && dsLayout==='top/bottom'");
        Thread.sleep(800);expectDsColors(0,2);touchDs(app,true);capture("ds-portrait.png");
        js(app,"useCheckpoint(true)");
        waitJs(app,"!checkpointBusy && hasCheckpoint");
        js(app,"EJS_emulator.gameManager.simulateInput(0,8,1)");Thread.sleep(400);
        js(app,"EJS_emulator.gameManager.simulateInput(0,8,0)");
        waitJs(app,"Object.entries(JSON.parse(Android.loadFiles())).some(([key,value])=>key.endsWith('.dsv')&&atob(value).charCodeAt(0)===90)");
        js(app,"leaveGame()");
        waitJs(app,"!!el('library-count') && innerHeight>innerWidth");
        require("true".equals(js(app,"el('library-count').textContent==='2'")),"Mixed-console library count incorrect");
        require("true".equals(js(app,"document.querySelector('[data-filter=nds]').click();el('list').querySelectorAll('article').length===1 && el('list').innerText.includes('Nintendo DS')")),"DS filter failed");
        // Full-size DS checkpoints must survive the same export used by the app.
        js(app,"el('exp').click()");Thread.sleep(2500);
        getUiAutomation().executeShellCommand("input keyevent 4").close();
        File archive=new File(getTargetContext().getCacheDir(),"ds-transfer.zip");
        runOnMainSync(()->app.onActivityResult(13,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(archive))));
        for(int i=0;i<100;i++){
            try(java.util.zip.ZipFile zip=new java.util.zip.ZipFile(archive)){
                require(zip.getEntry("point-0.json")!=null,"DS checkpoint not exported");
                break;
            }catch(java.io.IOException error){if(i==99)throw error;Thread.sleep(200);}
        }
    }
    @Override public void onStart() {
        Bundle status = new Bundle();
        status.putString("id", "InstrumentationTestRunner");
        status.putInt("numtests", 1); status.putInt("current", 1);
        status.putString("class", getClass().getName()); status.putString("test", "offlineImportAndFrames");
        sendStatus(1, status);
        MainActivity activity = null;
        try {
            require(getTargetContext().checkSelfPermission("android.permission.INTERNET") != android.content.pm.PackageManager.PERMISSION_GRANTED, "App must not have Internet permission");
            Intent launch = new Intent(getTargetContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity = (MainActivity)startActivitySync(launch);
            final MainActivity app = activity;
            waitJs(app, "typeof Android!=='undefined' && !!document.getElementById('import') && innerHeight>innerWidth && typeof read==='function' && typeof el==='function'");
            if(phase.startsWith("upgrade-")){
                if("upgrade-seed".equals(phase)){
                    String preserved=js(app,"JSON.stringify({library:JSON.parse(Android.library()),theme:read('fire-game-theme',null),profiles:Object.keys(localStorage).filter(k=>k.startsWith('pocket:')).sort().map(k=>[k,localStorage.getItem(k)])})");
                    waitJs(app,"Object.keys(JSON.parse(Android.library())).length===2 && read('fire-game-theme',null)==='dourado'");
                    getTargetContext().getSharedPreferences("upgrade-test",0).edit()
                        .putString("preserved",preserved).putInt("version",getTargetContext().getPackageManager().getPackageInfo(getTargetContext().getPackageName(),0).versionCode).commit();
                }else{
                    int previous=getTargetContext().getSharedPreferences("upgrade-test",0).getInt("version",-1);
                    require(previous>0 && getTargetContext().getPackageManager().getPackageInfo(getTargetContext().getPackageName(),0).versionCode>previous,"Version did not increase");
                    String preserved=js(app,"JSON.stringify({library:JSON.parse(Android.library()),theme:read('fire-game-theme',null),profiles:Object.keys(localStorage).filter(k=>k.startsWith('pocket:')).sort().map(k=>[k,localStorage.getItem(k)])})");
                    require(preserved.equals(getTargetContext().getSharedPreferences("upgrade-test",0).getString("preserved","")),"Existing preferences or ROM library changed during update: "+preserved);
                    phase="ds-reopen";testDs(app);
                    waitJs(app,"!el('load-point').disabled");
                }
                Bundle result=new Bundle();result.putString("stream","\nOK (1 test)\n");finish(Activity.RESULT_OK,result);return;
            }
            if(phase.startsWith("ds")){
                testDs(app);
                status.putString("stream","DS offline dual-screen, touch, cartridge and checkpoint tests passed.");
                sendStatus(0,status);
                Bundle result=new Bundle();result.putString("stream","\nOK (1 test)\n");finish(Activity.RESULT_OK,result);
                return;
            }
            if (coldBoot) {
                // Exclude the browser cache as a source: the Android cartridge file must restore it.
                js(app,"window.batteryCacheCleared=false;var request=indexedDB.deleteDatabase('/data/saves');request.onsuccess=()=>window.batteryCacheCleared=true");
                waitJs(app,"window.batteryCacheCleared");
                js(app,"Android.play()");
                waitJs(app,"window.EJS_emulator?.started && EJS_emulator.gameManager.getFrameNum()>120");
                require("true".equals(js(app,"innerHeight>innerWidth && settings.orientation==='vertical'")),"Reopened game must restore portrait profile");
                waitJs(app,"settings.speed==='3' && appliedSpeed===3 && EJS_emulator.isFastForward");
                js(app,"EJS_emulator.pause()");
                Thread.sleep(1000);
                android.graphics.Bitmap image=getUiAutomation().takeScreenshot();
                int green=0;
                for(int y=0;y<image.getHeight();y+=3)for(int x=0;x<image.getWidth();x+=3){
                    int color=image.getPixel(x,y);
                    if(android.graphics.Color.green(color)>180 && android.graphics.Color.red(color)<70 && android.graphics.Color.blue(color)<70)green++;
                }
                image.recycle();
                require(green>1000,"The ROM did not read its saved cartridge SRAM after process death");
                require("true".equals(js(app,"EJS_emulator.gameManager.getSaveFile(false)?.[0]===90")),"Cartridge bytes lost after process death");
                capture("battery-reopen.png");
                status.putString("stream","\nCartridge SRAM recovered by the ROM after force-stop, without loading a checkpoint.\n");
                sendStatus(0,status);
                Bundle result=new Bundle();result.putString("stream","\nOK (1 test)\n");finish(Activity.RESULT_OK,result);
                return;
            }
            waitJs(app,"document.querySelectorAll('#gallery button').length===14");
            require("true".equals(js(app,"openPage('saves'); !el('saves-page').hidden && !el('saves-backup').hidden")),"Empty save navigation failed");
            require("true".equals(js(app,"openPage('home'); !el('home-page').hidden && el('recent').hidden && !!el('list').querySelector('.library-empty')")),"Empty library failed");
            require("true".equals(js(app,"document.querySelector('[data-page=settings]').click(); Array.from(el('gallery').children).every(b=>{b.click();return b.getAttribute('aria-pressed')==='true' && document.documentElement.dataset.theme===b.dataset.id && read('fire-game-theme','')===b.dataset.id && (!themes[b.dataset.id].pattern || getComputedStyle(b.firstChild).backgroundImage.includes('gradient'))})")),"Theme gallery selection failed");
            js(app,"document.querySelector('[data-id=ciano]').click();window.scrollTo(0,0)");Thread.sleep(500);capture("studio-themes.png");
            require("true".equals(js(app,"document.querySelectorAll('.mini-display').length===14 && !!document.querySelector('.brand-mark svg')")),"New theme previews or brand missing");
            js(app,"openPage('home');window.scrollTo(0,0)");Thread.sleep(500);capture("studio-empty.png");
            // ARM homebrew draws red on a new cartridge and green when SRAM[0] is 0x5a.
            // Holding A writes that byte through the GBA memory bus.
            js(app,"localStorage.setItem('fire-game-audio-probe','1')");
            byte[] rom = new byte[512];
            ByteBuffer words=ByteBuffer.wrap(rom).order(ByteOrder.LITTLE_ENDIAN);
            words.putInt(0, 0xea00002e); // branch to 0xc0
            rom[0xb2]=(byte)0x96;
            // Continuous channel-2 square tone while the ROM handles button input.
            int[] program={0xe3a07301,0xe3a08080,0xe1c788b4,
                0xe3a08c22,0xe2888077,0xe1c788b0,
                0xe3a08002,0xe1c788b2,
                0xe3a08cf0,0xe2888080,0xe1c786b8,
                0xe3a08c87,0xe28880c0,0xe1c786bc,
                0xe3a00301,0xe3a01b01,0xe2811003,0xe1c010b0,
                0xe3a0540e,0xe5d56000,0xe356005a,0xe3a0101f,0x03a01e3e,
                0xe3a00406,0xe3a02c96,0xe0c010b2,0xe2522001,0x1afffffc,
                0xe3a03301,0xe2833e13,0xe1d340b0,0xe3140001,0x1afffffc,
                0xe3a0605a,0xe5c56000,0xeafffff9};
            for(int n=0;n<program.length;n++)words.putInt(0xc0+n*4,program[n]);
            System.arraycopy("SRAM_V113".getBytes("US-ASCII"),0,rom,400,9);
            File file = new File(getTargetContext().getCacheDir(), "offline-smoke.gba");
            try(FileOutputStream out=new FileOutputStream(file)){out.write(rom);}
            // Exercise exactly the import callback used by ACTION_OPEN_DOCUMENT.
            runOnMainSync(() -> app.onActivityResult(12,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(file))));
            waitJs(app, "location.pathname.endsWith('/play.html') && !!window.EJS_emulator");
            waitJs(app, "!!(window.EJS_emulator && EJS_emulator.started && EJS_emulator.gameManager && EJS_emulator.gameManager.getFrameNum()>120)");
            if("diagnostic-ui".equals(phase)){
                js(app,"settings.brightness=90;settings.saturation=110;apply();toggleSettings(true);activateGameSettings('advanced');el('performance-diagnostic').click()");
                waitJs(app,"!!window.lastPerformanceReport");
                org.json.JSONObject diagnostic=new org.json.JSONObject(new org.json.JSONArray("["+js(app,"lastPerformanceReport")+"]").getString(0));
                require(diagnostic.getString("colorPipeline").equals("shader") && diagnostic.getString("filter").equals("none") && diagnostic.getDouble("fpsAverage")>0 && diagnostic.getJSONArray("canvas").getInt(0)==240 && !diagnostic.getBoolean("duplicateAutosave"),"Diagnostic report is incomplete");
                java.util.concurrent.atomic.AtomicReference<String> clipboard=new java.util.concurrent.atomic.AtomicReference<>();
                runOnMainSync(()->{android.content.ClipboardManager manager=(android.content.ClipboardManager)app.getSystemService(android.content.Context.CLIPBOARD_SERVICE);clipboard.set(manager.getPrimaryClip().getItemAt(0).getText().toString());});
                require(clipboard.get()!=null && clipboard.get().contains("4.3"),"Diagnostic was not copied to clipboard");
                android.util.Log.i("FireGameDeviceDiagnostic",diagnostic.toString());
                Bundle result=new Bundle();result.putString("stream","\nOK (1 test)\n");finish(Activity.RESULT_OK,result);return;
            }
            require("true".equals(js(app,"settings.theme==='ciano' && EJS_emulator.canvas.width>=240")),"GBA canvas missing");
            android.graphics.Bitmap screenshot = null;
            for(int attempt=0;attempt<40;attempt++){
                if(screenshot!=null)screenshot.recycle();
                screenshot=getUiAutomation().takeScreenshot();
                if(screenshot!=null && colorCount(screenshot,0)>1000)break;
                Thread.sleep(250);
            }
            require(screenshot != null, "Android screenshot unavailable");
            try(FileOutputStream image=new FileOutputStream(new File(getTargetContext().getCacheDir(),"smoke.png"))) {
                screenshot.compress(android.graphics.Bitmap.CompressFormat.PNG,100,image);
            }
            int redPixels=0;
            for(int y=0;y<screenshot.getHeight();y+=3)for(int x=0;x<screenshot.getWidth();x+=3){
                int color=screenshot.getPixel(x,y);
                if(android.graphics.Color.red(color)>200 && android.graphics.Color.green(color)<80 && android.graphics.Color.blue(color)<80)redPixels++;
            }
            require(redPixels>1000,"Expected red homebrew framebuffer, found " + redPixels + " red pixels");
            screenshot.recycle();
            js(app,"EJS_emulator.gameManager.simulateInput(0,8,1)");
            Thread.sleep(400);
            js(app,"EJS_emulator.gameManager.simulateInput(0,8,0)");
            Thread.sleep(1500);
            waitJs(app,"Object.values(JSON.parse(Android.loadFiles())).some(v=>atob(v).charCodeAt(0)===90)");
            android.util.Log.i("FireGameBattery",js(app,"JSON.stringify({path:EJS_emulator.gameManager.getSaveFilePath(),nativeNames:Object.keys(JSON.parse(Android.loadFiles()))})"));
            require("true".equals(js(app,"innerWidth>innerHeight && settings.orientation==='horizontal'")),"Initial horizontal orientation failed");
            require("false".equals(js(app,"Android.saveFiles(JSON.stringify({'../escape':'Wg=='}))")),"Save traversal accepted");
            require("true".equals(js(app,"EJS_emulator.gameManager.getSaveFile(false)?.[0]===90")),"ROM cartridge write not flushed to battery file");
            require("true".equals(js(app,"Object.values(JSON.parse(Android.loadFiles())).some(v=>atob(v).charCodeAt(0)===90)")),"Real cartridge save missing from native storage");
            require("true".equals(js(app,"document.querySelectorAll('#console button.pad').length===7 && document.querySelector('#console .action').getBoundingClientRect().width>30")),"Touch controls missing");
            require("true".equals(js(app,"document.body.classList.contains('focus') && !document.getElementById('app-header').offsetHeight && document.getElementById('speed-button').offsetHeight>=40")), "Fullscreen and speed shortcut missing");
            require("true".equals(js(app,"var speedBtn=document.getElementById('speed-button'); speedBtn.click(); speedBtn.textContent==='2×' && document.getElementById('settings-panel').hidden")), "Direct speed change failed");
            waitJs(app,"appliedSpeed===2 && EJS_emulator.isFastForward");
            android.util.Log.i("FireGameAudioConfig",js(app,"JSON.stringify({configured:window.fastForwardAudioConfigured,config:new TextDecoder().decode(EJS_emulator.gameManager.FS.readFile('/home/web_user/.config/retroarch/retroarch.cfg')).slice(-800)})"));
            require("true".equals(js(app,"window.fastForwardAudioConfigured===true && /video_vsync\\s*=\\s*\\\"?false\\\"?/.test(new TextDecoder().decode(EJS_emulator.gameManager.FS.readFile('/home/web_user/.config/retroarch/retroarch.cfg')))")),"Core timing configuration did not run");
            js(app,"window.speedCalls=[];var gm=EJS_emulator.gameManager;for(const name of ['toggleFastForward','setFastForwardRatio']){const original=gm[name].bind(gm);gm[name]=value=>{speedCalls.push([name,value,gm.getFrameNum()]);return original(value)}};speedBtn.click()");
            waitJs(app,"appliedSpeed===3 && EJS_emulator.isFastForward");
            require("true".equals(js(app,"speedCalls.some(([name,value])=>name==='setFastForwardRatio'&&value===3) && speedCalls.some(([name,value])=>name==='toggleFastForward'&&value===0) && speedCalls.some(([name,value])=>name==='toggleFastForward'&&value===1) && speedCalls.find(([name,value])=>name==='toggleFastForward'&&value===1)[2]>speedCalls.find(([name,value])=>name==='toggleFastForward'&&value===0)[2]")),"Changing from 2× to 3× did not release fast-forward for a core frame");
            js(app,"speedBtn.click();speedBtn.click()");
            waitJs(app,"settings.speed==='5' && appliedSpeed===5 && speedBtn.textContent==='5×'");
            js(app,"speedBtn.click()");waitJs(app,"settings.speed==='1' && appliedSpeed===1 && !EJS_emulator.isFastForward");
            js(app,"speedBtn.click();speedBtn.click()");waitJs(app,"settings.speed==='3' && appliedSpeed===3 && EJS_emulator.isFastForward");
            js(app,"settings.speed='1';updateSpeed(true)");waitJs(app,"appliedSpeed===1 && !EJS_emulator.isFastForward");Thread.sleep(350);
            require("true".equals(js(app,"EJS_emulator.canvas.width===240 && EJS_emulator.canvas.height===160 && !EJS_emulator.saveSaveInterval && getComputedStyle(EJS_emulator.canvas).filter==='none'")),"GBA render size, redundant autosave or identity filter regression");
            android.util.Log.i("FireGameAudioStart",js(app,"JSON.stringify(window.audioProbe)"));
            waitJs(app,"window.audioProbe?.sounding>5");
            double normalFps=measuredFps(app,15000);
            require("true".equals(js(app,"audioProbe.sounding>30 && audioProbe.maxGapMs<20")),"Audio scheduling gaps at 1x during touch/autosave: "+js(app,"JSON.stringify(audioProbe)"));
            js(app,"settings.speed='2';updateSpeed(true)");waitJs(app,"appliedSpeed===2 && EJS_emulator.isFastForward");Thread.sleep(350);
            double doubleFps=measuredFps(app,4000);
            js(app,"settings.speed='3';updateSpeed(true)");waitJs(app,"appliedSpeed===3 && EJS_emulator.isFastForward");Thread.sleep(350);
            double tripleFps=measuredFps(app,4000);
            js(app,"settings.speed='4';updateSpeed(true)");waitJs(app,"appliedSpeed===4 && EJS_emulator.isFastForward");Thread.sleep(350);
            double fourFps=measuredFps(app,2500);
            js(app,"settings.speed='5';updateSpeed(true)");waitJs(app,"appliedSpeed===5 && EJS_emulator.isFastForward");Thread.sleep(350);
            double fiveFps=measuredFps(app,2500);
            android.util.Log.i("FireGameAudioProbe",js(app,"JSON.stringify({audio:audioProbe,render:EJS_emulator.fireGameRender})"));
            require("true".equals(js(app,"audioProbe.sources>30 && audioProbe.sounding>20")),"Core produced no continuous test tone");
            android.util.Log.i("FireGameSpeedMeasure",String.format(java.util.Locale.US,"1x=%.1f 2x=%.1f 3x=%.1f 4x=%.1f 5x=%.1f",normalFps,doubleFps,tripleFps,fourFps,fiveFps));
            if(!"functional".equals(phase)){
                require(normalFps>=45,"Game is too slow at 1x on SwiftShader: "+normalFps+" FPS");
                require(doubleFps>normalFps*1.12,"2x did not accelerate emulated frames: 1x="+normalFps+" 2x="+doubleFps);
                require(tripleFps>doubleFps*1.04 || doubleFps<65,"3x did not exceed 2x below the device's measured cap: 2x="+doubleFps+" 3x="+tripleFps);
            }
            require("true".equals(js(app,"[3,4,5].every(n=>speedCalls.some(([name,value])=>name==='setFastForwardRatio'&&value===n))")),"3x–5x ratios did not reach the emulator core");
            js(app,"settings.speed='3';updateSpeed(true)");waitJs(app,"appliedSpeed===3 && EJS_emulator.isFastForward");
            require("true".equals(js(app,"document.getElementById('reopen').click(); !!document.querySelector('#reopen svg path') && document.querySelectorAll('#settings-tabs button').length===4 && !!el('pref-hudBattery') && !!el('pref-hudClock') && !!el('pref-hudPerformance') && !document.getElementById('settings-panel').hidden && document.querySelector('.category[open]')?.dataset.category==='video'")), "Settings overview failed");
            js(app,"EJS_emulator.pause()");Thread.sleep(1400);capture("studio-settings.png");js(app,"EJS_emulator.play()");
            require("true".equals(js(app,"(()=>{const p=el('settings-panel'),r=p.getBoundingClientRect();return p.contains(document.elementFromPoint(r.left+r.width/2,r.top+40))})()")),"Settings panel is obscured");
            require("true".equals(js(app,"!!document.querySelector('.fit-options button[aria-pressed=true]')?.offsetHeight && !document.getElementById('pref-volume').offsetHeight && (activateGameSettings('audio'),!!el('pref-volume').offsetHeight) && (activateGameSettings('video'),true)")), "Settings tabs failed");
            require("true".equals(js(app,"Array.from(document.querySelectorAll('#quick button')).map(b=>b.id).join()==='save-point,load-point,all-points' && el('load-point').disabled")), "Quick menu order failed");
            require("true".equals(js(app,"[[0,-.4,4],[0,.4,5],[-.4,0,6],[.4,0,7]].every(([x,y,d])=>directionCodes(x,y,false).join()===String(d)) && directionCodes(.32,.45,false).length===1 && directionCodes(.4,.4,true).length===2")), "Directional mapping failed");
            require("true".equals(js(app,"(()=>{const b=buttons.B.getBoundingClientRect();return actionAt((b.left+b.right)/2,(b.top+b.bottom)/2,'A')==='B' && directionCodes(.05,0,false)[0]===7 && ['glass','retro','minimal'].every(v=>[...el('pref-skin').options].some(o=>o.value===v)) && getComputedStyle(buttons.A).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'})()")),"Touch targets, new designs or touch highlight failed");
            require("true".equals(js(app,"!EJS_emulator.elements.menuToggle.isConnected && !el('pref-accent') && el('pref-theme').options.length>=10")),"Legacy menu or split themes still present");
            js(app,"settings.shortcut=true;settings.saveShortcut=true;apply();toggleSettings(false)");
            require("true".equals(js(app,"!el('save-shortcut').hidden && !!el('save-shortcut').querySelector('svg') && !!el('restore-shortcut').querySelector('svg') && getComputedStyle(el('reopen')).display==='grid'")),"Save/restore shortcuts or centered icons missing");
            js(app,"window.originalA=buttons.A.getBoundingClientRect().width;window.originalB=buttons.B.getBoundingClientRect().width;startEditing();selectControl('A');resizeInput.value=160;resizeInput.dispatchEvent(new Event('input'))");
            js(app,"EJS_emulator.pause()");Thread.sleep(1400);capture("editor.png");js(app,"finishEditing();EJS_emulator.play()");
            require("true".equals(js(app,"Math.abs(buttons.A.getBoundingClientRect().width/originalA-1.6)<.05 && Math.abs(buttons.B.getBoundingClientRect().width-originalB)<1 && read(profileKey,{}).sizes.A===160")),"Individual button size or persistence failed");
            js(app,"startEditing();selectControl('reopen');resizeInput.value=130;resizeInput.dispatchEvent(new Event('input'));finishEditing();settings.theme='dourado';apply();persist()");
            require("true".equals(js(app,"document.documentElement.dataset.theme==='dourado' && read('fire-game-theme','')==='dourado' && getComputedStyle(buttons.A).backgroundColor===getComputedStyle(el('save-point')).backgroundColor && scaleFor('reopen')===1.3")),"Unified theme or shortcut scaling failed");
            require("true".equals(js(app,"el('control-opacity').value=35;el('control-opacity').dispatchEvent(new Event('input'));settings.contrast=true;apply();Math.abs(parseFloat(getComputedStyle(buttons.A).opacity)-.35)<.01 && Math.abs(parseFloat(getComputedStyle(el('reopen')).opacity)-.35)<.01")),"Control opacity ignored");
            js(app,"settings.contrast=false;apply()");
            require("true".equals(js(app,"!el('pref-screen') && !el('screen-choice-console') && [...el('pref-fit').options].map(o=>o.value).join()==='ambient,integer'")),"Obsolete screen choices still appear");
            js(app,"settings.fit='ambient';settings.orientation='horizontal';apply();persist()");
            waitJs(app,"innerWidth>innerHeight && Math.abs(el('game').getBoundingClientRect().width-innerWidth)<2 && Math.abs(el('game').getBoundingClientRect().height-innerHeight)<2");
            Thread.sleep(1200);js(app,"window.layoutFrame=EJS_emulator.gameManager.getFrameNum()");
            waitJs(app,"EJS_emulator.gameManager.getFrameNum()>window.layoutFrame+3");
            js(app,"EJS_emulator.pause();updateCanvasCrop()");Thread.sleep(300);
            android.util.Log.i("FireGameLayout",js(app,"JSON.stringify({window:[innerWidth,innerHeight],game:el('game').getBoundingClientRect().toJSON(),canvas:EJS_emulator.canvas.getBoundingClientRect().toJSON(),buffer:[EJS_emulator.canvas.width,EJS_emulator.canvas.height],aspect:EJS_emulator.gameManager.getVideoDimensions('aspect'),fit:document.body.dataset.fit,screen:document.body.dataset.screen})"));
            android.util.Log.i("FireGameBackdrop",js(app,"JSON.stringify({root:el('game').querySelector('.ejs_canvas_parent').getBoundingClientRect().toJSON(),fit:getComputedStyle(EJS_emulator.canvas).objectFit,rendering:getComputedStyle(EJS_emulator.canvas).imageRendering,backdrop:backdrop.isConnected?getComputedStyle(backdrop).display:'detached',pixel:[...backdrop.getContext('2d').getImageData(12,8,1,1).data]})"));
            capture("controls-wide.png");
            require("true".equals(js(app,"['A','D'].every(k=>{const b=buttons[k],r=b.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b===top||b.contains(top)})")),"Fullscreen game canvas obscures touch controls");
            require("true".equals(js(app,"(()=>{const r=el('game').querySelector('.ejs_canvas_parent').getBoundingClientRect();return getComputedStyle(EJS_emulator.canvas).objectFit==='cover' && getComputedStyle(EJS_emulator.canvas).imageRendering==='pixelated' && settings.fit==='ambient' && document.body.dataset.screen==='full' && Math.abs(r.width/r.height-1.5)<.01 && r.width<innerWidth && r.width>innerWidth*.7 && !getComputedStyle(el('game-backdrop')).display.includes('none')})()")),"GBA image is cropped or backdrop is missing");
            android.graphics.Bitmap filled=getUiAutomation().takeScreenshot();
            require(filled!=null,"Fullscreen screenshot unavailable");
            try{
                for(int x:new int[]{filled.getWidth()/100,filled.getWidth()*99/100}){
                    int pixel=filled.getPixel(x,filled.getHeight()/2);
                    require(android.graphics.Color.red(pixel)>40 && android.graphics.Color.red(pixel)>android.graphics.Color.blue(pixel)*2,"Dynamic backdrop failed to match game colors");
                }
            }finally{filled.recycle();}
            js(app,"EJS_emulator.play();toggleSettings(false)");
            Thread.sleep(1200);
            int[] viewport=new int[2];android.util.DisplayMetrics physical=new android.util.DisplayMetrics();
            runOnMainSync(()->{app.web.getLocationOnScreen(viewport);app.getWindowManager().getDefaultDisplay().getRealMetrics(physical);});
            require(viewport[0]==0 && viewport[1]==0 && Math.abs(app.web.getHeight()-physical.heightPixels)<=1,"Immersive Android insets still reserve screen space");
            require("true".equals(js(app,"settings.screen==='full' && settings.focus && getComputedStyle(EJS_emulator.canvas).objectFit==='cover' && getComputedStyle(EJS_emulator.canvas).transform==='none'")),"GBA view has an unwanted zoom");
            capture("studio-fullscreen.png");
            js(app,"settings.fit='integer';el('pref-fit').value='integer';persist();apply()");
            waitJs(app,"(()=>{const r=el('game').querySelector('.ejs_canvas_parent').getBoundingClientRect();return Math.abs(r.width/r.height-1.5)<.01 && Math.abs(r.width*devicePixelRatio/240-Math.round(r.width*devicePixelRatio/240))<.02 && r.width<=innerWidth+1 && r.height<=innerHeight+1})()");
            Thread.sleep(600);capture("studio-integer.png");
            js(app,"settings.fit='integer';settings.orientation='vertical';apply();persist();el('save-shortcut').click()");
            waitJs(app,"innerHeight>innerWidth && el('game').getBoundingClientRect().width>0 && el('game').getBoundingClientRect().height>0");
            require("true".equals(js(app,"getComputedStyle(EJS_emulator.canvas).objectFit==='cover' && document.body.dataset.screen==='full' && buttons.A.getBoundingClientRect().width>0 && buttons.D.getBoundingClientRect().width>0")),"Portrait game or controls disappeared");
            js(app,"EJS_emulator.pause()");Thread.sleep(1000);capture("portrait.png");js(app,"EJS_emulator.play()");
            // The new on-screen save shortcut creates a checkpoint.

            waitJs(app,"!el('load-point').disabled && el('checkpoint-status').textContent.includes('salvo')");
            js(app,"el('all-points').click()");
            waitJs(app,"document.querySelector('#save-history img')?.naturalWidth>0");
            js(app,"historyBox.close();toggleSettings(false)");
            // Exercise production native save persistence and restore before the core starts.
            js(app,"window.persistDone=false;EJS_emulator.gameManager.FS.writeFile('/data/saves/offline-test',new Uint8Array([11,22,33]));EJS_emulator.gameManager.FS.syncfs(false,()=>window.persistDone=true);true");
            waitJs(app,"window.persistDone===true");
            require("true".equals(js(app,"saveGame(false)")),"Native save write failed");
            require("true".equals(js(app,"!!JSON.parse(Android.loadFiles())['offline-test']")),"Native save read failed");
            // Invalid imports must not destroy an existing valid ROM.
            File bad = new File(getTargetContext().getCacheDir(),"invalid.gba");
            try(FileOutputStream out=new FileOutputStream(bad)){out.write(new byte[256]);}
            runOnMainSync(()->app.importRom(Uri.fromFile(bad)));
            Thread.sleep(1500);
            try(FileInputStream previous=new FileInputStream(new File(getTargetContext().getFilesDir(),"game.gba"))){
                byte[] original=new byte[256];require(previous.read(original)==256 && original[0xb2]==(byte)0x96,"Invalid import damaged previous ROM");
            }
            js(app,"leaveGame();true");
            waitJs(app,"!!document.getElementById('continue') && !document.getElementById('saved').hidden");
            require("true".equals(js(app,"el('library-count').textContent==='1' && !el('recent').hidden && el('recent-games').children.length===1 && document.querySelector('[data-id=dourado]').getAttribute('aria-pressed')==='true'")),"Library or theme after returning failed");
            js(app,"openPage('saves')");
            waitJs(app,"document.querySelectorAll('.save-game').length===1 && document.querySelector('.cartridge-status').textContent.includes('Gravado no aparelho') && !!document.querySelector('.save-preview button')");
            capture("saves-page.png");
            js(app,"openPage('home')");
            require("true".equals(js(app,"el('search').value='impossivel';render();!el('list').querySelector('article') && (el('search').value='',document.querySelector('[data-filter=gba]').click(),el('list').querySelectorAll('article').length===1)")),"Search or filter reset failed");
            // Exercise Android's file chooser callback and WebView image decoding.
            android.content.ContentValues imageValues = new android.content.ContentValues();
            imageValues.put(android.provider.MediaStore.Images.Media.DISPLAY_NAME,"firegame-cover-test.png");
            imageValues.put(android.provider.MediaStore.Images.Media.MIME_TYPE,"image/png");
            Uri coverUri = getTargetContext().getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI,imageValues);
            require(coverUri != null,"Cannot create cover test image");
            android.graphics.Bitmap coverBitmap=android.graphics.Bitmap.createBitmap(96,64,android.graphics.Bitmap.Config.ARGB_8888);
            coverBitmap.eraseColor(android.graphics.Color.CYAN);
            for(int y=0;y<64;y++)for(int x=48;x<96;x++)coverBitmap.setPixel(x,y,android.graphics.Color.MAGENTA);
            try(java.io.OutputStream out=getTargetContext().getContentResolver().openOutputStream(coverUri)){coverBitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,out);}
            coverBitmap.recycle();
            java.util.concurrent.atomic.AtomicBoolean chooserOpened=new java.util.concurrent.atomic.AtomicBoolean();
            ActivityMonitor coverMonitor=new ActivityMonitor(){
                @Override public ActivityResult onStartActivity(Intent intent){
                    if(Intent.ACTION_OPEN_DOCUMENT.equals(intent.getAction()) && "image/*".equals(intent.getType())){
                        chooserOpened.set(true);return new ActivityResult(Activity.RESULT_OK,new Intent().setData(coverUri));
                    }
                    return null;
                }
            };
            addMonitor(coverMonitor);
            js(app,"edit(info.id);document.querySelector('#detail input[type=file]').scrollIntoView({block:'center'})");
            Thread.sleep(500);
            double cssWidth=Double.parseDouble(js(app,"innerWidth"));
            double inputX=Double.parseDouble(js(app,"(()=>{const r=document.querySelector('#detail input[type=file]').getBoundingClientRect();return r.left+r.width/2})()"));
            double inputY=Double.parseDouble(js(app,"(()=>{const r=document.querySelector('#detail input[type=file]').getBoundingClientRect();return r.top+r.height/2})()"));
            int[] webLocation=new int[2];runOnMainSync(()->app.web.getLocationOnScreen(webLocation));
            float tapX=(float)(webLocation[0]+inputX*app.web.getWidth()/cssWidth),tapY=(float)(webLocation[1]+inputY*app.web.getWidth()/cssWidth);
            long tapTime=android.os.SystemClock.uptimeMillis();
            android.view.MotionEvent down=android.view.MotionEvent.obtain(tapTime,tapTime,android.view.MotionEvent.ACTION_DOWN,tapX,tapY,0);
            android.view.MotionEvent up=android.view.MotionEvent.obtain(tapTime,tapTime+80,android.view.MotionEvent.ACTION_UP,tapX,tapY,0);
            getUiAutomation().injectInputEvent(down,true);getUiAutomation().injectInputEvent(up,true);down.recycle();up.recycle();
            for(int i=0;i<50&&!chooserOpened.get();i++)Thread.sleep(100);
            require(chooserOpened.get(),"Cover chooser did not open");
            Thread.sleep(1500);
            waitJs(app,"!!el('cover-preview') && !el('cover-preview').parentElement.hidden && !el('save-game-details').disabled");
            require("true".equals(js(app,"(()=>{const c=el('cover-preview');window.coverBefore=c.toDataURL();el('cover-zoom').value=180;el('cover-zoom').dispatchEvent(new Event('input'));el('cover-x').value=0;el('cover-x').dispatchEvent(new Event('input'));return c.toDataURL()!==window.coverBefore})()")),"Cover crop did not change pixels");
            require("true".equals(js(app,"el('cover-center').click();el('cover-x').value==='50' && el('cover-y').value==='50'")),"Cover centering failed");
            js(app,"window.expectedCover=el('cover-preview').toDataURL('image/jpeg',.9);el('cover-preview').scrollIntoView({block:'center'})");Thread.sleep(500);capture("cover-crop.png");
            js(app,"el('save-game-details').click()");
            require("true".equals(js(app,"gameMeta(info.id).cover===window.expectedCover")),"Saved cover differs from preview");
            waitJs(app,"!!gameMeta(info.id).cover && !!el('list').querySelector('.game-cover img')");
            capture("library-covers.png");
            js(app,"window.scrollTo(0,0)");Thread.sleep(500);capture("studio-library.png");
            removeMonitor(coverMonitor);
            getTargetContext().getContentResolver().delete(coverUri,null,null);
            // Export via the production document callback, erase the local records, then import.
            js(app,"el('exp').click()");
            Thread.sleep(1500);
            getUiAutomation().executeShellCommand("input keyevent 4").close();
            File archive=new File(getTargetContext().getCacheDir(),"transfer.zip");
            runOnMainSync(()->app.onActivityResult(13,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(archive))));
            for(int i=0;i<80&&archive.length()<100;i++)Thread.sleep(100);
            Thread.sleep(500);
            try(java.util.zip.ZipFile z=new java.util.zip.ZipFile(archive)){require(z.getEntry("point-0.json")!=null,"Checkpoint missing from export");
                try(java.io.InputStream input=z.getInputStream(z.getEntry("backup.json"))){
                    java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buffer=new byte[8192];int n;
                    while((n=input.read(buffer))!=-1)bytes.write(buffer,0,n);
                    org.json.JSONObject saves=new org.json.JSONObject(bytes.toString("UTF-8")).getJSONObject("saves");
                    String name="mGBA/"+new org.json.JSONObject(app.new Bridge().info()).getString("id")+".srm";
                    require(android.util.Base64.decode(saves.getString(name),0)[0]==90,"Cartridge save missing from exported backup");
                }}
            js(app,"window.erased=false;historyDb().then(db=>{const tx=db.transaction('history','readwrite');tx.objectStore('history').clear();tx.oncomplete=()=>{db.close();window.erased=true}})");
            waitJs(app,"window.erased");
            js(app,"var erasedFiles=JSON.parse(Android.loadFiles());for(const key of Object.keys(erasedFiles)){if(key.endsWith('.srm'))erasedFiles[key]=btoa(String.fromCharCode(0).repeat(atob(erasedFiles[key]).length));}Android.saveFiles(JSON.stringify(erasedFiles))");
            runOnMainSync(()->app.onActivityResult(14,Activity.RESULT_OK,new Intent().setData(Uri.fromFile(archive))));
            js(app,"window.recovered=false;window.checkRecovery=setInterval(async()=>{const db=await historyDb();const count=await query(db,s=>s.count());db.close();if(count){clearInterval(checkRecovery);window.recovered=true}},200)");
            waitJs(app,"window.recovered");
            require("true".equals(js(app,"Object.entries(JSON.parse(Android.loadFiles())).some(([key,value])=>key.endsWith('.srm')&&atob(value).charCodeAt(0)===90)")),"Imported cartridge backup did not restore the saved byte");
            js(app,"Android.play();true");
            waitJs(app,"!!(window.EJS_emulator && EJS_emulator.started && EJS_emulator.gameManager && EJS_emulator.gameManager.getFrameNum()>60)");
            require("true".equals(js(app,"Array.from(EJS_emulator.gameManager.FS.readFile('/data/saves/offline-test')).join(',')==='11,22,33'")),"Save persistence failed");
            require("true".equals(js(app,"settings.sizes.A===160 && settings.sizes.reopen===130 && settings.theme==='dourado' && !el('save-shortcut').hidden")),"Control sizes, shortcut or theme lost after reopening");
            waitJs(app,"!el('load-point').disabled");
            js(app,"el('reopen').click();el('load-point').click()");
            waitJs(app,"el('checkpoint-status').textContent==='Save restaurado.' && el('settings-panel').hidden");
            require("true".equals(js(app,"JSON.parse(Android.deviceStatus()).battery>=-1 && JSON.parse(Android.deviceStatus()).battery<=100")),"Invalid battery indicator");
            js(app,"for(const key of ['hudBattery','hudClock','hudPerformance']){el('pref-'+key).checked=true;el('pref-'+key).dispatchEvent(new Event('input'))}updateHud()");
            waitJs(app,"/^[0-9]+ FPS$/.test(el('hud-performance').textContent)");
            require("true".equals(js(app,"!el('hud-battery').hidden && !el('hud-clock').hidden && /[0-9]{2}:[0-9]{2}/.test(el('hud-clock').textContent)")),"HUD values missing");
            capture("game-indicators.png");
            for(String key:new String[]{"hudBattery","hudClock","hudPerformance"}){
                js(app,"el('pref-"+key+"').checked=false;el('pref-"+key+"').dispatchEvent(new Event('input'))");
                require("true".equals(js(app,"read(profileKey,{})."+key+"===false")),"HUD preference not saved");
            }
            require("true".equals(js(app,"el('game-hud').hidden")),"All-hidden HUD still visible");
            // Destructive actions must be cancellable, scoped, and leave cartridge saves intact.
            js(app,"window.bulkSeed=false;saveQuery('readwrite',s=>s.put({game:'other-rom-test',time:123,bytes:new Uint8Array([1])})).then(()=>window.bulkSeed=true);window.batteryBefore=Android.loadFiles();window.profileBefore=localStorage.getItem(profileKey);historyView()");
            waitJs(app,"window.bulkSeed && !!el('erase-all-saves')");
            js(app,"el('erase-all-saves').click();el('cancel-erase-saves').click();window.cancelPreserved=false;checkpoint().then(p=>window.cancelPreserved=!!p)");
            waitJs(app,"window.cancelPreserved && !!el('erase-all-saves')");
            js(app,"el('erase-all-saves').click();el('confirm-erase-saves').click()");
            waitJs(app,"!checkpointBusy && !hasCheckpoint && !!el('erase-all-saves')");
            js(app,"window.otherPreserved=false;saveQuery('readonly',s=>s.get(['other-rom-test',123])).then(p=>window.otherPreserved=!!p)");
            waitJs(app,"window.otherPreserved");
            require("true".equals(js(app,"Android.loadFiles()===window.batteryBefore && localStorage.getItem(profileKey)===window.profileBefore && el('load-point').disabled")),"Bulk erase damaged cartridge or profile");
            js(app,"el('erase-all-saves').click();el('erase-scope').value='all';el('confirm-erase-saves').click()");
            waitJs(app,"!checkpointBusy && !!el('erase-all-saves')");
            js(app,"window.noPoints=false;saveQuery('readonly',s=>s.count()).then(n=>window.noPoints=n===0)");
            waitJs(app,"window.noPoints");
            require("true".equals(js(app,"Android.loadFiles()===window.batteryBefore")),"All-game erase damaged cartridge save");
            capture("save-manager.png");
            js(app,"historyBox.close();leaveGame()");
            waitJs(app,"!!el('library-count')");
            capture("library-redesign.png");
            fullBackupTests(app);
            status.putString("stream","\nOffline ROM import, >120 emulated frames, reopen, invalid import rollback and persistent saves passed.\n");
            sendStatus(0,status);
            Bundle result=new Bundle();result.putString("stream","\nOK (1 test)\n"); finish(Activity.RESULT_OK,result);
        } catch (Throwable failure) {
            status.putString("stack",android.util.Log.getStackTraceString(failure)); sendStatus(-2,status);
            Bundle result=new Bundle(); result.putString("shortMsg",failure.toString()); result.putString("stream","\nFAILURES!!!\n"+android.util.Log.getStackTraceString(failure)); finish(Activity.RESULT_OK,result);
        } finally { if(activity!=null){final Activity app=activity;runOnMainSync(app::finish);} }
    }
}

