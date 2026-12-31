/* Desenho dos controles: usado no jogo, na escolha de design e na prévia dos temas */
'use strict';
const DESIGNS=[['disco','Disco'],['cruz','Cruz clássica'],['arcade','Arcade'],['vidro','Vidro fosco'],['retro','Retrô GBA'],['mini','Minimalista'],['neon','Neon'],['setas','Setas separadas']];
const FINISH=[['acetinado','Acetinado'],['brilhante','Brilhante'],['fosco','Fosco'],['contorno','Contorno']];
const PLUS='M39 4H61Q67 4 67 10V33H90Q96 33 96 39V61Q96 67 90 67H67V90Q67 96 61 96H39Q33 96 33 90V67H10Q4 67 4 61V39Q4 33 10 33H33V10Q33 4 39 4Z';
const arrows=(d,extra='')=>[['u',0],['r',90],['d',180],['l',270]].map(([k,a])=>`<g class="ar ${k}" transform="rotate(${a} 50 50)">${extra}<path d="${d}"/></g>`).join('');
const TRI='M50 11.500L57.500 22.500H42.500Z', CHEV='M41 21L50 12L59 21';
const grad=(id,x,y,...st)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x}" y2="${y}">${st.map(([o,c])=>`<stop offset="${o}" style="stop-color:${c}"/>`).join('')}</linearGradient>`;
const DP={
 disco:()=>`<defs>${grad('dkA',0,1,[0,'var(--k1)'],[1,'var(--k3)'])}${grad('dkB',0,1,[0,'#ffffff66'],[.35,'#ffffff14'],[1,'#ffffff08'])}<radialGradient id="dkC"><stop offset=".3" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <circle class="base" cx="50" cy="50" r="48.500" fill="url(#dkA)"/><circle cx="50" cy="50" r="47.800" fill="none" stroke="url(#dkB)" stroke-width="1.200"/><g class="tilt"><circle cx="50" cy="50" r="38" fill="url(#dkC)"/><circle class="lit" cx="50" cy="50" r="47" fill="none"/>${arrows(TRI)}<circle cx="50" cy="50" r="10" fill="#0a0a0c"/><path d="M41 54A10 10 0 0 0 59 54" fill="none" stroke="#ffffff2e" stroke-width="1"/></g>`,
 cruz:()=>`<defs>${grad('czA',.6,1,[0,'var(--s1)'],[.55,'var(--s2)'],[1,'var(--s3)'])}${grad('czB',0,1,[0,'#fff'],[.5,'#ffffff55'],[1,'#ffffff00'])}</defs><path d="${PLUS}" transform="translate(0 3.500)" fill="#07080d" opacity=".62"/><g class="tilt"><path d="${PLUS}" transform="translate(0 1.600)" fill="var(--s4)"/><path class="base" d="${PLUS}" fill="url(#czA)"/><path d="${PLUS}" fill="none" stroke="url(#czB)" stroke-width="1"/><circle cx="50" cy="50" r="10.500" fill="#101118"/><path d="M40.500 54A10.500 10.500 0 0 0 59.500 54" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>${arrows(TRI)}</g>`,
 arcade:()=>`<defs>${grad('acA',0,1,[0,'var(--k1)'],[1,'var(--k3)'])}<radialGradient id="acB" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".16" style="stop-color:color-mix(in srgb,var(--fc) 55%,#fff)"/><stop offset=".55" style="stop-color:var(--fc)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--fc) 45%,#000)"/></radialGradient></defs>
  <rect class="base" x="2" y="2" width="96" height="96" rx="21" fill="url(#acA)"/><rect x="2.600" y="2.600" width="94.800" height="94.800" rx="20.500" fill="none" stroke="#ffffff30" stroke-width="1"/><rect x="24" y="24" width="52" height="52" rx="17" fill="#08090c"/><rect x="24" y="24.600" width="52" height="52" rx="17" fill="none" stroke="#ffffff1f"/>${arrows(TRI)}<ellipse class="sh" cx="50" cy="56" rx="19" ry="17" fill="#000" opacity=".5"/><circle class="ball" cx="50" cy="50" r="20" fill="url(#acB)"/>`,
 vidro:()=>`<defs>${grad('vdA',0,1,[0,'#ffffff5c'],[.5,'#ffffff24'],[1,'#ffffff30'])}${grad('vdB',0,1,[0,'#ffffffd0'],[1,'#ffffff2e'])}</defs><circle class="base" cx="50" cy="50" r="48" fill="url(#vdA)" stroke="url(#vdB)" stroke-width="1.200"/><path d="M12 38A40 40 0 0 1 88 38Q50 22 12 38Z" fill="#fff" opacity=".2"/><g class="tilt"><circle class="lit" cx="50" cy="50" r="46" fill="none"/>${arrows(TRI)}<circle cx="50" cy="50" r="9" fill="#ffffff2e" stroke="#ffffff66"/></g>`,
 retro:()=>`<defs>${grad('rtA',.4,1,[0,'#5b5d68'],[.5,'#3d3f49'],[1,'#26272f'])}</defs><circle class="base" cx="50" cy="50" r="48.500" fill="#00000052"/><circle cx="50" cy="50" r="48" fill="none" stroke="#ffffff16"/><g transform="translate(50 50) scale(.88) translate(-50 -50)"><path d="${PLUS}" transform="translate(0 3.500)" fill="#000" opacity=".6"/><g class="tilt"><path d="${PLUS}" fill="url(#rtA)"/><path d="${PLUS}" fill="none" stroke="#ffffff38" stroke-width=".9"/><circle cx="50" cy="50" r="12" fill="#2b2c34" stroke="#0007"/>${arrows(TRI,'<path class="gv" d="M39 27.500H61M39 31H61"/>')}</g></g>`,
 mini:()=>`<circle class="base" cx="50" cy="50" r="48" fill="#0000001f" stroke="#ffffff4d" stroke-width=".9"/><g class="tilt">${arrows(CHEV)}<circle cx="50" cy="50" r="2.600" fill="#ffffff80"/></g>`,
 neon:()=>`<circle class="base" cx="50" cy="50" r="46" fill="#05060bb8"/><circle class="gl" cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/><g class="tilt"><circle class="gl" cx="50" cy="50" r="11" stroke-width="1.500"/>${arrows(CHEV)}</g>`,
 setas:()=>`<defs>${grad('stA',0,1,[0,'var(--k1)'],[1,'var(--k3)'])}</defs>${arrows('M50 14L57 24H43Z','<rect x="33.500" y="5.500" width="33" height="29" rx="8" fill="#000" opacity=".55"/><rect class="cap" x="33.500" y="3" width="33" height="29" rx="8" fill="url(#stA)" stroke="#ffffff30" stroke-width=".9"/>')}`
};
const padKey=(k,design,inner,st='',lab='',cls='')=>{
 if(k==='dp')return `<div class="k dp ${design}" data-k="dp" ${lab} style="${st}"><div class="f"><svg viewBox="0 0 100 100" aria-hidden="true">${(DP[design]||DP.disco)()}</svg></div></div>`;
 const t=k.length===1&&'abxy'.includes(k)?'rd':['l','r','select','start'].includes(k)?'rc':'tl';
 return `<button class="k ${t} k-${k} ${cls}" data-k="${k}" ${lab} style="${st}"><span class="f">${inner}</span></button>`};
/* miniatura fiel de um controle inteiro */
function padPreview(design,h=88,o={}){const p=(k,x,y,w,hh,t)=>padKey(k,design,t,`${x};top:${y*h}px;width:${w*h}px;height:${hh*h}px;--sz:${hh*h}px`,'aria-hidden="true"').replace(/<(\/?)button/g,'<$1div');
 return `<div class="ctl pvw d-${design}" style="height:${h}px;--op:1">${o.full?p('l',`left:${.33*h}px`,.14,.36,.16,'L')+p('r',`left:calc(100% - ${.33*h}px)`,.14,.36,.16,'R'):''}${p('dp',`left:${.44*h}px`,o.full?.62:.5,o.full?.6:.72,o.full?.6:.72)}${p('b',`left:calc(100% - ${.62*h}px)`,.68,.32,.32,'B')}${p('a',`left:calc(100% - ${.25*h}px)`,o.full?.46:.38,.32,.32,'A')}${o.full?p('select',`left:calc(50% - ${.17*h}px)`,.88,.3,.12,'Select')+p('start',`left:calc(50% + ${.17*h}px)`,.88,.3,.12,'Start'):''}</div>`}
const designGallery=(cur,attr)=>`<div class="hs gal">${DESIGNS.map(([id,n])=>`<button class="gc ${id===cur?'on':''}" ${attr}="${id}" aria-pressed="${id===cur}">${padPreview(id)}<span>${n}</span></button>`).join('')}</div>`;

/* ---------- filtros de imagem ---------- */
/* id, nome, intensidade inicial (0 = sem controle), CSS em função de t, sombra por cima em função de (t, tamanho do pixel) */
const FX=[
 ['none','Original',0],
 ['lcd','LCD',45,null,(t,p)=>`linear-gradient(rgba(0,0,0,${.62*t}) ${p*.2}px,transparent 0) 0 0/${p}px ${p}px,linear-gradient(90deg,rgba(0,0,0,${.62*t}) ${p*.2}px,transparent 0) 0 0/${p}px ${p}px`],
 ['crt','CRT',0,null,(t,p)=>`radial-gradient(130% 120% at 50% 50%,transparent 62%,rgba(0,0,0,.5))`],
 ['mono','Monocromática',100,t=>`grayscale(${t})`],
 ['quente','Quente',55,t=>`sepia(${t*.6}) saturate(${1+t*.45})`],
 ['fria','Fria',55,t=>`hue-rotate(${t*14}deg) saturate(${1-t*.18}) brightness(${1+t*.03})`,t=>`linear-gradient(rgba(70,130,255,${t*.13}),rgba(70,130,255,${t*.13}))`],
 ['suave','Suavização',0],
 ['nitidez','Nitidez',40],
 ['hq','Contornos suaves',0],
 ['vivida','Vívida',60,t=>`saturate(${1+t*.9}) contrast(${1+t*.12})`],
 ['gb','Game Boy',100,t=>`grayscale(${t}) sepia(${t}) hue-rotate(${t*42}deg) saturate(${1+t*1.6}) contrast(${1+t*.08}) brightness(${1-t*.06})`],
 ['sepia','Foto antiga',80,t=>`sepia(${t}) contrast(${1-t*.08})`,t=>`radial-gradient(120% 110% at 50% 50%,transparent 55%,rgba(40,20,0,${.45*t}))`],
 ['cinema','Cinema',60,t=>`contrast(${1+t*.22}) saturate(${1-t*.22})`,t=>`radial-gradient(120% 115% at 50% 50%,transparent 50%,rgba(0,0,0,${.6*t}))`],
 ['scan','Linhas de TV',45,null,(t,p)=>`repeating-linear-gradient(0deg,rgba(0,0,0,${.75*t}) 0 ${p/2}px,transparent ${p/2}px ${p}px)`]
];
const fxOf=id=>FX.find(f=>f[0]===id)||FX[0];
/* realce de contorno calculado sobre os pixels originais */
const SHARP=t=>({shader:{type:'text',value:'shaders = 1\nshader0 = "nitidez.glsl"\nfilter_linear0 = false\n'},resources:[{name:'nitidez.glsl',type:'text',value:`#if defined(VERTEX)
#if __VERSION__ >= 130
#define VARY out
#define ATTR in
#else
#define VARY varying
#define ATTR attribute
#endif
ATTR vec4 VertexCoord;
ATTR vec4 TexCoord;
VARY vec2 uv;
uniform mat4 MVPMatrix;
void main(){gl_Position=MVPMatrix*VertexCoord;uv=TexCoord.xy;}
#elif defined(FRAGMENT)
#if __VERSION__ >= 130
#define VARY in
#define TEX texture
out vec4 FragColor;
#else
#define VARY varying
#define FragColor gl_FragColor
#define TEX texture2D
#endif
#ifdef GL_ES
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#endif
VARY vec2 uv;
uniform vec2 TextureSize;
uniform sampler2D Texture;
void main(){vec2 p=1.0/TextureSize;vec3 c=TEX(Texture,uv).rgb;
vec3 n=TEX(Texture,uv+vec2(p.x,0.0)).rgb+TEX(Texture,uv-vec2(p.x,0.0)).rgb+TEX(Texture,uv+vec2(0.0,p.y)).rgb+TEX(Texture,uv-vec2(0.0,p.y)).rgb;
FragColor=vec4(clamp(c+(c-n*0.25)*${(t*1.1).toFixed(3)},0.0,1.0),1.0);}
#endif
`}]});
