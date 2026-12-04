// RetroArch sizes its WebGL drawing buffer from ResizeObserver physical pixels.
// A GBA frame is 240x160: rendering a phone-sized buffer adds no game detail.
// Only the core canvas observation is changed; CSS sizing and control hitboxes
// keep the real viewport and devicePixelRatio. DS keeps its original path.
if (!isDS) {
 const NativeResizeObserver=window.ResizeObserver;
 window.ResizeObserver=class extends NativeResizeObserver {
  constructor(callback){
   super((entries,observer)=>callback(entries.map(entry=>{
    if(entry.target!==window.EJS_emulator?.canvas)return entry;
    const size=Object.freeze({inlineSize:480,blockSize:320});
    return {target:entry.target,contentRect:new DOMRectReadOnly(0,0,480/devicePixelRatio,320/devicePixelRatio),
     contentBoxSize:[{inlineSize:480/devicePixelRatio,blockSize:320/devicePixelRatio}],
     borderBoxSize:entry.borderBoxSize,devicePixelContentBoxSize:[size]};
   }),observer));
  }
 };
}

// Opt-in instrumentation only. Normal gameplay adds no audio callback work.
let diagnosticRunning=false;
window.startPerformanceDiagnostic=()=>{
 const core=window.EJS_emulator;if(diagnosticRunning||!core?.started)return;
 diagnosticRunning=true;toggleSettings(false);
 const banner=document.createElement('aside');banner.id='diagnostic-banner';banner.style.cssText='position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:29;padding:8px 14px;border-radius:10px;background:#10151fee;color:white;font:12px system-ui;pointer-events:none;white-space:nowrap';document.body.append(banner);
 const began=performance.now(),samples=[];let last=began,frame=core.gameManager.getFrameNum(),touches=0,longTasks=0,longTaskMs=0,observer;
 const touched=()=>touches++;document.addEventListener('pointerdown',touched,true);
 try{observer=new PerformanceObserver(list=>{for(const item of list.getEntries()){longTasks++;longTaskMs+=item.duration}});observer.observe({entryTypes:['longtask']})}catch{}
 const timer=setInterval(()=>{
  const now=performance.now(),next=core.gameManager.getFrameNum(),dt=now-last;
  const al=core.Module.AL,context=al?.currentCtx,queues=context?Object.values(context.sources).filter(source=>source.state===4114).map(source=>{
   const end=Math.max(context.audioCtx.currentTime,...source.audioQueue.map(buffer=>buffer._startTime+buffer._duration));return (end-context.audioCtx.currentTime)*1000;
  }):[];
  samples.push({fps:(next-frame)*1000/dt,delay:Math.max(0,dt-250),queuedMs:queues.length?Math.min(...queues):null,audioState:context?.audioCtx.state||'indisponível'});last=now;frame=next;
  banner.textContent='Diagnóstico · ande e use A · '+Math.max(0,20-Math.floor((now-began)/1000))+' s';
  if(now-began<20000)return;
  clearInterval(timer);observer?.disconnect();document.removeEventListener('pointerdown',touched,true);diagnosticRunning=false;
  const average=key=>samples.reduce((sum,sample)=>sum+sample[key],0)/samples.length;
  let gl,gpu;try{gl=core.canvas.getContext('webgl2')||core.canvas.getContext('webgl');gpu=gl?.getExtension('WEBGL_debug_renderer_info')}catch{}
  const report={fireGame:'4.2-diagnostico',device:JSON.parse(Android.diagnosticDevice()),system:isDS?'DS':'GBA',speed:settings.speed,durationMs:Math.round(now-began),touches,
   fpsAverage:+average('fps').toFixed(1),fpsMinimum:+Math.min(...samples.map(sample=>sample.fps)).toFixed(1),maxEventDelayMs:Math.round(Math.max(...samples.map(sample=>sample.delay))),longTasks,longTaskMs:Math.round(longTaskMs),
   audioState:context?.audioCtx.state,audioSampleRate:context?.audioCtx.sampleRate,audioBaseLatency:context?.audioCtx.baseLatency,emptyAudioQueueSamples:samples.filter(sample=>sample.queuedMs!==null&&sample.queuedMs<1).length,
   samples: samples.map(sample=>({fps:+sample.fps.toFixed(1),delay:Math.round(sample.delay),queuedMs:sample.queuedMs===null?null:Math.round(sample.queuedMs)})),
   canvas:[core.canvas.width,core.canvas.height],viewport:[innerWidth,innerHeight,devicePixelRatio],renderer:gl?gl.getParameter(gpu?gpu.UNMASKED_RENDERER_WEBGL:gl.RENDERER):'indisponível',filter:core.canvas.style.filter,fit:settings.fit,saveInterval:settings.interval,duplicateAutosave:!!core.saveSaveInterval};
  window.lastPerformanceReport=JSON.stringify(report);Android.copyDiagnostic(window.lastPerformanceReport);banner.textContent='Diagnóstico copiado. Cole na conversa.';setTimeout(()=>banner.remove(),7000);
 },250);
 window.addEventListener('pagehide',()=>{clearInterval(timer);observer?.disconnect();document.removeEventListener('pointerdown',touched,true);banner.remove();diagnosticRunning=false},{once:true});
};

if(localStorage.getItem('fire-game-audio-probe')==='1'){
 window.audioProbe={sources:0,sounding:0,gaps:0,maxGapMs:0,lastEnd:0};
 const NativeAudioContext=window.AudioContext;
 window.AudioContext=class extends NativeAudioContext{
  createBufferSource(){
   const source=super.createBufferSource(),start=source.start.bind(source),context=this;
   source.start=(when=0,...args)=>{
    const begin=Math.max(when,context.currentTime),duration=source.buffer?.duration||0;
    const gap=begin-audioProbe.lastEnd;
    if(audioProbe.lastEnd&&gap>.005){audioProbe.gaps++;audioProbe.maxGapMs=Math.max(audioProbe.maxGapMs,gap*1000)}
    audioProbe.lastEnd=begin+duration/Math.max(.01,source.playbackRate.value);audioProbe.sources++;
    const samples=source.buffer?.getChannelData(0);
    if(samples?.some(value=>Math.abs(value)>.001))audioProbe.sounding++;
    return start(when,...args);
   };
   return source;
  }
 };
}
