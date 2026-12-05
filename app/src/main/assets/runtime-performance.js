// RetroArch sizes its WebGL drawing buffer from ResizeObserver physical pixels.
// A GBA frame is 240x160: rendering a phone-sized buffer adds no game detail.
// Only the core canvas observation is changed; CSS sizing and control hitboxes
// keep the real viewport and devicePixelRatio. DS keeps its original path.
if (!isDS) {
 const nativeContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,options){
  const gl=nativeContext.call(this,kind,options);
  if(this!==window.EJS_emulator?.canvas||!gl||!['webgl','webgl2','experimental-webgl'].includes(kind)||this.fireGameColor)return gl;
  const state=this.fireGameColor={gl,programs:new Map(),enabled:false,brightness:1,saturation:1,errors:[]};
  state.update=program=>{
   const uniform=state.programs.get(program);if(!uniform)return;
   const brightness=state.enabled?state.brightness:1,saturation=state.enabled?state.saturation:1;
   if(uniform.brightness===brightness&&uniform.saturation===saturation)return;
   gl.uniform2f(uniform.location,brightness,saturation);uniform.brightness=brightness;uniform.saturation=saturation;
  };
  const originals=new WeakMap(),adjusted=new WeakSet();
  const shaderSource=gl.shaderSource.bind(gl),compile=gl.compileShader.bind(gl),link=gl.linkProgram.bind(gl),use=gl.useProgram.bind(gl);
  gl.shaderSource=(shader,source)=>{
   const sample=/(gl_FragColor|FragColor)\s*=\s*vec4\s*\(\s*(texture(?:2D)?\s*\(\s*Texture\s*,\s*tex_coord\s*\))\.rgb\s*,\s*1\.0\s*\)/;
   const match=source.match(sample),mains=match?[...source.slice(0,match.index).matchAll(/void\s+main\s*\(/g)]:[];
   if(gl.getShaderParameter(shader,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER&&mains.length){
    originals.set(shader,source);adjusted.add(shader);
    const position=mains[mains.length-1].index;
    source=(source.slice(0,position)+'uniform vec2 fireGameColor;\nvec3 fireGameAdjust(vec3 c){c*=fireGameColor.x;float l=dot(c,vec3(0.213,0.715,0.072));return mix(vec3(l),c,fireGameColor.y);}\n'+source.slice(position))
     .replace(sample,'$1 = vec4(fireGameAdjust($2.rgb),1.0)');
   }
   shaderSource(shader,source);
  };
  gl.compileShader=shader=>{
   compile(shader);
   if(adjusted.has(shader)&&!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    state.errors.push(gl.getShaderInfoLog(shader));shaderSource(shader,originals.get(shader));compile(shader);adjusted.delete(shader);
   }
  };
  gl.linkProgram=program=>{
   link(program);
   if(gl.getProgramParameter(program,gl.LINK_STATUS)&&gl.getAttachedShaders(program).some(shader=>adjusted.has(shader))){
    const location=gl.getUniformLocation(program,'fireGameColor');if(location!==null)state.programs.set(program,{location});
    queueMicrotask(()=>window.refreshCanvasImage?.());
   }
  };
  gl.useProgram=program=>{use(program);state.update(program)};
  // A canvas with preserveDrawingBuffer=false can be empty between frames.
  // Sample the side colors once, immediately after a draw to the screen.
  for(const name of ['drawArrays','drawElements','blitFramebuffer']){
   if(typeof gl[name]!=='function')continue;
   const draw=gl[name].bind(gl);
   gl[name]=(...args)=>{
    const result=draw(...args),capture=window.captureNextGameFrame;
    if(capture&&gl.getParameter(gl.FRAMEBUFFER_BINDING)===null){window.captureNextGameFrame=null;capture();}
    return result;
   };
  }
  return gl;
 };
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

window.applyGameColor=(canvas,preferences)=>{
 const state=canvas.fireGameColor;if(!state)return false;
 state.enabled=state.programs.size>0&&preferences.filter==='original';
 state.brightness=Number(preferences.brightness)/100;state.saturation=Number(preferences.saturation)/100;
 state.update(state.gl.getParameter(state.gl.CURRENT_PROGRAM));
 return state.enabled;
};

// Opt-in instrumentation only. Normal gameplay adds no audio callback work.
let diagnosticRunning=false;
window.recordStartupPerformance=core=>{
 const began=performance.now(),first=core.gameManager.getFrameNum();let last=began,frame=first;
 const report=window.startupPerformance={startedAtMs:Math.round(began),samples:[]};
 const timer=setInterval(()=>{
  const now=performance.now(),next=core.gameManager.getFrameNum();
  report.samples.push({atMs:Math.round(now-began),fps:+((next-frame)*1000/(now-last)).toFixed(1),delayMs:Math.round(Math.max(0,now-last-250)),speed:settings.speed});last=now;frame=next;
  if(now-began>=8000||document.hidden){clearInterval(timer);report.fpsAverage=+((next-first)*1000/(now-began)).toFixed(1);report.hidden=document.hidden;}
 },250);
 window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
};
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
  const report={fireGame:'4.3',device:JSON.parse(Android.diagnosticDevice()),system:isDS?'DS':'GBA',speed:settings.speed,durationMs:Math.round(now-began),touches,startup:window.startupPerformance,
   fpsAverage:+average('fps').toFixed(1),fpsMinimum:+Math.min(...samples.map(sample=>sample.fps)).toFixed(1),maxEventDelayMs:Math.round(Math.max(...samples.map(sample=>sample.delay))),longTasks,longTaskMs:Math.round(longTaskMs),
   audioState:context?.audioCtx.state,audioSampleRate:context?.audioCtx.sampleRate,audioBaseLatency:context?.audioCtx.baseLatency,emptyAudioQueueSamples:samples.filter(sample=>sample.queuedMs!==null&&sample.queuedMs<1).length,
   samples: samples.map(sample=>({fps:+sample.fps.toFixed(1),delay:Math.round(sample.delay),queuedMs:sample.queuedMs===null?null:Math.round(sample.queuedMs)})),
   colorPipeline:core.canvas.fireGameColor?.programs.size?'shader':'css',colorErrors:core.canvas.fireGameColor?.errors||[],canvas:[core.canvas.width,core.canvas.height],viewport:[innerWidth,innerHeight,devicePixelRatio],renderer:gl?gl.getParameter(gpu?gpu.UNMASKED_RENDERER_WEBGL:gl.RENDERER):'indisponível',filter:core.canvas.style.filter,fit:settings.fit,saveInterval:settings.interval,duplicateAutosave:!!core.saveSaveInterval};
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
