const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('app/src/main/assets/runtime-performance.js','utf8');
function harness(fail=false){
 const uniforms=[],shader={},program={};let current=null,code='',compiled=false;
 let drawn=false;
 const gl={FRAGMENT_SHADER:1,SHADER_TYPE:2,COMPILE_STATUS:3,LINK_STATUS:4,CURRENT_PROGRAM:5,FRAMEBUFFER_BINDING:6,
 shaderSource:(_,value)=>code=value,compileShader:()=>compiled=!(fail&&code.includes('fireGameAdjust')),
 getShaderParameter:(_,name)=>name===2?1:compiled,getShaderInfoLog:()=> 'test compile failure',
 linkProgram:()=>{},getProgramParameter:()=>true,getAttachedShaders:()=>[shader],
 getUniformLocation:()=>({}),useProgram:value=>current=value,getParameter:key=>key===6?null:current,drawArrays:()=>drawn=true,
 uniform2f:(_,brightness,saturation)=>uniforms.push([brightness,saturation])};
 class Canvas{getContext(){return gl}} class ResizeObserver{constructor(){} }
 const canvas=new Canvas(),window={EJS_emulator:{canvas},ResizeObserver};
 const context={window,HTMLCanvasElement:Canvas,isDS:false,localStorage:{getItem:()=>null},queueMicrotask:()=>{},Map,WeakMap,WeakSet,performance:{},Object};
 vm.runInNewContext(source,context);canvas.getContext('webgl2');
 return {gl,shader,program,canvas,window,uniforms,code:()=>code,drawn:()=>drawn};
}
for(const output of ['gl_FragColor','FragColor']){
 const h=harness();const input=`precision mediump float;uniform sampler2D Texture;varying vec2 tex_coord;void main(){${output}=vec4(texture2D(Texture,tex_coord).rgb,1.0);}`;
 h.gl.shaderSource(h.shader,input);h.gl.compileShader(h.shader);h.gl.linkProgram(h.program);h.gl.useProgram(h.program);
 assert(h.code().includes('fireGameAdjust(texture2D(Texture,tex_coord).rgb)'));
 assert.equal(h.window.applyGameColor(h.canvas,{brightness:90,saturation:110,filter:'original'}),true);
 assert.deepEqual(h.uniforms.at(-1),[.9,1.1]);const count=h.uniforms.length;h.gl.useProgram(h.program);assert.equal(h.uniforms.length,count,'unchanged colors need no per-frame uniform upload');
 assert.equal(h.window.applyGameColor(h.canvas,{brightness:90,saturation:110,filter:'mono'}),false);assert.deepEqual(h.uniforms.at(-1),[1,1]);
 let captures=0;h.window.captureNextGameFrame=()=>{assert(h.drawn());captures++};h.gl.drawArrays();h.gl.drawArrays();assert.equal(captures,1,'side colors capture once, after rendering');
}
const h=harness(true),input='precision mediump float;uniform sampler2D Texture;varying vec2 tex_coord;void main(){gl_FragColor=vec4(texture2D(Texture,tex_coord).rgb,1.0);}';
h.gl.shaderSource(h.shader,input);h.gl.compileShader(h.shader);h.gl.linkProgram(h.program);assert.equal(h.code(),input);assert.equal(h.window.applyGameColor(h.canvas,{brightness:90,saturation:110,filter:'original'}),false);
console.log('Color settings, cached uniforms, other-filter isolation and compile fallback passed.');
