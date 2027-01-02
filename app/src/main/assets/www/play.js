/* Tela de jogo: motor, controles, pontos de save e menu "Seu console" */
'use strict';
const Q=new URLSearchParams(location.search), GID=Q.get('g'), START=Q.get('s')||'none';
const D={speed:G.dSpeed,smart:false,adaptive:false,hideBars:true,orient:G.dOrient,under:false,fit:'full',fx:'none',fxi:40,crisp:true,bri:100,sat:100,vol:G.defVol,mute:false,loadBtn:true,saveBtn:true,
 design:G.dDesign,pos:'classica',size:G.dSize,opa:G.dOpa,show:true,vib:G.defVib,swap:false,diag:true,resume:G.dResume,sram:G.defSram,clock:false,sess:false,batt:false,fps:false,layout:{},skip:0,ds:'tb',rewind:false,cheats:[],theme:'',spMode:'cycle',spHold:3,tMute:false,tSkip:true,idle:true,pokeBtn:false,shotBtn:false,muteBtn:false,vibF:2,dead:10,slide:true,ab:true,cc:'OFF',blend:'OFF',lp:false,scrPos:'top',con:100,warm:0,opaL:70,glow:true,gap:0,zoom:120,zoomY:50,near:true};
const B={b:0,y:1,select:2,start:3,up:4,down:5,left:6,right:7,a:8,x:9,l:10,r:11};
let game,C,E,gm,paused=true,ready=false,mtab='partida',undo=null,played=0,lastTick=0,fpsNow=60,lastThumb=null,lastSram=null,rate=1,lowSecs=0,sessStart=Date.now(),info='',editing=null,exiting=false,batt='';
/* densidade informada ao motor = pixels desenhados por pixel da página */
const RDPR=window.devicePixelRatio||1;let vdpr=RDPR;try{Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>vdpr})}catch{}
const saveC=()=>DB.editGame(GID,g=>{g.cfg=C});
const isLand=()=>innerWidth>innerHeight;

/* ---------- posição da tela e dos botões ---------- */
const aspect=()=>game.sys==='gba'?1.5:C.ds==='lr'?512/192:C.ds==='tb'?256/384:256/192;
const native=()=>game.sys==='gba'?[240,160]:C.ds==='lr'?[512,192]:C.ds==='tb'?[256,384]:[256,192];
const FPS0=()=>game.sys==='gba'?59.7275:59.8261;
const probe=document.createElement('div');probe.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.append(probe);
function safe(){const s=getComputedStyle(probe);return{t:parseFloat(s.paddingTop)||0,r:parseFloat(s.paddingRight)||0,b:parseFloat(s.paddingBottom)||0,l:parseFloat(s.paddingLeft)||0}}
/* moldura visível na página e, dentro dela, onde a imagem é desenhada */
function screenRect(){const W=innerWidth,H=innerHeight,s=safe(),A=aspect(),land=isLand(),n=native(),d=RDPR;let mw=W,mh=land?H:C.show?(H-s.t)*(game.sys==='nds'?.57:.5):H-s.t;
 if(land&&C.fit==='folga'&&C.show)mw=W-s.l-s.r-Math.min(300,W*.36);
 let w=Math.min(mw,mh*A),h=w/A,bw,bh;
 if(C.fit==='int'){const k=Math.max(1,Math.floor(Math.min(w*d/n[0],h*d/n[1])));w=n[0]*k/d;h=n[1]*k/d}
 if(C.fit==='fill'&&game.sys==='gba'){w=mw;h=land?mh:Math.min(mh,w/A*1.18)}
 if(C.fit==='zoom'){w*=C.zoom/100;h*=C.zoom/100}
 bw=Math.min(w,mw);bh=Math.min(h,mh);
 return{x:(W-bw)/2,y:land?(H-bh)/2:s.t+(C.show?(C.scrPos==='low'?Math.max(0,Math.min(60,(H-s.t)*.5-bh)):0):(H-s.t-bh)/2),w:bw,h:bh,gx:(bw-w)/2,gy:(bh-h)*(C.zoomY/100),gw:w,gh:h}}
const TOOLS=['menu','save','load','pause','speed','dex','rew','shot','mute'];
function keysFor(){const k=['dp','a','b','l','r','select','start'];if(game.sys==='nds')k.push('x','y');k.push('menu');if(C.saveBtn)k.push('save');if(C.loadBtn)k.push('load');k.push('pause','speed');if(C.pokeBtn&&pkKind)k.push('dex');if(C.rewind)k.push('rew');if(C.shotBtn)k.push('shot');if(C.muteBtn)k.push('mute');if(C.batt||C.clock||C.fps||C.sess)k.push('hud');return k}
function layout(){ // devolve {tecla:{x,y,w,h}} em px, centro
 const W=innerWidth,H=innerHeight,s=safe(),sc=screenRect(),land=isLand(),nds=game.sys==='nds',o={},z=C.size/100,tools=keysFor().filter(k=>TOOLS.includes(k));
 const put=(k,x,y,w,h=w)=>o[k]={x,y,w,h};
 if(!land){const T=sc.y+sc.h,R=H-T-s.b,low=C.pos==='baixa'?.05*R:0,left=C.pos==='canhoto',mx=x=>left?W-x:x;
  if(!nds){const ts=Math.min(43,(W-24)/tools.length-7),gap=ts+(tools.length>6?6:8);tools.forEach((k,i)=>put(k,W/2+(i-(tools.length-1)/2)*gap,T+Math.max(ts/2+10,R*.1),ts));
   put('l',W*.14,T+R*.24,68*z,38*z);put('r',W*.86,T+R*.24,68*z,38*z);
   const d=Math.min(165*z,W*.53,R*.42);put('dp',mx(d/2+W*.012),T+R*.535+low,d);const a=Math.min(56*z,W*.185);put('a',mx(W*.86),T+R*.47+low,a);put('b',mx(W*.655),T+R*.59+low,a);
   put('select',W*.37,T+R*.84+low*.6,66*z,36*z);put('start',W*.61,T+R*.84+low*.6,66*z,36*z)}
  else{const ts=Math.min(34,(W-150)/tools.length-5,R*.13),gap=ts+(tools.length>6?4:6);tools.forEach((k,i)=>put(k,W/2+(i-(tools.length-1)/2)*gap,T+ts/2+7,ts));
   put('l',36,T+ts/2+7,Math.min(56*z,62),32);put('r',W-36,T+ts/2+7,Math.min(56*z,62),32);
   const d=Math.min(146*z,W*.44,R*.6);put('dp',mx(d/2+8),T+R*.54+low*.5,d);const a=Math.min(48*z,R*.19),cx=W-a*1.55-10,cy=T+R*.54+low*.5,q=a*1.02;put('x',mx(cx),cy-q,a);put('b',mx(cx),cy+q,a);put('a',mx(cx+q),cy,a);put('y',mx(cx-q),cy,a);
   put('select',W/2-28,T+R*.9,50*z,28*z);put('start',W/2+28,T+R*.9,50*z,28*z)}
 }else{const side=Math.max(sc.x-s.l,150),Lc=s.l+side/2,Rc=W-s.r-side/2,left=C.pos==='canhoto',sd=x=>left?W-x:x,low=C.pos==='baixa'?H*.05:0;
  const bw=Math.min(62*z,side*.5),ts=Math.min(33,(side-12)/3.300,H*.1),g=ts+5;
  put('l',Lc,H*.075,bw,34);put('r',Rc,H*.075,bw,34);
  tools.forEach((k,i)=>{const row=Math.floor(i/3),n=Math.min(3,tools.length-row*3);put(k,Rc+((i%3)-(n-1)/2)*g,H*.2+row*g,ts)});
  const d=Math.min(150*z,side*1.12,H*.52);put('dp',sd(Math.max(s.l+d/2+4,Lc)),H*.52+low,d);
  const a=Math.min((nds?44:56)*z,side*(nds?.33:.44)),cy=H*.63+low*.6;
  if(nds){const q=a*.98;put('x',sd(Rc),cy-q,a);put('b',sd(Rc),cy+q,a);put('a',sd(Rc+q),cy,a);put('y',sd(Rc-q),cy,a)}else{put('a',sd(Rc+a*.56),cy-a*.42,a);put('b',sd(Rc-a*.56),cy+a*.42,a)}
  put('select',Lc,H*.92,62*z,30);put('start',Rc,H*.94,62*z,30)}
 if(keysFor().includes('hud')){const hh=26;put('hud',W/2,land?H-s.b-20:sc.y+sc.h-19,190,hh)}
 const cu=C.layout[land?'land':'port']||{};for(const k in cu)if(o[k]){const p=o[k];p.x=cu[k].x*W;p.y=cu[k].y*H;p.w*=cu[k].s||1;p.h*=cu[k].s||1}
 return o}
let L={};
async function photo(){const t=await shot();if(!t)return;const f=document.createElement('div');f.className='flash';$('#scr').append(f);setTimeout(()=>f.remove(),400);await saveFile(`${game.name} ${fDate(Date.now()).replace(/\//g,'-')} ${Date.now()%1e5}.jpg`,t,'image/jpeg')}
let cov='';const splashHTML=m=>`<div class="sc"><svg viewBox="0 0 120 120" class="ring" aria-hidden="true"><circle cx="60" cy="60" r="56"/></svg>${cov?`<div class="cv" style="background-image:url('${cov}')"></div>`:'<img src="logo.png" alt="">'}</div><h2>${esc(game?.name||'')}</h2><p class="mut" id="sm">${m}</p>`;
const LABEL={dp:'Direcional',a:'Botão A',b:'Botão B',x:'Botão X',y:'Botão Y',l:'Botão L',r:'Botão R',select:'Select',start:'Start',menu:'Menu',save:'Salvar jogo',load:'Voltar ao save',pause:'Pausar',speed:'Velocidade',dex:'Painel Pokémon',rew:'Voltar no tempo',shot:'Foto da tela',mute:'Silenciar',hud:'Placar'};
const spd=v=>v===0?'Máx':v+'×';
const at=k=>{const q=L[k];return `left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--sz:${q.h}px`};
function draw(){
 document.body.classList.toggle('land',isLand());
 const r=screenRect(),S=$('#scr').style,W=innerWidth,H=innerHeight;S.left=r.x+'px';S.top=r.y+'px';S.width=r.w+'px';S.height=r.h+'px';
 const b=$('#body').style;b.left=b.right=0;b.bottom=0;b.top=isLand()?0:(r.y+r.h-(C.show?0:0))+'px';b.display=C.show?'':'none';
 /* O jogo é desenhado no tamanho nativo e ampliado pela tela: mesma nitidez, muito menos trabalho.
    Só filtros que criam detalhe (2x, tubo) usam mais pixels. */
 const nt=native(),k=C.fx==='hq'?4:C.fx==='crt'?Math.max(1,Math.ceil(r.gw*RDPR/nt[0])):1,gs=$('#game').style;gs.width=nt[0]*k+'px';gs.height=nt[1]*k+'px';gs.transform=`translate(${r.gx}px,${r.gy}px) scale(${r.gw/(nt[0]*k)},${r.gh/(nt[1]*k)})`;
 vdpr=nt[0]*k/r.gw; // o motor converte o toque multiplicando pela densidade
 const f=fxOf(C.fx),t=C.fxi/100;document.body.classList.toggle('crisp',C.crisp&&C.fx!=='suave');
 gs.filter=[f[3]&&f[3](t),C.bri!==100&&`brightness(${C.bri}%)`,C.sat!==100&&`saturate(${C.sat}%)`,C.con!==100&&`contrast(${C.con}%)`,C.warm&&`sepia(${C.warm}%)`].filter(Boolean).join(' ');
 $('#fx').style.background=f[4]?f[4](t,r.gh/nt[1]):'none';
 const id=$('#idle'),is=id.style;is.left=r.x+'px';is.top=r.y+'px';is.width=r.w+'px';is.height=r.h+'px';id.hidden=!(paused&&ready&&!editing&&$('#menu').hidden);
 L=layout();const p=$('#pad');p.style.setProperty('--op',(isLand()?C.opaL:C.opa)/100);p.className=`ctl d-${C.design}${C.glow?' glow':''}`;
 const icon={menu:'gear',dex:'dex',save:'save',load:'undo',pause:paused&&!editing?'play':'pause',rew:'rew',shot:'cam',mute:C.mute?'mute':'vol'},TX={l:'L',r:'R',select:'Select',start:'Start'};
 p.innerHTML=(C.show||editing?Object.keys(L):['menu',...(L.hud?['hud']:[])]).map(k=>k==='hud'?`<div class="k hudp" data-k="hud" aria-label="Placar" style="${at(k)}"><div class="f" id="hud"></div></div>`:padKey(k,C.design,TX[k]||(k.length===1?k.toUpperCase():k==='speed'?spd(C.speed):ico(icon[k]||'dots')),at(k),`aria-label="${LABEL[k]}"`,(k==='speed'&&C.speed!==1)||(k==='mute'&&C.mute)?'on':'')).join('');hudKey='';hud();
 if(E&&E.started)E.handleResize()}
addEventListener('resize',()=>{if(game){releaseAll();draw()}});

/* ---------- entrada por toque: desliza entre botões e aceita vários dedos ---------- */
const ptr=new Map();let held=new Set();
function hitKeys(x,y,dpOnly){
 const q=L.dp;if(dpOnly||(q&&Math.hypot(x-q.x,y-q.y)<q.w*.56)){const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);if(d<q.w*C.dead/100)return[];
  const a=(Math.atan2(dy,dx)*180/Math.PI+360)%360;if(!C.diag)return[a<45||a>=315?'right':a<135?'down':a<225?'left':'up'];
  const o=[];if(a<62||a>298)o.push('right');if(a>28&&a<152)o.push('down');if(a>118&&a<242)o.push('left');if(a>208&&a<332)o.push('up');return o}
 const o=[];for(const k of ['a','b','x','y','l','r','select','start']){const q=L[k];if(!q)continue;const m=k.length===1&&'abxy'.includes(k)?q.w*.6:0;
  if(m?Math.hypot(x-q.x,y-q.y)<m:(Math.abs(x-q.x)<q.w/2+7&&Math.abs(y-q.y)<q.h/2+7))o.push(k)}
 /* entre A e B aciona os dois */
 if(C.ab&&!o.length&&L.a&&L.b){const mx=(L.a.x+L.b.x)/2,my=(L.a.y+L.b.y)/2;if(Math.hypot(x-mx,y-my)<L.a.w*.22)return['a','b']}return o}
function sync(){const n=new Set();for(const v of ptr.values())v.keys.forEach(k=>n.add(k));if(n.has('left')&&n.has('right')){n.delete('left');n.delete('right')}
 let fresh=false;for(const k of n)if(!held.has(k)){send(k,1);fresh=true}for(const k of held)if(!n.has(k))send(k,0);held=n;
 if(fresh&&C.vib){const m=[7,13,24][C.vibF-1]||13;N?N.vibrate(m):navigator.vibrate?.(m)}
 for(const e of $$('#pad .k')){const k=e.dataset.k;if(k==='dp'){let any=false;[['up','.ar.u'],['down','.ar.d'],['left','.ar.l'],['right','.ar.r']].forEach(([d,s])=>{const on=n.has(d);any=any||on;$(s,e).classList.toggle('on',on)});e.classList.toggle('on',any);e.classList.toggle('hit',any);e.style.setProperty('--tx',(n.has('right')?1:0)-(n.has('left')?1:0));e.style.setProperty('--ty',(n.has('down')?1:0)-(n.has('up')?1:0))}else if(k in B)e.classList.toggle('hit',n.has(k))}
 if(C.smart&&C.speed!==1){if(['a','b','x','y'].some(k=>n.has(k))){clearTimeout(sync.t);setRate(1);sync.t=null}else if(rate===1&&!sync.t)sync.t=setTimeout(()=>{sync.t=null;setRate(C.speed)},900)}}
function send(k,v){if(!gm)return;if(C.swap){if(k==='a')k='b';else if(k==='b')k='a'}gm.simulateInput(0,B[k],v)}
function releaseAll(){ptr.clear();if(game)sync()}
const pad=$('#pad');
pad.addEventListener('pointerdown',e=>{const el=e.target.closest('.k');if(!el)return;e.preventDefault();const k=el.dataset.k;if(editing)return editDown(e,k);
 if(k in ACT){el.classList.add('hit');ripple(el.firstElementChild);if(k==='speed'&&C.spMode==='hold'){setRate(+C.spHold);toast2(spd(+C.spHold));ptr.set(e.pointerId,{keys:[],hold:true,el});return}
  if(k==='rew'){rewind(true);ptr.set(e.pointerId,{keys:[],rew:true});return}ptr.set(e.pointerId,{keys:[],act:k,el});return}
 ptr.set(e.pointerId,{keys:hitKeys(e.clientX,e.clientY,k==='dp'),dp:k==='dp'});sync()});
addEventListener('pointermove',e=>{if(editing)return editMove(e);const p=ptr.get(e.pointerId);if(!p||p.act||p.rew||p.hold||(!C.slide&&!p.dp))return;p.keys=hitKeys(e.clientX,e.clientY,p.dp);sync()});
const up=e=>{if(editing)return editUp(e);const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);if(p.rew)rewind(false);if(p.hold){p.el.classList.remove('hit');setRate(C.speed);toast2(spd(C.speed))}if(p.act){p.el.classList.remove('hit');const r=p.el.getBoundingClientRect();if(e.type==='pointerup'&&e.clientX>r.left-15&&e.clientX<r.right+15&&e.clientY>r.top-15&&e.clientY<r.bottom+15)run(ACT[p.act])}sync()};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('contextmenu',e=>e.preventDefault());
const run=async f=>{try{await f()}catch(e){console.error(e);toast(e.name==='QuotaExceededError'?'Sem espaço no aparelho.':'Não foi possível: '+e.message)}};
const ACT={menu:()=>openMenu(),save:()=>quickSave(),load:()=>backToSave(),pause:()=>paused?resume():pause(true),speed:()=>{if(C.spMode==='toggle')setSpeed(C.speed===1?+C.spHold:1);else{const l=[1,2,3,4];setSpeed(l[(l.indexOf(C.speed)+1)%4])}toast2(spd(C.speed))},shot:()=>photo(),dex:()=>showPanel(),mute:()=>{C.mute=!C.mute;saveC();volume();draw();toast2(C.mute?'Sem som':'Com som')},rew:()=>{}};

/* ---------- velocidade, som e pausa ---------- */
/* Laço próprio: o do motor dorme entre quadros e, no Android, perde mais da metade do tempo.
   Aqui cada atualização da tela roda quantos quadros forem necessários para a velocidade pedida. */
let LL=null,LA=null,acc=0,prevT=0,late=0,budget=13;
let looping=false;const wake=()=>{if(LL&&!looping&&!paused){looping=true;prevT=0;requestAnimationFrame(engineLoop)}};
function engineLoop(t){if(paused||!ready||!LL){looping=false;return}requestAnimationFrame(engineLoop);
 const dt=prevT?Math.min(100,t-prevT):16;prevT=t;const goal=rate===0?1e3:FPS0()*rate*dt/1000;acc=Math.min(acc+goal,rate===0?1e3:Math.max(3,goal*2.2));
 const lim=rate===1?Math.max(26,Math.min(60,dt*.8)):budget,t0=performance.now();let n=0;
 while(acc>=1&&!paused){if(LA.currData)break;LL.runner();acc--;n++;if(performance.now()-t0>lim)break}
 /* sem folga: troca quadros exibidos por velocidade (30 desenhos/s, processador quase todo no jogo) */
 if(rate!==1){late=acc>=1?Math.min(40,late+1):Math.max(0,late-.5);budget=late>12?29:late<2?13:budget}else{late=0;budget=13}}
/* Núcleo já descompactado e com endereço próprio: o WebView compila enquanto lê, sem 7z nem cópias */
function patchEngine(){const p=EmulatorJS.prototype;
 p.checkForUpdates=()=>{};
 p.downloadGameCore=async function(){try{const n=this.getCore(),c=await(await fetch(`engine/cores/${n}.json`)).json();
  this.extensions=c.extensions;this.coreName=c.name;this.repository=c.repo;this.defaultCoreOpts=c.options||{};this.enableMouseLock=c.options?.supportsMouse;this.retroarchOpts=c.retroarchOpts;this.saveFileExt=c.save;this.webgl2Enabled=n!=='mgba';
  await new Promise((ok,no)=>{const e=document.createElement('script');e.src=`engine/cores/${n}.js`;e.onload=ok;e.onerror=()=>no(new Error('Núcleo não encontrado'));document.head.append(e)});
  const R=window.EJS_Runtime;window.EJS_Runtime=o=>R({...o,locateFile:()=>`engine/cores/${n}.wasm`});this.initModule(null,null)}catch(e){console.error(e);this.startGameError(e.message)}}}
/* filtros pesados só são carregados se usados */
function filters(){return window.EJS_SHADERS?Promise.resolve():new Promise(ok=>{const e=document.createElement('script');e.src='engine/filtros.js';e.onload=e.onerror=ok;document.head.append(e)})}
function takeLoop(){if(!window.LagannLoop)return;[LL,LA]=window.LagannLoop;LL.ext=true;gm.setFastForwardRatio(0);const al=E.Module.AL;if(al)al.QUEUE_LOOKAHEAD=.25;wake()}
function setRate(r){if(!ready||r===rate)return;rate=r;acc=0;late=0;if(LL)gm.toggleFastForward(r===1?0:1);else{gm.toggleFastForward(0);if(r!==1){gm.setFastForwardRatio(r);setTimeout(()=>{if(rate===r)gm.toggleFastForward(1)},20)}}
 if(C.tSkip)skip();if(C.tMute)volume()}
function setSpeed(v){C.speed=v;lowSecs=0;setRate(v);saveC();draw()}
function rewind(on){if(gm&&E.rewindEnabled)gm.functions.toggleRewind(on?1:0)}
function volume(){if(E&&E.setVolume&&ready)E.setVolume(C.mute||(C.tMute&&rate!==1)?0:C.vol/100)}
function audio(on){try{const c=E.Module.AL.currentCtx.audioCtx||E.Module.AL.currentCtx.sources[0].gain.context;on?c.resume():c.suspend()}catch{}}
async function pause(store){if(!ready||paused)return;releaseAll();if(played>5||!lastThumb)lastThumb=await shot();paused=true;gm.toggleMainLoop(0);audio(false);draw();if(store&&played>=5)await saveResume()}
function resume(){if(!ready||!paused||!$('#menu').hidden)return;paused=false;gm.toggleMainLoop(1);audio(true);wake();lastTick=performance.now();draw()}
async function shot(){if(paused)return lastThumb;try{const u=await Promise.race([gm.screenshot(),sleep(500)]);if(!u)return lastThumb;const b=await createImageBitmap(new Blob([u]));const c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);return await new Promise(r=>c.toBlob(r,'image/jpeg',.8))}catch{return lastThumb}}

/* ---------- saves ---------- */
let chain=Promise.resolve();const queue=f=>(chain=chain.catch(()=>{}).then(f));
async function capture(kind,label,thumb,raw){const s={game:GID,kind,at:Date.now()};if(label)s.label=label;if(thumb)s.thumb=thumb;s.id=await DB.addState({...s},await gz(raw));return s}
function flySave(t){const to=$('#pad .k-save .f');if(!t||!to||!moving()||!$('#menu').hidden)return;const a=$('#scr').getBoundingClientRect(),b=to.getBoundingClientRect(),d=document.createElement('div'),u=URL.createObjectURL(t);d.className='fly';d.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;background-image:url('${u}')`;document.body.append(d);
 const s=b.width/a.width;d.animate([{transform:'none',opacity:1},{transform:'scale(.72)',opacity:1,offset:.3},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height/2-a.top-a.height/2}px) scale(${s})`,opacity:.5}],{duration:T(620),easing:'cubic-bezier(.5,0,.2,1)'}).finished.finally(()=>{d.remove();URL.revokeObjectURL(u);ripple($('#pad .k-save .f'))})}
function sweep(){if(!moving())return;const d=document.createElement('div');d.className='sweep';$('#scr').append(d);setTimeout(()=>d.remove(),600)}
async function quickSave(){if(!ready)return;const raw=gm.getState(),t=await shot();flySave(t);await queue(()=>capture('quick','',t,raw));await flushSram();info=`Jogo salvo às ${fTime(Date.now())}`;toast('Jogo salvo.')}
function saveResume(){if(!ready)return Promise.resolve();const raw=gm.getState(),t=lastThumb;return queue(async()=>{
 const old=(await DB.states(GID)).filter(s=>s.kind==='resume');await capture('resume','',t,raw);
 for(const s of old){const day=fDate(s.at);if(G.autoBk&&s===old[0]&&day!==fDate(Date.now())){s.kind='auto';s.label='Backup automático · '+day;await DB.put('states',s)}else await DB.delState(s.id)}
 await prune(GID,'auto',3);await DB.editGame(GID,g=>{g.last=Date.now()});info=`Retomada salva às ${fTime(Date.now())}`})}
async function loadPoint(id,first){const d=await DB.get('blobs',+id);if(!d)throw new Error('ponto não encontrado');const data=gun(d);
 if(!first){undo=gm.getState();if(G.protect){const t=await shot();await queue(async()=>{await capture('before','',t,undo);await prune(GID,'before',3)})}}
 gm.loadState(data);sweep();info='Save restaurado.';toast('Save restaurado.')}
async function backToSave(){const l=await DB.states(GID),s=l.find(x=>x.kind==='quick')||l.find(x=>x.kind==='resume');if(!s)return toast('Nenhum ponto salvo ainda.');await loadPoint(s.id);closeMenu(true)}
function undoLoad(){if(!undo)return;const now=gm.getState();gm.loadState(undo);sweep();undo=now;toast('Carregamento desfeito.');closeMenu(true)}
const useful=u=>u&&u.length>=512&&u.subarray(0,u.length-122>512?u.length-122:u.length).some(b=>b!==255&&b!==0);
async function flushSram(){if(!ready)return;const u=gm.getSaveFile(true);if(!useful(u))return;const n=game.sys==='gba'?u.length-(u.length%512):u.length;
 if(lastSram&&lastSram.length===u.length){let i=0;while(i<n&&u[i]===lastSram[i])i++;if(i===n)return}const c=u.slice();await DB.put('srams',{data:c,at:Date.now()},GID);lastSram=c}
async function leave(){if(exiting)return;exiting=true;const sp=$('#splash');if(ready){sp.innerHTML=splashHTML('Salvando sua partida…');sp.className='bye'}try{await pause(true);await flushSram();await chain;await saveTime()}catch(e){console.error(e);if(!await confirmBox('Sair sem salvar?','Não consegui gravar o ponto de retomada: '+e.message,'Sair')){exiting=false;sp.className='off';return}}sp.classList.add('end');await sleep(T(260));location.replace('index.html')}
async function saveTime(){if(played<1)return;const p=played;played=0;total+=p;await DB.editGame(GID,g=>{g.time=(g.time||0)+p;g.last=Date.now()})}
let total=0;
window.lagannPause=()=>{if(!ready||paused)return;const thumb=lastThumb;paused=true;gm.toggleMainLoop(0);audio(false);lastThumb=thumb;ptr.clear();sync();draw();if(played+total>=5)saveResume().catch(console.error);flushSram().then(saveTime).catch(console.error);autoPaused=true};
let autoPaused=false;
window.lagannResume=()=>{if(autoPaused){autoPaused=false;resume()}};
document.addEventListener('visibilitychange',()=>document.hidden?window.lagannPause():window.lagannResume());
window.lagannBack=()=>{if(dialogs.length)dialogs.at(-1).close();else if(panelBack());else if(editing)editEnd();else if(!ready)location.replace('index.html');else if(!$('#menu').hidden)G.back==='toggle'?closeMenu():leave();else G.back==='exit'?leave():openMenu();return true};

/* ---------- menu ---------- */
let wasPaused=false;
async function openMenu(){if(!ready)return;wasPaused=paused;await pause(true);$('#menu').hidden=false;menu()}
function closeMenu(force){const m=$('#menu');if(m.hidden)return;if(moving()){const g=m.cloneNode(true);g.id='';g.className='mghost';document.body.append(g);setTimeout(()=>g.remove(),T(220))}m.hidden=true;if(!wasPaused||force===true){resume()}else draw()}
const rg=(k,t,min,max,u='%',p='')=>`<div class="ln col"><div><span>${t}</span><span id="v-${k}">${C[k]}${u}</span></div><input type="range" data-r="${k}" data-u="${u}" min="${min}" max="${max}" step="5" value="${C[k]}" aria-label="${t}">${p?`<p>${p}</p>`:''}</div>`;
const ln=(k,t,p)=>`<div class="ln"><div class="tx">${t}${p?`<p>${p}</p>`:''}</div>${toggle(k,C[k])}</div>`;
const sl=(k,t,o,p)=>`<div class="ln"><div class="tx">${t}${p?`<p>${p}</p>`:''}</div>${select(k,o,C[k])}</div>`;
let fxUrl='';function fxGallery(){if(fxUrl)URL.revokeObjectURL(fxUrl);fxUrl=lastThumb?URL.createObjectURL(lastThumb):'';return `<div class="hs gal fxg">${FX.map(([id,n,d,css,ov])=>{const t=(id===C.fx?C.fxi:d)/100;return `<button class="gc ${C.fx===id?'on':''}" data-m="fx" data-v="${id}" aria-pressed="${C.fx===id}"><div class="fxt"><i style="background-image:url('${fxUrl||'logo.png'}');filter:${css?css(t):id==='nitidez'?'contrast(1.18)':id==='crt'?'contrast(1.1) brightness(1.06)':'none'};${['suave','hq'].includes(id)?'image-rendering:auto':''}"></i>${ov||id==='crt'?`<u style="background:${id==='crt'?'repeating-linear-gradient(0deg,#0007 0 1.500px,transparent 1.500px 3px),radial-gradient(120% 110% at 50% 50%,transparent 55%,#000b)':ov(t,3)}"></u>`:''}</div><span>${n}</span></button>`}).join('')}</div>`}
const TABS={
 partida:()=>`<section class="card set"><h3>Velocidade da partida</h3><div class="seg">${[1,2,3,4,0].map(v=>`<button data-m="vel" data-v="${v}" class="${C.speed===v?'on':''}">${spd(v)}</button>`).join('')}</div><p>Velocidade medida: ${(fpsNow/60).toFixed(1).replace('.',',')}× · ${Math.round(fpsNow)} quadros/s${C.speed>1&&fpsNow/60<C.speed*.85?' · limite do aparelho':''}</p></section>
  ${ln('smart','Turbo inteligente','Reduz para 1× ao usar botões de ação, depois volta ao turbo.')}${ln('adaptive','Turbo adaptativo','Reduz o turbo se o ritmo real ficar abaixo do alvo por vários segundos.')}
  <section class="card set" style="margin-top:12px"><h3>Controle da partida</h3><button class="btn" style="margin-top:10px" data-m="continuar">${ico('play')} Continuar partida</button></section><section class="card set"><h3>Progresso do jogo</h3><p>Grava agora os dados do save interno. Para registrar um instante da partida, use Salvar jogo.</p><button class="btn" style="margin-top:10px" data-m="cart">${ico('save')} Gravar cartucho</button></section>
  ${sl('spMode','Botão de velocidade',[['cycle','Troca 1× a 4×'],['toggle','Liga e desliga'],['hold','Segurar para acelerar']])}${C.spMode!=='cycle'?sl('spHold','Velocidade do botão',[[2,'2×'],[3,'3×'],[4,'4×'],[0,'Máx']]):''}${ln('tMute','Sem som no turbo')}${ln('tSkip','Turbo econômico','Desenha menos quadros a partir de 3× para o jogo andar mais rápido.')}
  <div class="wrap"><button class="btn" data-m="girar">${ico('rot')} Girar tela</button><button class="btn" data-m="reset">Reiniciar</button></div>`,
 imagem:()=>{const gba=game.sys==='gba',f=fxOf(C.fx),L2=isLand(),fr=[['full','Jogo inteiro',gba?'Proporção original de 3:2':'Proporção original',gba?[66,44]:[30,44]],['int','Pixels exatos','Escala inteira, sem distorção',gba?[54,36]:[26,39]],['folga','Com folga','Botões fora da imagem',gba?[48,32]:[24,36]],['zoom','Zoom','Aproxima e corta as bordas',gba?[94,62]:[50,75]],...(gba?[['fill','Esticar','Ocupa tudo, deforma',[102,44]]]:[])];
  return `<h3 class="sect">Enquadramento</h3><div class="frm">${fr.map(([k,n,d,z])=>`<button data-m="fit" data-v="${k}" class="${C.fit===k?'on':''}" aria-pressed="${C.fit===k}"><div class="scn"><i style="width:${z[0]}px;height:${z[1]}px"></i></div>${n}<small>${d}</small></button>`).join('')}</div>${C.fit==='zoom'?rg('zoom','Aproximação',100,150)+rg('zoomY','Parte visível',0,100,'%','0% mostra o topo, 100% mostra a base, onde ficam os diálogos.'):''}
  <h3 class="sect">Filtro de imagem</h3>${fxGallery()}${f[2]?rg('fxi',C.fx==='nitidez'?'Intensidade da nitidez':'Intensidade do filtro',5,100):''}
  <h3 class="sect">Ajuste fino</h3>${ln('crisp','Pixels nítidos','Preserva o aspecto pixelado original dos jogos.')}${rg('bri','Brilho da imagem',50,150)}${rg('sat','Intensidade das cores',0,200)}${rg('con','Contraste',60,150)}${rg('warm','Luz noturna',0,60,'%','Deixa a imagem mais quente para jogar no escuro.')}${gba?sl('cc','Cores do aparelho original',[['OFF','Vivas'],['GBA','Como no GBA'],['Auto','Automático']])+sl('blend','Mistura de quadros',[['OFF','Desligada'],['mix','Simples'],['mix_smart','Inteligente'],['lcd_ghosting_fast','Rastro de LCD']],'Suaviza transparências que piscam.'):''}<div class="wrap"><button class="btn" data-m="imgzero">Restaurar imagem</button></div>
  <h3 class="sect">Tela</h3>${gba?'':sl('ds','Telas do DS',[['tb','Empilhadas'],['lr','Lado a lado'],['t','Só a de cima'],['b','Só a de baixo']])+sl('gap','Espaço entre as telas',[[0,'Nenhum'],[5,'Pequeno'],[64,'Grande']])}${sl('orient','Orientação',[['auto','Girar com o celular'],['user','Seguir o sistema'],['portrait','Em pé'],['landscape','Deitado']])}${ln('hideBars','Ocultar cabeçalho e barras')}${sl('scrPos','Altura da imagem em pé',[['top','No topo'],['low','Mais perto dos botões']])}<div class="ln"><div class="tx">Tema deste jogo</div>${select('theme',[['','Igual ao do app'],...THEMES.map(t=>[t.id,t.name])],C.theme)}</div>${sl('skip','Pular quadros',[[0,'Não'],[1,'1'],[2,'2'],[3,'3']],'Use se o jogo estiver lento no seu aparelho.')}
  <div class="wrap"><button class="btn" data-m="capa">${ico('cam')} Usar esta tela como capa</button><button class="btn" data-m="foto">Salvar foto da tela</button></div>`},
 audio:()=>`${rg('vol','Volume',0,100)}${ln('mute','Silenciar áudio')}${ln('tMute','Sem som no turbo')}${game.sys==='gba'?ln('lp','Som mais suave','Filtra o chiado agudo dos jogos de GBA.'):''}`,
 controles:()=>`<h3 class="sect">Design do controle</h3>${designGallery(C.design,'data-design')}<div class="ln"><div class="tx">Acabamento</div><select data-fin aria-label="Acabamento">${FINISH.map(([a,b])=>`<option value="${a}" ${G.finish===a?'selected':''}>${b}</option>`).join('')}</select></div><div class="wrap"><button class="btn acc" data-m="editar">Mover e redimensionar botões</button></div><h3 class="sect">Botões na tela</h3>${ln('loadBtn','Voltar ao save na tela')}${ln('saveBtn','Salvar jogo na tela')}${pkKind?ln('pokeBtn','Painel Pokémon na tela','Abre o painel com um toque, sem passar pelo menu.'):''}${ln('shotBtn','Foto na tela')}${ln('muteBtn','Silenciar na tela')}<h3 class="sect">Posição e toque</h3>${sl('pos','Posição dos botões',[['classica','Clássica'],['baixa','Mais baixa'],['canhoto','Canhoto']])}
  ${rg('size','Tamanho dos controles',70,140,'%','Ajuste as áreas e botões ao tamanho da sua mão.')}${rg('opa','Visibilidade dos controles',20,100,'%','Deixe os controles mais discretos ou mais visíveis.')}${rg('opaL','Visibilidade deitado',10,100)}${ln('glow','Brilho ao pressionar')}${ln('show','Mostrar controles na tela','Desligue ao usar um controle Bluetooth. A engrenagem continua na tela.')}${ln('vib','Vibração dos botões')}${C.vib?sl('vibF','Força da vibração',[[1,'Leve'],[2,'Média'],[3,'Forte']]):''}${ln('slide','Deslizar entre botões','O dedo pode escorregar de um botão para outro.')}${ln('ab','A e B juntos','Tocar entre os dois aciona ambos.')}${rg('dead','Zona morta do direcional',5,40,'%','Área central que não responde. Aumente se o personagem andar sozinho.')}${ln('swap','Trocar A e B')}${ln('diag','Permitir diagonais no direcional')}
  <div class="wrap"><button class="btn" data-m="poszero">Restaurar posições e tamanhos</button><button class="btn" data-m="perfil">Importar / exportar perfil</button></div>`,
 trapacas:()=>`<div class="note">Use códigos feitos para a versão exata do seu jogo. Salve antes: um código errado pode travar a partida ou estragar o save.</div>${C.cheats.map((c,i)=>`<div class="ln"><div class="tx">${esc(c.name)}<p>${esc(c.code.split('\n')[0])}${c.code.includes('\n')?'…':''}</p></div><button class="sqb" data-m="chdel" data-v="${i}" aria-label="Apagar código">${ico('x')}</button><button class="sw ${c.on?'on':''}" role="switch" aria-checked="${!!c.on}" data-m="chsw" data-v="${i}" aria-label="${esc(c.name)}"><i></i></button></div>`).join('')}
  <section class="card set" style="margin-top:12px"><h3>Novo código</h3><input class="field" id="cn" placeholder="Nome (ex.: Dinheiro)" maxlength="40"><textarea id="cc" placeholder="${game.sys==='gba'?'GameShark, Action Replay ou CodeBreaker':'Action Replay DS'}&#10;Um código por linha" spellcheck="false"></textarea><button class="btn acc" style="margin-top:9px" data-m="chadd">Adicionar</button></section>`,
 avancado:()=>`${sl('resume','Ponto de retomada',[[1,'A cada 1 min'],[5,'A cada 5 min'],[10,'A cada 10 min'],[0,'Só ao pausar']],'Também ao pausar ou sair após 5 s de jogo. Mantém um ponto por jogo, separado dos saves manuais.')}${sl('sram','Gravação do cartucho',[[5,'5 segundos'],[15,'15 segundos'],[30,'30 segundos'],[60,'1 minuto']])}${ln('idle','Otimizar espera do jogo','Pula ciclos ociosos e ganha velocidade. Desligue se um jogo falhar. Vale ao reabrir.')}${ln('rewind','Voltar no tempo','Mostra um botão para segurar e rebobinar. Pesa no aparelho. Vale ao reabrir o jogo.')}
  <h3 class="sect">Placar na tela</h3>${ln('batt','Mostrar bateria')}${ln('clock','Mostrar horário')}${ln('sess','Tempo da sessão')}${ln('fps','Mostrar desempenho (FPS emulados)','O placar fica embaixo da imagem. Para mudar de lugar, use Mover e redimensionar botões.')}<h3 class="sect">Arquivos</h3>
  <div class="wrap"><button class="btn" data-m="impsav">Importar save (.sav)</button><button class="btn" data-m="expsav">Exportar save (.sav)</button><button class="btn" data-m="diag">Registrar diagnóstico (20 segundos)</button></div>`};
function menu(keep){const gs=keep?$$('.gal',$('#menu')).map(g=>g.scrollLeft):[];const m=$('#menu'),y=keep?$('.mp',m)?.scrollTop:0,x=$('.mt',m)?.scrollLeft||0,sec=(Date.now()-sessStart)/1000;
 m.innerHTML=`<div class="mh"><h1>Seu console</h1><span>${Math.floor(sec/60)} min · ${spd(C.speed)}</span><button class="rnd" data-m="fechar" aria-label="Voltar ao jogo">${ico('x')}</button></div>
 <div class="ml"><div class="mc"><button class="btn acc big" data-m="salvar">${ico('save')} Salvar jogo</button><button class="btn" data-m="voltar">${ico('undo')} Voltar ao save</button><button class="btn" data-m="todos">Todos os saves</button><button class="btn go" data-m="fechar">${ico('play')} Continuar</button><button class="btn go" data-m="lib">${ico('exit')} Sair do jogo</button></div><p class="mi">${esc(info||'Nenhum save nesta sessão')}</p>${undo?'<button class="btn out" data-m="undo">Desfazer carregamento</button>':''}${pkBar()}</div>
 <div class="hs mt" data-seg="mt">${[['partida','Partida'],['imagem','Imagem'],['audio','Áudio'],['controles','Controles'],['trapacas','Trapaças'],['avancado','Avançado']].map(([k,t])=>`<button data-m="tab" data-v="${k}" class="${mtab===k?'on':''}">${t}</button>`).join('')}</div><div class="mp ${keep?'':'sw-in'}">${TABS[mtab]()}</div>`;
 pkIcons(m);$$('input[type=range]',m).forEach(fillRange);$$('.gal',m).forEach((g,i)=>{if(keep)g.scrollLeft=gs[i]||0;else{const o=$('.on',g);if(o)g.scrollLeft=o.offsetLeft-g.clientWidth/2+o.offsetWidth/2}});segs(m);$('.mp',m).scrollTop=y||0;$('.mt',m).scrollLeft=x;const on=$('.mt .on',m);if(!keep&&on)on.scrollIntoView({inline:'nearest',block:'nearest'})}
function change(k){saveC();if(k==='theme')applyTheme(C.theme);if(k==='cc')gm.setVariable('mgba_color_correction',C.cc);if(k==='blend')gm.setVariable('mgba_interframe_blending',C.blend);if(k==='lp')gm.setVariable('mgba_audio_low_pass_filter',C.lp?'enabled':'disabled');if(k==='gap')gm.setVariable('desmume_screens_gap',String(C.gap));if(k==='tMute')volume();if(k==='tSkip')skip();if(k==='mute'||k==='vol')volume();if(k==='orient'||k==='hideBars')bars();if(k==='fx')shader();if(k==='fxi'&&C.fx==='nitidez'){clearTimeout(shT);shT=setTimeout(shader,140)}if(k==='ds')gm.setVariable('desmume_screens_layout',dsVar());if(k==='skip')skip();if(k==='resume'||k==='sram')timers();if(k==='batt')readBatt();draw()}
const dsVar=()=>({tb:'top/bottom',lr:'left/right',t:'top only',b:'bottom only'}[C.ds]);
function skip(){const n=Math.max(+C.skip,C.tSkip&&(rate===0||rate>=3)?2:0);if(game.sys==='nds')gm.setVariable('desmume_frameskip',String(n));else{gm.setVariable('mgba_frameskip',n?'fixed_interval':'disabled');gm.setVariable('mgba_frameskip_interval',String(n))}}
let shT;async function shader(){if(C.fx==='nitidez'){E.config.shaders={x:SHARP(C.fxi/100)};return E.enableShader('x')}
 if(C.fx==='hq'||C.fx==='crt'){await filters();E.config.shaders=window.EJS_SHADERS}E.enableShader({hq:'2xScaleHQ.glslp',crt:'crt-easymode.glslp'}[C.fx]||'disabled')}
function bars(){if(!N)return;N.setImmersive(C.hideBars);N.setOrientation(C.orient)}
function cheats(){gm.resetCheat();C.cheats.filter(c=>c.on).forEach((c,i)=>gm.setCheat(i,1,c.code.trim().split(/\s*\n\s*/).join('+')))}
async function allSaves(){const l=await DB.states(GID);const u=[];const k=await dialog(`<h2>Todos os saves</h2><p>Toque para carregar. Use ⋯ para renomear ou apagar.</p><div class="save-l ${game.sys}">${l.map(s=>{let t='';if(s.thumb){const x=URL.createObjectURL(s.thumb);u.push(x);t=`<div class="th" style="background-image:url('${x}')"></div>`}return `<div class="box">${t}<button class="tx" style="text-align:left" data-k="l${s.id}">${esc(stateName(s))}<small class="mut">${fDate(s.at)}, ${fTime(s.at)}</small></button><button class="sqb" data-k="o${s.id}" aria-label="Opções">${ico('dots')}</button></div>`}).join('')||'<p>Nenhum ponto salvo ainda.</p>'}</div><button class="btn" data-close>Fechar</button>`,(d,c)=>$$('[data-k]',d).forEach(b=>b.onclick=()=>c(b.dataset.k))).result;
 u.forEach(URL.revokeObjectURL);if(!k)return;const id=+k.slice(1),s=l.find(x=>x.id===id);if(k[0]==='l'){await loadPoint(id);closeMenu(true);return}
 const o=await menuBox(stateName(s),[['nome','Renomear'],['copia',s.kind==='resume'&&'Guardar cópia'],['del','Apagar','bad']].filter(x=>x[1]));if(o==='nome'){const n=await promptBox('Nome do ponto',stateName(s));if(n){s.label=n;await DB.put('states',s)}}if(o==='copia'){const c={...s,kind:'quick',label:'Cópia da retomada'};delete c.id;await DB.addState(c,await DB.get('blobs',id))}
 if(o==='del'&&await confirmBox('Apagar ponto?',stateName(s),'Apagar'))await DB.delState(id);return allSaves()}
const M={continuar:()=>closeMenu(true),painel:(v,b)=>showPanel(b),fx:v=>{const f=fxOf(v);C.fx=v;if(f[2])C.fxi=f[2];change('fx');menu(true)},imgzero:()=>{Object.assign(C,{fx:'none',bri:100,sat:100,con:100,warm:0,crisp:true,cc:'OFF',blend:'OFF'});for(const k of ['fx','cc','blend'])change(k);menu(true);toast('Imagem restaurada.')},girar:()=>{C.orient=isLand()?'portrait':'landscape';saveC();bars();closeMenu(true);toast(`Tela ${isLand()?'em pé':'deitada'}. Para voltar a girar com o celular, use Imagem → Orientação.`)},fechar:()=>closeMenu(),salvar:async()=>{await quickSave();menu(true)},voltar:backToSave,todos:allSaves,undo:undoLoad,tab:v=>{mtab=v;menu()},vel:v=>{setSpeed(+v);menu(true)},cart:async()=>{lastSram=null;await flushSram();toast(lastSram?'Cartucho gravado.':'O jogo ainda não gravou nada no cartucho.')},lib:leave,
 reset:async()=>{if(await confirmBox('Reiniciar o jogo?','O que não foi salvo dentro do jogo se perde. O ponto de retomada foi guardado.','Reiniciar')){undo=gm.getState();gm.restart();closeMenu(true)}},fit:v=>{C.fit=v;change('fit');menu(true)},
 capa:async()=>{if(!lastThumb)return toast('Jogue um pouco antes.');const b=await createImageBitmap(lastThumb),s=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(b,(b.width-s)/2,0,s,s,0,0,480,480);await DB.put('covers',await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),GID);toast('Capa atualizada.')},
 foto:()=>lastThumb?saveFile(`${game.name} ${Date.now()}.jpg`,lastThumb,'image/jpeg'):toast('Jogue um pouco antes.'),editar:()=>editStart(),
 poszero:()=>{C.layout={};C.size=100;C.pos='classica';change();menu(true);toast('Posições restauradas.')},
 perfil:async()=>{const k=await menuBox('Perfil de controles e imagem',[['e','Exportar este perfil'],['i','Importar perfil']]);if(k==='e')await saveFile(game.name+' perfil.json',new TextEncoder().encode(JSON.stringify({app:'lagann-perfil',cfg:{...C,cheats:[]}},null,1)),'application/json');
  if(k==='i'){const [f]=await pick('');if(!f)return;let j;try{j=JSON.parse(await f.text())}catch{}if(j?.app!=='lagann-perfil')return toast('Esse arquivo não é um perfil deste emulador.');for(const q in D)if(q!=='cheats'&&q in j.cfg&&typeof j.cfg[q]===typeof D[q])C[q]=j.cfg[q];C.ds in{tb:1,lr:1,t:1,b:1}||(C.ds='tb');C.fx=fxOf(C.fx)[0];if(!DESIGNS.some(d=>d[0]===C.design))C.design='disco';change();volume();bars();shader();timers();menu();toast('Perfil importado.')}},
 chadd:async()=>{const n=$('#cn').value.trim(),c=$('#cc').value.trim();if(!/[0-9a-f]{6,}/i.test(c))return toast('Cole um código válido.');C.cheats.push({name:n||'Código '+(C.cheats.length+1),code:c,on:true});await saveC();cheats();menu(true)},chsw:v=>{C.cheats[v].on=!C.cheats[v].on;saveC();cheats();menu(true)},chdel:v=>{C.cheats.splice(v,1);saveC();cheats();menu(true)},
 expsav:async()=>{await flushSram();await exportSram(game)},impsav:async()=>{if(await importSram(game)){exiting=true;ready=false;await sleep(700);location.replace(`play.html?g=${encodeURIComponent(GID)}&s=none`)}},
 diag:async()=>{closeMenu(true);toast('Gravando por 20 segundos. Continue jogando.');const a=[];for(let i=0;i<20;i++){await sleep(1000);a.push(Math.round(fpsNow))}await copyText(`Multi Emulator ${VERSION} · ${game.name} (${game.sys}) · ${spd(C.speed)} · efeito ${C.fx} · pular ${C.skip}\nQuadros/s: ${a.join(' ')}\nMédia ${Math.round(a.reduce((x,y)=>x+y)/20)} · tela ${innerWidth}x${innerHeight}@${RDPR}\n${N?N.info():''}\n${navigator.userAgent}`);toast('Diagnóstico copiado.')}};
$('#menu').addEventListener('click',e=>{const s=e.target.closest('[data-sw]');if(s){const k=s.dataset.sw;C[k]=!C[k];change(k);menu(true);return}const dg=e.target.closest('[data-design]');if(dg){C.design=dg.dataset.design;change('design');return menu(true)}const b=e.target.closest('[data-m]');if(b)run(()=>M[b.dataset.m](b.dataset.v,b))});
$('#menu').addEventListener('change',e=>{if('fin' in e.target.dataset){G.finish=e.target.value;saveG();applyTheme(C.theme);return menu(true)}const k=e.target.dataset.sel;if(!k)return;C[k]=typeof D[k]==='number'?+e.target.value:e.target.value;change(k);menu(true)});
$('#menu').addEventListener('input',e=>{const k=e.target.dataset.r;if(!k)return;C[k]=+e.target.value;$('#v-'+k).textContent=C[k]+e.target.dataset.u;change(k)});

/* ---------- editor de posições: painel arrastável, alinhamento magnético e desfazer ---------- */
const eptr=new Map(),orient=()=>isLand()?'land':'port';
function editStart(){$('#menu').hidden=true;editing={sel:null,raw:null,hist:[]};document.body.classList.add('editing');draw();const e=$('#edit'),ks=Object.keys(L);
 e.innerHTML=`<div class="eh">${ico('list')}<b>Editar botões</b><button class="btn acc" data-e="ok">Concluir</button></div><p>Toque num botão e arraste. Segure este título para mover o painel.</p>${select('ek',[['','Escolha um botão'],...ks.map(k=>[k,LABEL[k]])],'')}<div class="er"><span>Tamanho individual</span><span id="ev">100%</span></div><input type="range" id="es" min="50" max="250" step="5" value="100" aria-label="Tamanho individual">
 <div class="ln" style="padding:6px 0;border:0;min-height:0"><div class="tx" style="font-size:.9rem">Alinhar com os outros</div>${toggle('near',C.near)}</div><div class="eb"><button class="btn" data-e="undo">Desfazer</button><button class="btn" data-e="one">Só este</button><button class="btn" data-e="reset">Tudo</button></div>`;
 e.hidden=false;e.classList.remove('pop');e.offsetWidth;e.classList.add('pop');placePanel(G.edPos?.[orient()]||[.5,isLand()?0:.62]);mark()}
function placePanel(p){const e=$('#edit'),w=e.offsetWidth,h=e.offsetHeight,x=Math.min(innerWidth-w-4,Math.max(4,p[0]*innerWidth-w/2)),y=Math.min(innerHeight-46,Math.max(4,p[1]*innerHeight-h/2));e.style.left=x+'px';e.style.top=y+'px'}
let pdrag=null;$('#edit').addEventListener('pointerdown',e=>{if(!e.target.closest('.eh')||e.target.closest('button'))return;const p=$('#edit');pdrag=[e.clientX-p.offsetLeft,e.clientY-p.offsetTop,e.pointerId];p.classList.add('drag');p.classList.remove('pop');p.setPointerCapture(e.pointerId);tick()});
$('#edit').addEventListener('pointermove',e=>{if(!pdrag||e.pointerId!==pdrag[2])return;e.stopPropagation();const p=$('#edit');placePanel([(e.clientX-pdrag[0]+p.offsetWidth/2)/innerWidth,(e.clientY-pdrag[1]+p.offsetHeight/2)/innerHeight])});
for(const n of ['pointerup','pointercancel'])$('#edit').addEventListener(n,()=>{if(!pdrag)return;pdrag=null;const p=$('#edit');p.classList.remove('drag');G.edPos={...(G.edPos||{}),[orient()]:[(p.offsetLeft+p.offsetWidth/2)/innerWidth,(p.offsetTop+p.offsetHeight/2)/innerHeight]};saveG()});
const snapshot=()=>{editing.hist.push(JSON.stringify(C.layout));if(editing.hist.length>40)editing.hist.shift()};
/* só a tecla editada é atualizada: a tela inteira não precisa ser refeita a cada movimento */
function editSet(k,fn){const o=orient(),l=C.layout[o]=C.layout[o]||{},q=L[k];l[k]=l[k]||{x:q.x/innerWidth,y:q.y/innerHeight,s:1};fn(l[k]);L=layout();const el=$(`#pad [data-k="${k}"]`);if(el)el.style.cssText=at(k);info2()}
function info2(){const o=C.layout[orient()]?.[editing.sel],v=Math.round((o?.s||1)*100),i=$('#es');if(!i)return;i.value=v;fillRange(i);$('#ev').textContent=v+'%'}
function mark(){$$('#pad .k').forEach(e=>e.classList.toggle('sel',e.dataset.k===editing.sel));const s=$('#edit select');if(s)s.value=editing.sel||'';$('#es').disabled=!editing.sel;info2()}
const guide=(id,v)=>{const g=$(id);g.hidden=v===null;if(v!==null)g.style[id==='#gx'?'left':'top']=v+'px'};
function editDown(e,k){if(!eptr.size){if(editing.sel!==k)tick();editing.sel=k;snapshot();editing.raw=[L[k].x,L[k].y]}eptr.set(e.pointerId,{x:e.clientX,y:e.clientY});editing.d=null;mark()}
function editMove(e){const p=eptr.get(e.pointerId);if(!p||!editing.sel)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(eptr.size===2){const [a,b]=[...eptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(editing.d)editSet(editing.sel,o=>{o.s=Math.min(2.5,Math.max(.5,o.s*d/editing.d))});editing.d=d;return}
 const W=innerWidth,H=innerHeight,r=editing.raw;r[0]+=dx;r[1]+=dy;let x=Math.min(W-8,Math.max(8,r[0])),y=Math.min(H-8,Math.max(8,r[1])),gx=null,gy=null;
 if(C.near){let bx=7,by=7;const xs=[W/2],ys=[H/2];for(const k in L)if(k!==editing.sel){xs.push(L[k].x,W-L[k].x);ys.push(L[k].y)}for(const v of xs)if(Math.abs(v-r[0])<bx){bx=Math.abs(v-r[0]);x=v;gx=v}for(const v of ys)if(Math.abs(v-r[1])<by){by=Math.abs(v-r[1]);y=v;gy=v}
  const key=gx+'|'+gy;if(key!==editing.g&&(gx!==null||gy!==null))tick();editing.g=key}
 guide('#gx',gx);guide('#gy',gy);editSet(editing.sel,o=>{o.x=x/W;o.y=y/H})}
function editUp(e){eptr.delete(e.pointerId);if(editing)editing.d=null;guide('#gx',null);guide('#gy',null)}
function editEnd(){editing=null;eptr.clear();document.body.classList.remove('editing');$('#edit').hidden=true;guide('#gx',null);guide('#gy',null);saveC();$('#menu').hidden=false;menu();draw()}
$('#edit').addEventListener('click',e=>{if(e.target.closest('[data-sw=near]')){C.near=!C.near;const b=$('#edit .sw');b.classList.toggle('on',C.near);b.setAttribute('aria-checked',C.near);return}const k=e.target.closest('[data-e]')?.dataset.e,o=orient();if(k==='ok')return editEnd();
 if(k==='undo'){const h=editing.hist.pop();if(!h)return toast('Nada para desfazer.');C.layout=JSON.parse(h)}else if(k==='one'){if(!editing.sel)return toast('Escolha um botão.');snapshot();if(C.layout[o])delete C.layout[o][editing.sel]}else if(k==='reset'){snapshot();delete C.layout[o]}else return;draw();mark()});
$('#edit').addEventListener('change',e=>{if(e.target.dataset.sel==='ek'){editing.sel=e.target.value||null;mark()}});
let eg=0;$('#edit').addEventListener('input',e=>{if(e.target.id!=='es'||!editing?.sel)return;if(Date.now()-eg>700)snapshot();eg=Date.now();editSet(editing.sel,o=>{o.s=e.target.value/100})});
$('#idle').addEventListener('click',()=>resume());
addEventListener('resize',()=>{if(editing)setTimeout(()=>{if(editing){placePanel(G.edPos?.[orient()]||[.5,isLand()?0:.62]);mark()}},60)});

/* ---------- Pokémon: leitura direta da memória do jogo ----------
   Uma única busca acha onde o motor guarda a memória do GBA. Depois disso ler o time é só olhar,
   sem gerar pontos de save nem pausar. */
let pkKind='',pkAt=null,pkD=null,pkLast='',pkTry=0,pkR=null,romBlob=null;
function pkFind(){if(pkAt||pkTry>3||!pkKind||!PK.GAMES[pkKind].live)return;pkTry++;const st=gm.getState(),m=PK.split(st);if(!m)return;const H=E.Module.HEAPU8,W=new Int32Array(H.buffer,H.byteOffset,H.byteLength>>2);
 const place=u=>{const v=new DataView(u.buffer,u.byteOffset,u.byteLength),seen=new Map();let best=-1;for(let i=0;i<u.length;i+=4){const x=v.getInt32(i,true);if(x&&x!==-1&&(x>>>24)&&(x>>>16&255)&&(x>>>8&255)&&(x&255)){best=i;seen.set(x,(seen.get(x)||0)+1);if(seen.size>400)break}}for(let i=0;i<u.length&&seen.size;i+=4)if(seen.get(v.getInt32(i,true))===1){best=i;break}if(best<0)return[];
  const key=v.getInt32(best,true),l=[];for(let p=W.indexOf(key);p>=0&&l.length<40;p=W.indexOf(key,p+1)){const b=p*4-best;if(b<0||b+u.length>H.length)continue;let same=true;for(let i=0;i<u.length;i++)if(H[b+i]!==u[i]){same=false;break}if(same)l.push(b)}return l};
 /* descarta cópias dentro de pontos de save, que trazem o nome do jogo no cabeçalho */
 const name=st.subarray(m.at+16,m.at+28),copy=b=>name.every((c,i)=>H[b+16+i]===c),ew=place(m.ew).filter(b=>!copy(b-0x21000)),iw=place(m.iw).filter(b=>!copy(b-0x19000));if(ew.length&&iw.length)pkAt=[ew[0],iw[0]]}
function pkRead(D,deep){if(!pkKind)return null;let r=null;if(pkAt){const H=E.Module.HEAPU8;r=PK.fromRam(H.subarray(pkAt[0],pkAt[0]+0x40000),H.subarray(pkAt[1],pkAt[1]+0x8000),pkKind)}else if(deep){r=PK.fromState(gm.getState(),pkKind)}
 if(!r&&deep){const u=gm.getSaveFile(true);if(useful(u))r=PK.fromSram(u,pkKind);if(r)r.when=Date.now()}return prep(r,D,deep)}
async function pkPoll(){if(!ready||paused||document.hidden)return;if(pkKind){try{pkD=pkD||await PK.data();pkFind();const r=pkRead(pkD);if(r){pkR=r;const k=[r.badges,r.clear,r.nOwn,r.nSee,r.h,r.money>=1e5,r.party.map(m=>[m.sp,m.lvl,m.friend>=220,m.shiny])].join();if(k!==pkLast){pkLast=k;celebrate(await awardPk(game,r))}}}catch(e){console.warn('pokémon',e)}}}
let pkN=0;const pkTick=async()=>{await pkPoll();if(ready&&!paused&&pkN++%6===0){const s=(Date.now()-sessStart)/1000;streak(s);const gs=await DB.all('games');celebrate(await awardApp(gs,played))}};
async function showPanel(el){if(!ready)return;const b=el?.getBoundingClientRect?.();if(!paused)await pause(true);openPanel({game,rom:romBlob,live:true,read:D=>pkRead(D,true),at:b?[b.left+b.width/2,b.top+b.height/2]:L.dex?[L.dex.x,L.dex.y]:undefined});pkOpen=$('#menu').hidden}
let pkOpen=false;const _close=closePanel;closePanel=()=>{_close();if(pkOpen){pkOpen=false;resume()}};
function pkBar(){if(!pkKind)return'';try{if(pkD)pkR=pkRead(pkD)||pkR}catch{}const r=pkR;return `<button class="pkb" data-m="painel">${r?r.party.map(m=>`<i class="ic" data-ic="${m.egg?412:m.sp}" data-n="${two(m.name)}"><b></b></i>`).join(''):`<span class="coin t-s"><i></i>${gl('rede')}</span>`}<span class="tx">Painel Pokémon<small class="${r?.foe?'hot':''}">${r?.foe?'Em batalha: veja o adversário':r?`${r.badges.reduce((a,b)=>a+b,0)} de 8 insígnias`:'Time, Pokédex e medalhas'}</small></span><span class="go">›</span></button>`}
const pkIcons=m=>{if(pkKind&&pkD&&$('.pkb [data-ic]',m))artOf(GID,romBlob,pkD).then(A=>hydrate(m,A)).catch(()=>{})};

/* ---------- relógios ---------- */
let tS,tR;function timers(){clearInterval(tS);clearInterval(tR);tS=setInterval(()=>{if(!paused)flushSram().catch(console.error)},C.sram*1000);if(+C.resume)tR=setInterval(async()=>{if(!paused){lastThumb=await shot();saveResume().catch(console.error)}},C.resume*60000)}
let hudKey='';function hud(){const h=$('#hud');if(!h)return;const b=parseInt(batt),pct=fpsNow/60/(C.speed||1),v=[C.batt&&[batt||'…',b<=20?'low':b>=80?'good':''],C.clock&&[fTime(Date.now()),''],C.sess&&[fDur(Math.floor((Date.now()-sessStart)/6e4)*60),''],C.fps&&(paused&&!editing?['Pausado','']:[`${Math.round(fpsNow)} FPS`,C.speed&&pct<.8?'slow':''])].filter(Boolean),k=JSON.stringify(v);if(k===hudKey)return;hudKey=k;h.innerHTML=v.map(([t,c])=>`<b class="${c}">${t}</b>`).join('')}
function readBatt(){if(!C.batt)return;if(N)batt=N.battery()+'%';else navigator.getBattery?.().then(b=>{batt=Math.round(b.level*100)+'%';hud()})}
let fA=0,tA=0;setInterval(()=>{if(!ready)return;const t=performance.now(),f=gm.getFrameNum();if(!paused&&tA&&f>=fA){fpsNow=(f-fA)/(t-tA)*1000;played+=(t-lastTick)/1000;
  if(C.adaptive&&C.speed>1&&rate===C.speed){lowSecs=fpsNow<C.speed*60*.8?lowSecs+1:0;if(lowSecs>=5){toast(`Turbo reduzido para ${C.speed-1}×.`);setSpeed(C.speed-1)}}}
 fA=f;tA=paused?0:t;lastTick=t;if(s60++%30===0)readBatt();hud()},1000);let s60=0;

/* ---------- partida do motor ---------- */
const fail=m=>{$('#splash').classList.remove('off');$('#splash').innerHTML=`<h2>Não foi possível abrir o jogo</h2><p class="mut">${esc(m)}</p><button class="btn acc" onclick="location.replace('index.html')">Voltar à biblioteca</button>`};
(async()=>{try{
 game=await DB.get('games',GID);if(!game)return fail('Jogo não encontrado.');C={...D,...(game.cfg||{})};C.layout={...(C.layout||{})};C.cheats=[...(C.cheats||[])];
 if(C.theme)applyTheme(C.theme);const cb=await DB.get('covers',GID);if(cb)cov=URL.createObjectURL(cb);$('#splash').innerHTML=splashHTML(SYS[game.sys].name);if(!G.bootAnim)$('#splash').classList.add('plain');DB.editGame(GID,g=>{g.sessions=(g.sessions||0)+1});if(G.hz60&&N&&N.setRefresh)N.setRefresh(60);bars();N&&N.keepOn(true);draw();
 const rom=await DB.get('roms',GID);if(!rom)return fail('A ROM não está neste aparelho. Importe o arquivo de novo.');romBlob=rom;if(game.sys==='gba')pkKind=PK.kind(await PK.code(rom));
 const sram=await DB.get('srams',GID),st=START==='resume'?(await DB.states(GID)).find(s=>s.kind==='resume'):START!=='none'?{id:+START}:null;
 /* o save do cartucho vive no banco do app; dentro do motor ele fica só na memória */
 const GMp=window.EJS_GameManager.prototype;
 GMp.mountFileSystems=async function(){const dir=game.sys==='gba'?'mGBA':'DeSmuME 2015',ext=game.sys==='gba'?'srm':'dsv';this.mkdir('/data');this.mkdir('/data/saves');this.FS.mount(this.FS.filesystems.MEMFS,{},'/data/saves');this.mkdir('/data/saves/'+dir);if(sram)this.FS.writeFile(`/data/saves/${dir}/jogo.${ext}`,sram.data)};
 const cfg0=GMp.getRetroArchCfg;GMp.getRetroArchCfg=function(){return cfg0.call(this).replace('autosave_interval = 60','autosave_interval = 0').replace('audio_latency = 64','audio_latency = 128\naudio_sync = false\nnotification_show_fast_forward = false\nnotification_show_save_state = false')};
 lastSram=sram?sram.data:null;const n=String(+C.skip||0);
 patchEngine();E=new EmulatorJS('#game',{gameUrl:await rom.arrayBuffer(),gameName:'jogo',system:game.sys==='gba'?'mgba':'desmume2015',dataPath:'engine/',startOnLoad:true,disableDatabases:true,disableLocalStorage:true,noAutoFocus:true,volume:C.mute?0:C.vol/100,backgroundColor:'#000',shaders:{},
  defaultOptions:{rewindEnabled:C.rewind?'enabled':'disabled','save-save-interval':'0',mgba_skip_bios:'ON',mgba_idle_optimization:C.idle?'Detect and Remove':'Remove Known',mgba_color_correction:C.cc,mgba_interframe_blending:C.blend,mgba_audio_low_pass_filter:C.lp?'enabled':'disabled',desmume_screens_gap:String(C.gap),mgba_frameskip:n!=='0'?'fixed_interval':'disabled',mgba_frameskip_interval:n,desmume_pointer_type:'touch',desmume_frameskip:n,desmume_screens_layout:dsVar()}});
 let dead=false;const watch=setInterval(()=>{if(E.failedToStart){clearInterval(watch);dead=true;fail(E.textElem?.innerText||'O arquivo pode estar corrompido.')}},300);setTimeout(()=>{if(!ready&&!dead)$('#sm').textContent='Está demorando mais que o normal…'},20000);
 E.on('start',async()=>{clearInterval(watch);gm=E.gameManager;const t0=Date.now();while(gm.getFrameNum()<3&&Date.now()-t0<4000)await sleep(30);
  ready=true;paused=false;takeLoop();lastTick=performance.now();sessStart=Date.now();volume();if(['hq','crt','nitidez'].includes(C.fx))await shader();if(C.cheats.some(c=>c.on))cheats();
  if(st)await run(()=>loadPoint(st.id,true));else if(START==='resume'&&sram)toast('Save do cartucho carregado.');
  if(C.speed!==1)setRate(C.speed);timers();draw();setTimeout(()=>{pkTick();setInterval(pkTick,5000)},6000);$('#splash').classList.add('off');document.body.classList.add('live');DB.editGame(GID,g=>{g.last=Date.now()});if(document.hidden)window.lagannPause()});
}catch(e){console.error(e);fail(e.message)}})();
