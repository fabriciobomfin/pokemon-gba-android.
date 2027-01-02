/* Multi Emulator — base compartilhada: temas, preferências, banco e utilidades */
'use strict';
const VERSION='8.3.0';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const N=window.LagannNative||null; // ponte Android (ausente no navegador)

/* ---------- ícones ---------- */
const P={
 books:'<path d="M5 4v16M9 4v16M5 4h4M5 20h4M13 4.6l3.6-.9 4 15.4-3.7 1z"/><path d="M12 4v16H9"/>',
 save:'<path d="M4 4h13l3 3v13H4z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
 sliders:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--ic,#161616)"/><circle cx="15" cy="12" r="2" fill="var(--ic,#161616)"/><circle cx="9" cy="18" r="2" fill="var(--ic,#161616)"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M10.3 3h3.4l.5 2.6 1.6.9 2.5-.9 1.7 3-2 1.7v1.9l2 1.7-1.7 3-2.5-.9-1.6.9-.5 2.6h-3.4l-.5-2.6-1.6-.9-2.5.9-1.7-3 2-1.7v-1.9l-2-1.7 1.7-3 2.5.9 1.6-.9z"/>',
 undo:'<path d="M4 5v5h5"/><path d="M4.6 10A8 8 0 1 1 5 15.8"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.500.4-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.500" r="1"/><circle cx="16" cy="10" r="1"/>',
 play:'<path d="M7 4.500l12 7.500-12 7.500z"/>', pause:'<path d="M8 5v14M16 5v14"/>',
 plus:'<path d="M12 4v16M4 12h16"/>', search:'<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l6 6"/>',
 list:'<path d="M4 6h16M4 12h16M4 18h16"/>', grid:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
 star:'<path d="M12 3l2.700 6 6.300.6-4.800 4.300 1.500 6.400L12 17l-5.700 3.300 1.500-6.400L3 9.600 9.300 9z"/>',
 doc:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 10h7M9 14h7M9 18h5"/>', pad:'<path d="M7 8h10a4 4 0 0 1 4 4l.5 4.500a2.200 2.200 0 0 1-4 1.300L15.500 15h-7l-2 2.800a2.200 2.200 0 0 1-4-1.300L3 12a4 4 0 0 1 4-4z"/><path d="M8 10.500v3M6.500 12h3M16 11v.1M17.500 13v.1"/>',
 rew:'<path d="M11 6l-7 6 7 6zM20 6l-7 6 7 6z"/>', vol:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>', exit:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', rot:'<rect x="8" y="3" width="8" height="13" rx="2"/><path d="M4 14a8 8 0 0 0 8 6.500M12 20.500l-2.500-2M12 20.500l-2 2"/>', img:'<path d="M4 5h16v14H4z"/><path d="M4 16l5-5 4 4 3-3 4 4"/><circle cx="15.500" cy="9" r="1.300"/>', info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.1"/>', medal:'<path d="M8 3l4 6 4-6M5.500 3h13"/><circle cx="12" cy="15" r="6"/><path d="M12 12.500l.9 1.700 1.900.2-1.400 1.300.4 1.900-1.800-1-1.800 1 .4-1.900-1.400-1.300 1.900-.2z"/>', dex:'<rect x="4" y="3.500" width="16" height="17" rx="3"/><circle cx="9" cy="9" r="2.300"/><path d="M14 7.500h3M14 10.500h3M7.500 15h9M7.500 17.500h5"/>', left:'<path d="M15 5l-7 7 7 7"/>', x:'<path d="M5 5l14 14M19 5L5 19"/>', dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', cam:'<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.500"/>'
};
const ico=(n,c='')=>`<svg class="ico ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ---------- cores ---------- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return hex(a.map((v,i)=>v+(b[i]-v)*t))};
const rgba=(h,a)=>`rgba(${rgb(h).join(',')},${a})`;
const lum=h=>{const[r,g,b]=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};

/* ---------- texturas: t = intensidade 0..1 ---------- */
const TX={
 orbita:(c,t)=>`repeating-radial-gradient(circle at 12% 130%,transparent 0 21px,${rgba(c,.2*t)} 22px 23px)`,
 beams:(c,t)=>`linear-gradient(118deg,transparent 0 30%,${rgba(c,.24*t)} 31% 42%,transparent 43% 58%,${rgba(c,.14*t)} 59% 66%,transparent 67%)`,
 escovado:(c,t)=>`repeating-linear-gradient(0deg,rgba(0,0,0,${.3*t}) 0 1px,transparent 1px 3px)`,
 veludo:(c,t)=>`repeating-linear-gradient(28deg,rgba(0,0,0,${.26*t}) 0 1px,transparent 1px 3px)`,
 grade:(c,t)=>`linear-gradient(${rgba(c,.2*t)} 1px,transparent 1px) 0 0/18px 18px,linear-gradient(90deg,${rgba(c,.2*t)} 1px,transparent 1px) 0 0/18px 18px`,
 circuito:(c,t)=>`radial-gradient(circle,${rgba(c,.6*t)} 0 2px,transparent 2.500px) 9px 9px/36px 36px,linear-gradient(${rgba(c,.24*t)} 1px,transparent 1px) 0 27px/36px 36px,linear-gradient(90deg,${rgba(c,.24*t)} 1px,transparent 1px) 27px 0/36px 36px`,
 fibra:(c,t)=>`conic-gradient(rgba(255,255,255,${.09*t}) 25%,transparent 0 50%,rgba(255,255,255,${.09*t}) 0 75%,transparent 0) 0 0/8px 8px`,
 estrelas:(c,t)=>`radial-gradient(circle,rgba(255,255,255,${.55*t}) 0 .8px,transparent 1.200px) 5px 8px/47px 41px,radial-gradient(circle,${rgba(c,.6*t)} 0 1px,transparent 1.500px) 25px 28px/71px 59px`,
 ondas:(c,t)=>`repeating-radial-gradient(ellipse at 50% 180%,transparent 0 15px,${rgba(c,.24*t)} 16px 18px)`,
 fissura:(c,t)=>`linear-gradient(115deg,transparent 24%,${rgba(c,.5*t)} 24.500% 26%,transparent 27% 71%,${rgba(c,.45*t)} 71.500% 73%,transparent 74%)`,
 espiral:(c,t)=>`linear-gradient(135deg,transparent 28%,${rgba(c,.42*t)} 29% 34%,transparent 35% 52%,rgba(35,150,125,${.4*t}) 53% 57%,transparent 58%),repeating-linear-gradient(135deg,transparent 0 17px,rgba(255,255,255,${.05*t}) 17px 18px)`,
 neon:(c,t)=>`repeating-linear-gradient(90deg,${rgba(c,.13*t)} 0 1px,transparent 1px 26px),linear-gradient(0deg,${rgba(c,.42*t)},transparent 42%),repeating-linear-gradient(0deg,transparent 0 13px,${rgba(c,.2*t)} 14px 15px)`,
 petalas:(c,t)=>{const p=[[22,26,20,1],[78,14,-35,.7],[128,48,70,1.150],[52,82,130,.8],[104,104,10,1],[18,122,-60,1.100],[146,132,40,.75],[66,146,95,.9]].map(([x,y,r,k],i)=>`<path transform='translate(${x} ${y}) rotate(${r}) scale(${k})' d='M0-9C6-6 6 3 0 9C-6 3-6-6 0-9Z' fill='${c}' fill-opacity='${((i%3?.2:.34)*t).toFixed(2)}'/>`).join('');return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='164' height='160'>${p}</svg>`).replace(/'/g,'%27')}")`},
 pontos:(c,t)=>`radial-gradient(circle,${rgba(c,.26*t)} 0 1.200px,transparent 1.800px) 0 0/11px 11px`,
 liso:()=>'linear-gradient(transparent,transparent)'
};
/* id, nome, acabamento, categoria, fundo, destaque, corpo[3 cores], textura */
const THEMES=[
 ['lua','Lua','Órbita lunar','cos','#0b0c17','#b39cf9',['#14152a','#2f2b5c','#14152a'],'orbita'],
 ['aurora','Aurora','Vidro polar','cos','#08110f','#6fe3c4',['#0f3a34','#1c6a58','#2e2a5e'],'beams'],
 ['ameixa','Ameixa','Veludo','cor','#110a14','#b08cf5',['#3f1f4d','#4c2358','#17101f'],'veludo'],
 ['meia','Meia-noite','Céu profundo','cos','#080c14','#84adff',['#0e1420','#1c2c4a','#0f1524'],'estrelas'],
 ['violeta','Violeta','Prisma','cor','#0e0a16','#a97cf8',['#1c1430','#3b2560','#160f24'],'beams'],
 ['ciano','Ciano','Vidro digital','cor','#071112','#5fdcc4',['#0c2b2e','#125052','#0a1d20'],'grade'],
 ['champagne','Champagne','Ouro acetinado','mat','#100f0c','#e6c583',['#2a2416','#6a5732','#1d1910'],'escovado'],
 ['oceano','Azul oceano','Ondas oceânicas','cor','#070d16','#6fb1f5',['#0e2038','#17406e','#0b1728'],'ondas'],
 ['jade','Jade','Jade mineral','mat','#09100c','#7fcf9c',['#143222','#22573a','#0d1f16'],'beams'],
 ['brasa','Brasa','Magma','cor','#110b09','#ff8253',['#15161a','#4a2214','#17120f'],'fissura'],
 ['rubi','Rubi','Rubi lapidado','cor','#150a10','#ec8fb4',['#3a1426','#692645','#260e19'],'beams'],
 ['rose','Rosé','Madrepérola','cor','#120c11','#e6a3cf',['#33232f','#6b5266','#231a22'],'veludo'],
 ['circuito','Circuito','Circuito impresso','mat','#08100c','#66cf97',['#0f2a1e','#164230','#0a1c14'],'circuito'],
 ['carbono','Carbono','Fibra trançada','mat','#0c0d0e','#d3dbe2',['#16181a','#26292c','#131416'],'fibra'],
 ['titanio','Titânio','Titânio escovado','mat','#0d0f11','#b9c6d3',['#23282d','#4b555e','#1b1f23'],'escovado'],
 ['obsidiana','Obsidiana','Pedra vulcânica','mat','#090b0e','#9db4d1',['#11151a','#232c36','#0b0e12'],'beams'],
 ['safira','Safira','Cristal azul','cor','#080c18','#82a6ff',['#101d46','#22419a','#0c1534'],'beams'],
 ['cobre','Cobre','Cobre escovado','mat','#110c09','#eaa06c',['#3a2114','#8a5232','#2a180e'],'escovado'],
 ['nebulosa','Nebulosa','Nuvem cósmica','cos','#0e0915','#cf9bff',['#291650','#4a1f60','#1b1038'],'estrelas'],
 ['gelo','Gelo','Cristal congelado','mat','#0a1013','#a8e0f2',['#1d313c','#3d6272','#162630'],'beams'],
 ['amoled','AMOLED','Preto absoluto','mat','#000000','#e2e7ee',['#000000','#000000','#000000'],'liso'],
 ['neon','Neon','Cidade noturna','cos','#0a0714','#ff5fc8',['#1c0f38','#33125a','#0c1a3e'],'neon'],
 ['sakura','Sakura','Pétalas ao vento','cor','#140c11','#ffadc9',['#3b1f2e','#6b3a52','#2a1621'],'petalas'],
 ['poente','Pôr do sol','Horizonte quente','cos','#130b0d','#ffb36b',['#4a1d3a','#a14a35','#2a1530'],'ondas'],
 ['floresta','Floresta','Musgo e orvalho','mat','#0a100b','#b6e07a',['#1b2f1a','#35562a','#101d12'],'veludo'],
 ['retro','Retrô','Plástico clássico','mat','#111113','#c9b8ff',['#4a4856','#6d6a80','#35343f'],'pontos'],
 ['turquesa','Lagoa','Água cristalina','cor','#07110f','#5ff0d8',['#0b3638','#13686a','#092526'],'ondas'],
 ['lagann','Lagann','Energia espiral','cor','#0a0d14','#ff8253',['#0f2a2a','#1a1a22','#4c1a20'],'espiral']
].map(([id,name,sub,cat,bg,acc,body,tx])=>({id,name,sub,cat,bg,acc,body,tx}));
/* ambientação viva de cada tema */
const AMB={lua:'stars',meia:'stars',nebulosa:'stars',aurora:'aurora',neon:'rise',violeta:'aurora',ameixa:'dust',ciano:'rise',oceano:'bubbles',turquesa:'bubbles',brasa:'embers',lagann:'spiral',rubi:'dust',rose:'petals',sakura:'petals',poente:'embers',floresta:'fire',jade:'fire',circuito:'rise',gelo:'snow',safira:'snow',champagne:'dust',cobre:'dust',titanio:'dust',retro:'dust',obsidiana:'stars',carbono:'dust',amoled:'none'};
const theme=id=>THEMES.find(t=>t.id===id)||THEMES[THEMES.length-1];

/* ---------- preferências ---------- */
const G_DEF={theme:'lagann',accent:'',material:'',tex:'completa',finish:'acetinado',density:'conf',ambient:true,bootAnim:true,uiAnim:true,myThemes:[],
 anim:'full',animSpeed:1,ambLive:true,ripple:true,uiVib:true,uiSnd:false,back:'menu',tap:'resume',rotLib:true,swipe:true,startView:'jogos',autoUpd:true,hz60:true,dOrient:'auto',dDesign:'disco',dSize:100,dOpa:85,dSpeed:1,dResume:5,cols:2,showDate:true,showTag:true,showName:true,shape:'round',showLast:true,showRecent:true,filter:'all',sort:'recent',view:'grid',defVol:75,defVib:true,defSram:5,autoBk:true,protect:true,contrast:false,bigText:false,medOn:true,med:{},streak:null};
let G; try{G={...G_DEF,...JSON.parse(localStorage.getItem('lagann')||'{}')}}catch{G={...G_DEF}}
const saveG=()=>{try{localStorage.setItem('lagann',JSON.stringify(G))}catch{}};

const texLevel=()=>({completa:1,suave:.45,sem:0}[G.tex]??1);
function bodyBG(t,custom=false){
 const [a,b,c]=t.body, tx=(custom&&G.material)||t.tx, acc=(custom&&G.accent)||t.acc;
 const k=t.id==='amoled'?0:1;
 return `radial-gradient(120% 70% at 50% -12%,rgba(255,255,255,${.13*k}),transparent 62%),radial-gradient(130% 80% at 50% 116%,rgba(0,0,0,${.5*k}),transparent 60%),${TX[tx](acc,custom?texLevel():1)},linear-gradient(115deg,${a} 0%,${b} 48%,${c} 100%)`;
}
let CUR='lagann';
function applyTheme(over){
 const t=theme(over||G.theme), acc=(!over&&G.accent)||t.acc, r=document.documentElement.style, amo=t.id==='amoled';
 const surf=amo?'#0b0b0c':mix(t.bg,mix(acc,'#808080',.45),.11);
 const v={bg:t.bg,surf,inset:mix(t.bg,'#000000',.15),line:rgba(acc,G.contrast?.55:.17),acc,on:lum(acc)>.3?'#14100c':'#ffffff',
  tint:mix(surf,acc,.18),glow:rgba(acc,G.ambient?.16:0),mut:G.contrast?'#e2dfe2':'#a5a1a8',body:bodyBG(t,true)};
 CUR=t.id;v.acc2=mix(acc,t.body[1],.35);v.hi=mix(surf,'#ffffff',.07);v.sp=G.anim==='off'?0:(G.anim==='soft'?.8:1)*G.animSpeed;v.cols=G.cols;
 for(const k in v)r.setProperty('--'+k,v[k]);
 const c=document.documentElement.classList; c.toggle('noanim',G.anim==='off'||!G.uiAnim);c.toggle('soft',G.anim==='soft');document.documentElement.dataset.shape=G.shape; c.toggle('bigtext',G.bigText); c.toggle('compact',G.density==='comp');
 document.documentElement.dataset.finish=G.finish;
 if(N)N.setBars(t.bg);Amb.set();
}
const consoleArt=(t,big,custom)=>`<div class="art ${big?'big':''}" style="background:${bodyBG(t,custom)}">
 ${big?'<i class="sh l">L</i><i class="sh r">R</i><i class="spk"></i><i class="ss"></i>':''}
 <svg class="cross" viewBox="0 0 30 30"><path d="M10 1h10v9h9v10h-9v9H10v-9H1V10h9z" fill="#dfe2ee"/>${big?'<circle cx="15" cy="15" r="3" fill="#15171f"/>':''}</svg>
 <b class="ba">B</b><b class="aa" style="--a:${(custom&&G.accent)||t.acc}">A</b></div>`;

/* ---------- banco ---------- */
let _db;
function db(){return _db||(_db=new Promise((ok,no)=>{const r=indexedDB.open('lagann6',1);
 r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('games',{keyPath:'id'});d.createObjectStore('roms');d.createObjectStore('srams');d.createObjectStore('covers');
  d.createObjectStore('states',{keyPath:'id',autoIncrement:true}).createIndex('game','game');d.createObjectStore('blobs')};
 r.onsuccess=()=>ok(r.result);r.onerror=()=>{_db=null;no(r.error)}}))}
async function tx(store,mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(store,mode);let q;
 try{q=fn(t.objectStore(Array.isArray(store)?store[0]:store),t)}catch(e){no(e);return}
 t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('Falha ao gravar'))})}
const DB={
 get:(s,k)=>tx(s,'readonly',o=>o.get(k)), all:s=>tx(s,'readonly',o=>o.getAll()),
 put:(s,v,k)=>tx(s,'readwrite',o=>k===undefined?o.put(v):o.put(v,k)), del:(s,k)=>tx(s,'readwrite',o=>o.delete(k)), keys:s=>tx(s,'readonly',o=>o.getAllKeys()),
 /* metadados dos pontos; os dados do estado ficam em "blobs" para a lista abrir rápido */
 states:async g=>(await tx('states','readonly',o=>g?o.index('game').getAll(g):o.getAll())).sort((a,b)=>b.at-a.at),
 async addState(meta,data){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(['states','blobs'],'readwrite');
   const q=t.objectStore('states').add(meta);q.onsuccess=()=>t.objectStore('blobs').put(data,q.result);
   t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error||new Error('Sem espaço para gravar'))})},
 delState:id=>tx(['states','blobs'],'readwrite',(o,t)=>{o.delete(id);t.objectStore('blobs').delete(id)}),
 async editGame(id,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('games','readwrite'),o=t.objectStore('games'),q=o.get(id);let v;
   q.onsuccess=()=>{v=q.result;if(v){fn(v);o.put(v)}};t.oncomplete=()=>ok(v);t.onerror=t.onabort=()=>no(t.error)})}
};
async function prune(game,kind,keep){const l=(await DB.states(game)).filter(s=>s.kind===kind);for(const s of l.slice(keep))await DB.delState(s.id)}

/* ---------- formatação ---------- */
const p2=n=>String(n).padStart(2,'0');
const fDate=t=>{const d=new Date(t);return `${p2(d.getDate())}/${p2(d.getMonth()+1)}/${d.getFullYear()}`};
const fTime=t=>{const d=new Date(t);return `${p2(d.getHours())}:${p2(d.getMinutes())}`};
const fSize=b=>b>1048576?(b/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1024))+' KB';
const fDur=s=>s<60?`${Math.round(s)} s`:s<3600?`${Math.floor(s/60)} min`:`${Math.floor(s/3600)} h ${Math.floor(s%3600/60)} min`;
const SYS={gba:{tag:'GBA',name:'Game Boy Advance'},nds:{tag:'DS',name:'Nintendo DS'}};
const KIND={resume:'Ponto de retomada',quick:'Ponto rápido',before:'Antes de carregar outro save',auto:'Backup automático'};
const stateName=s=>s.label||KIND[s.kind];

/* ---------- diálogos ---------- */
const moving=()=>G.anim!=='off'&&G.uiAnim;
const T=ms=>moving()?ms*(G.anim==='soft'?.8:1)*G.animSpeed:0;
function toast(m){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.append(t);t.offsetWidth}
 t.textContent=m;t.classList.remove('on');t.offsetWidth;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2300)}
/* indicador rápido no centro (velocidade, som) */
function toast2(m){let t=$('#pop');if(!t){t=document.createElement('div');t.id='pop';document.body.append(t)}t.textContent=m;t.classList.remove('on');t.offsetWidth;t.classList.add('on')}
function ripple(el,x,y){if(!G.ripple||!moving()||!el)return;const r=el.getBoundingClientRect(),s=document.createElement('span');s.className='rip';const d=Math.max(r.width,r.height)*2;s.style.cssText=`width:${d}px;height:${d}px;left:${(x??r.left+r.width/2)-r.left-d/2}px;top:${(y??r.top+r.height/2)-r.top-d/2}px`;const h=document.createElement('span');h.className='riph';h.append(s);el.append(h);setTimeout(()=>h.remove(),650)}
let _ac;function tick(f=1){if(G.uiVib)N?N.vibrate(6):navigator.vibrate?.(6);if(!G.uiSnd)return;try{_ac=_ac||new AudioContext();const o=_ac.createOscillator(),g=_ac.createGain(),t=_ac.currentTime;o.type='sine';o.frequency.setValueAtTime(620*f,t);o.frequency.exponentialRampToValueAtTime(880*f,t+.05);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g).connect(_ac.destination);o.start(t);o.stop(t+.1)}catch{}}
const RIP='.btn,.nav button,.chips>button,.ln[data-a],.tabs button,.rnd,.sqb,.thm button,.seg button,.opt,.mt>button,.hs>button,.cvb';
document.addEventListener('pointerdown',e=>{const b=e.target.closest(RIP);if(b)ripple(b.classList.contains('cvb')?b.firstElementChild:b,e.clientX,e.clientY)});
document.addEventListener('click',e=>{if(e.target.closest(RIP+',.sw'))tick(e.target.closest('.sw')?1.25:1)},true);
const dialogs=[];
function dialog(html,onOpen,cls=''){const d=document.createElement('div');d.className='dlg-bg '+cls;d.innerHTML=`<div class="dlg" role="dialog" aria-modal="true"><div class="grab" aria-hidden="true"></div>${html}</div>`;const box=d.firstElementChild;
 const close=v=>{const i=dialogs.indexOf(o);if(i<0)return;dialogs.splice(i,1);d.classList.add('out');setTimeout(()=>d.remove(),T(230));o.done(v)};const o={el:d,close,done:()=>{}};
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))o.ask?o.ask():close()});
 /* puxar para baixo fecha */
 let y0=null,dy=0;box.addEventListener('touchstart',e=>{y0=(box.scrollTop<=0||e.target.closest('.grab'))&&!e.target.closest('input,textarea,select,canvas,.sc')?e.touches[0].clientY:null;dy=0},{passive:true});
 box.addEventListener('touchmove',e=>{if(y0===null)return;dy=e.touches[0].clientY-y0;if(dy>0&&box.scrollTop<=0){box.style.transition='none';box.style.transform=`translateY(${dy*.8}px)`}else{dy=0;box.style.transform=''}},{passive:true});
 box.addEventListener('touchend',()=>{if(y0===null)return;box.style.transition='';if(dy>120)o.ask?(box.style.transform='',o.ask()):close();else box.style.transform='';y0=null});
 document.body.append(d);dialogs.push(o);onOpen&&onOpen(d,close,o);o.result=new Promise(r=>o.done=r);return o}
const confirmBox=(title,text,yes='Confirmar')=>dialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><button class="btn acc" data-y>${esc(yes)}</button><button class="btn" data-close>Cancelar</button>`,(d,c)=>$('[data-y]',d).onclick=()=>c(true)).result;
const promptBox=(title,val='')=>dialog(`<h2>${esc(title)}</h2><input class="field" maxlength="80" value="${esc(val)}"><button class="btn acc" data-y>Salvar</button><button class="btn" data-close>Cancelar</button>`,(d,c)=>{const i=$('input',d);setTimeout(()=>i.focus(),50);$('[data-y]',d).onclick=()=>c(i.value.trim())}).result;
const menuBox=(title,items)=>dialog(`<h2>${esc(title)}</h2>${items.filter(Boolean).map(([k,l,c])=>`<button class="btn ${c||''}" data-k="${k}">${esc(l)}</button>`).join('')}<button class="btn ghost" data-close>Fechar</button>`,(d,c)=>$$('[data-k]',d).forEach(b=>b.onclick=()=>c(b.dataset.k))).result;

/* ---------- arquivos ---------- */
let picking=0,pickedAt=0;
function pick(accept,multiple){return new Promise(ok=>{picking++;const r=v=>{picking--;pickedAt=Date.now();ok(v)};const i=document.createElement('input');i.type='file';if(accept)i.accept=accept;i.multiple=!!multiple;i.style.display='none';
 i.onchange=()=>{r([...i.files]);i.remove()};i.oncancel=()=>{r([]);i.remove()};document.body.append(i);i.click()})}
async function saveFile(name,data,mime='application/octet-stream'){
 name=name.replace(/[\\/:*?"<>|]/g,'_');const u8=data instanceof Uint8Array?data:new Uint8Array(await new Blob([data]).arrayBuffer());
 if(!N){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u8],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);return}
 if(!N.fileBegin())return toast('Não foi possível preparar o arquivo.');
 const S=0x60000;for(let i=0;i<u8.length;i+=S){let s='';const c=u8.subarray(i,i+S);for(let j=0;j<c.length;j+=8192)s+=String.fromCharCode.apply(null,c.subarray(j,j+8192));
  if(!N.fileChunk(btoa(s)))return toast('Falha ao preparar o arquivo.');if(i%(S*8)===0)await sleep(0)}
 N.fileEnd(name,mime)}
window.lagannSaved=ok=>toast(ok?'Arquivo salvo.':'O arquivo não foi salvo.');
async function copyText(t){if(N){N.copy(t);return}try{await navigator.clipboard.writeText(t)}catch{}}
const gz=u=>new Promise((r,j)=>fflate.gzip(u,{level:1,consume:false},(e,d)=>e?j(e):r(d)));
const gun=u=>fflate.gunzipSync(u);
/* .dsv do DeSmuME = .sav puro + 122 bytes de rodapé */
const stripDsv=u=>{if(u.length>122&&new TextDecoder('latin1').decode(u.subarray(u.length-16))==='|-DESMUME SAVE-|')return u.subarray(0,u.length-122);return u};
async function setSram(id,data){const old=await DB.get('srams',id);if(old)await DB.put('srams',old,id+'|antes');await DB.put('srams',{data,at:Date.now()},id)}
async function exportSram(g){const s=await DB.get('srams',g.id);if(!s)return toast('Este jogo ainda não tem save de cartucho.');await saveFile(g.name+'.sav',stripDsv(s.data))}
async function importSram(g){const [f]=await pick('');if(!f)return false;if(/\.zip$/i.test(f.name)){if(typeof restoreBackup!=='function'){toast('Backup completo se restaura em Ajustes, Dados.');return false}await restoreBackup(f);return false}if(f.size>9e6||f.size<128){toast('Esse arquivo não parece um save de cartucho.');return false}
 if(!await confirmBox('Importar save?',`O progresso do cartucho de "${g.name}" será substituído por "${f.name}". O ponto de retomada atual será guardado em Outros pontos.`,'Importar'))return false;
 await setSram(g.id,new Uint8Array(await f.arrayBuffer()));for(const s of await DB.states(g.id))if(s.kind==='resume'){s.kind='quick';s.label='Retomada antes de importar';await DB.put('states',s)}
 toast('Save importado.');return true}

/* ---------- rolagem de barras de intervalo ---------- */
const fillRange=i=>i.style.setProperty('--p',((i.value-i.min)/(i.max-i.min)*100)+'%');
document.addEventListener('input',e=>{if(e.target.type==='range')fillRange(e.target)});
/* fundo que desliza até a aba escolhida */
let segPos={};function segs(root,one){(one?[one]:$$('[data-seg]',root)).forEach(w=>{const on=$('.on',w);if(!on)return;const i=document.createElement('i');i.className='sel';const k=w.dataset.seg,to=[on.offsetLeft,on.offsetTop,on.offsetWidth,on.offsetHeight],set=p=>i.style.cssText=`transform:translate(${p[0]}px,${p[1]}px);width:${p[2]}px;height:${p[3]}px`;set(segPos[k]||to);w.prepend(i);i.offsetWidth;set(to);segPos[k]=to})}
const toggle=(k,on,cls='')=>`<button class="sw ${on?'on':''} ${cls}" role="switch" aria-checked="${!!on}" data-sw="${k}"><i></i></button>`;
const select=(k,opts,v,cls='')=>`<select data-sel="${k}" class="${cls}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select>`;
/* ---------- ambientação: uma única tela leve, a 30 quadros/s, só na biblioteca ---------- */
/* o fundo vivo para enquanto o dedo rola ou arrasta: o processador fica todo com a tela */
const Amb={c:null,p:[],on:false,hold:-1e3,start(){if(this.c)return;this.c=document.createElement('canvas');this.c.className='ambc';document.body.prepend(this.c);this.x=this.c.getContext('2d');addEventListener('resize',()=>this.size());const calma=()=>{this.hold=performance.now()};for(const n of ['scroll','touchmove','touchstart'])addEventListener(n,calma,{passive:true,capture:true});this.size();this.set();let last=0;
  const f=t=>{requestAnimationFrame(f);if(!this.on||document.hidden||dialogs.length||t-last<40||t-this.hold<200||document.querySelector('.wipe,.pghost'))return;const d=Math.min(.06,(t-last)/1000);last=t;this.draw(d,t/1000)};requestAnimationFrame(f)},
 size(){this.w=this.c.width=innerWidth;this.h=this.c.height=innerHeight},
 set(){if(!this.c)return;this.glows={};const m=AMB[CUR]||'dust';this.m=m;this.on=G.ambLive&&moving()&&m!=='none';this.x.clearRect(0,0,this.w,this.h);const t=theme(CUR);this.a=rgb(G.accent||t.acc);this.b=rgb(t.body[1]);
  const n={stars:64,embers:34,spiral:30,bubbles:24,snow:38,petals:20,fire:22,dust:26,rise:26,aurora:0}[m]||0;this.p=Array.from({length:n},()=>this.mk(true))},
 glows:{},glow(c){const k=c.join();if(this.glows[k])return this.glows[k];const g=document.createElement('canvas');g.width=g.height=96;const y=g.getContext('2d'),r=y.createRadialGradient(48,48,0,48,48,48);for(const [o,a] of [[0,1],[.25,.72],[.5,.36],[.75,.11],[1,0]])r.addColorStop(o,`rgba(${k},${a})`);y.fillStyle=r;y.fillRect(0,0,96,96);return this.glows[k]=g},
 mk(any){const r=Math.random,m=this.m;return{x:r()*this.w,y:any?r()*this.h:(m==='snow'||m==='petals'?-12:this.h+12),s:r(),q:r()*6.283,v:.4+r()*.9}},
 draw(d,t){const x=this.x,{w,h,m}=this,A=(o,c=this.a)=>`rgba(${c.join(',')},${Math.max(0,o)})`;x.clearRect(0,0,w,h);
  /* cortinas de luz: um brilho pronto, esticado e somado; sem bordas e quase sem custo */
  if(m==='aurora'){const c2=this.b.map(v=>Math.min(255,v*1.9|0));x.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const p=i/9,cx=w*(p+.09*Math.sin(t*.11+i*1.700)),wd=w*(.34+.1*Math.sin(t*.17+i)),hh=h*(.62+.16*Math.sin(t*.13+i*2.300)),y=h*(-.12+.05*Math.sin(t*.19+i*1.300));x.globalAlpha=.1+.09*Math.sin(t*.31+i*1.900);x.drawImage(this.glow(i%3===1?c2:this.a),cx-wd/2,y,wd,hh)}x.globalAlpha=1;x.globalCompositeOperation='source-over';return}
  for(let i=0;i<this.p.length;i++){const p=this.p[i];p.q+=d*(1+p.s);let o,z;
   if(m==='stars'){o=.12+.5*(.5+.5*Math.sin(p.q*1.300))*p.s;z=.5+p.s*1.200;p.x-=d*2*p.v;if(p.x<-4)p.x=w+4;x.fillStyle=p.s>.7?A(o):`rgba(255,255,255,${o})`;x.beginPath();x.arc(p.x,p.y,z,0,7);x.fill();continue}
   if(m==='snow'){p.y+=d*22*p.v;p.x+=Math.sin(p.q)*d*13;o=.1+.3*p.s;z=1+p.s*1.700}
   else if(m==='petals'){p.y+=d*27*p.v;p.x+=(Math.sin(p.q)*18+9)*d;x.save();x.translate(p.x,p.y);x.rotate(p.q);x.scale(1,.45+.4*Math.sin(p.q*1.700));x.fillStyle=A(.13+.24*p.s);x.beginPath();x.ellipse(0,0,4+p.s*4,2.500+p.s*2,0,0,7);x.fill();x.restore();if(p.y>h+14||p.x>w+16)this.p[i]=this.mk();continue}
   else if(m==='bubbles'){p.y-=d*17*p.v;p.x+=Math.sin(p.q)*d*9;z=2+p.s*6;x.strokeStyle=A(.09+.18*p.s);x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,z,0,7);x.stroke();if(p.y<-14)this.p[i]=this.mk();continue}
   else if(m==='rise'){p.y-=d*58*p.v;x.fillStyle=A(.05+.2*p.s);x.fillRect(Math.round(p.x/26)*26,p.y,1.300,16+p.s*26);if(p.y<-46)this.p[i]=this.mk();continue}
   else if(m==='fire'){p.x+=Math.cos(p.q*.6)*d*15;p.y+=Math.sin(p.q*.8)*d*12;o=.45*Math.max(0,Math.sin(p.q));z=1.300+p.s*1.200;x.fillStyle=A(o*.22);x.beginPath();x.arc(p.x,p.y,z*4,0,7);x.fill()}
   else if(m==='spiral'){const cx=w*.84,cy=h*.12;p.r=(p.r??p.s*w)+d*26*p.v;p.q+=d*.16;if(p.r>h*.95){p.r=4}const a=p.q*.5+p.r*.012;p.x=cx+Math.cos(a)*p.r;p.y=cy+Math.sin(a)*p.r;o=.36*(1-p.r/(h*.95));z=1+p.s*1.600}
   else if(m==='embers'){p.y-=d*30*p.v;p.x+=Math.sin(p.q)*d*13;o=(.18+.4*p.s)*Math.min(1,p.y/h+.25);z=.8+p.s*1.700}
   else{p.y-=d*6*p.v;p.x+=Math.cos(p.q*.4)*d*6;o=.05+.24*p.s*(.5+.5*Math.sin(p.q));z=.8+p.s*1.500}
   x.fillStyle=A(o);x.beginPath();x.arc(p.x,p.y,z,0,7);x.fill();if(p.y<-14||p.y>h+16)this.p[i]=this.mk()}}};
applyTheme();
navigator.storage?.persist?.().catch(()=>{});
