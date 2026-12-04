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
