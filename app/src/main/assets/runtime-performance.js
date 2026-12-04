// RetroArch sizes its WebGL drawing buffer from ResizeObserver physical pixels.
// A GBA frame is 240x160: rendering a phone-sized buffer adds no game detail.
// Only the core canvas observation is changed; CSS sizing and control hitboxes
// keep the real viewport and devicePixelRatio. DS keeps its original path.
if (!isDS) {
 // Emscripten copies preMainLoop at initialization, so install this through
 // the runtime factory before the core is instantiated, not after game start.
 let factory;
 Object.defineProperty(window,'EJS_Runtime',{configurable:true,get:()=>factory,set:runtime=>{
  factory=options=>{
   const before=options.preMainLoop;
   options.preMainLoop=()=>{
    before?.();
    const core=window.EJS_emulator,state=core?.fireGameRender;if(!state)return;
    const speed=core.isFastForward?Number(settings.speed):1;
    if(state.speed!==speed){state.speed=speed;state.index=0;}
    state.draw=state.index++%speed===0;
    if(state.draw)state.drawn++;else state.skipped++;
   };
   return runtime(options);
  };
 }});
 const getContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  if(this===window.EJS_emulator?.canvas&&['webgl','webgl2','experimental-webgl'].includes(type))
   options={...options,preserveDrawingBuffer:true};
  return getContext.call(this,type,options);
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

window.installGameRenderer=core=>{
 if(isDS||core.fireGameRender)return;
 const gl=core.canvas.getContext('webgl2')||core.canvas.getContext('webgl');
 if(!gl)return;
 const state=core.fireGameRender={draw:true,index:0,speed:1,drawn:0,skipped:0};
 // Texture uploads and all emulated CPU/audio/input work still run every frame.
 // Only presentation commands are omitted between visible fast-forward frames.
 for(const name of ['clear','drawArrays','drawElements','flush','finish','blitFramebuffer']){
  if(typeof gl[name]!=='function')continue;
  const call=gl[name].bind(gl);gl[name]=(...args)=>{if(state.draw)return call(...args)};
 }
};

// Opt-in instrumentation only. Normal gameplay adds no audio callback work.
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
