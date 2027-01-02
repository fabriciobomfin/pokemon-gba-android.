/* Biblioteca, saves e ajustes */
'use strict';
let view=sessionStorage.getItem('v')||G.startView, stab='aparencia', tcat='all', q='', filter=G.filter, more=new Set(), games=[], covers={}, urls=[];
const app=$('#app'), ACC=['#b39cf9','#6bdcc4','#84adff','#f3b672','#ea96c5','#d5dfe9'];
const url=b=>{const u=URL.createObjectURL(b);urls.push(u);return u};
async function load(){games=await DB.all('games');const ks=(await DB.keys('covers'));await Promise.all(ks.map(async k=>{if(!covers[k])covers[k]=URL.createObjectURL(await DB.get('covers',k))}))}
const initials=n=>{const w=n.replace(/[\[(].*?[\])]/g,'').trim().split(/[\s\-_]+/).filter(Boolean);return esc(((w[0]||'?')[0]+(w[1]?w[1][0]:(w[0]||'')[1]||'')).toUpperCase())};
const hue=id=>(parseInt(id.slice(4,8),16)||0)%70-35;
const cover=g=>covers[g.id]?`<div class="cv" style="background-image:url('${covers[g.id]}')"></div>`:`<div class="cv gen" style="--h:${hue(g.id)}deg"><span>${initials(g.name)}</span></div>`;
const head=()=>`<header class="top main"><img src="logo.png" alt=""><b>Multi <span>Emulator</span></b><button class="rnd" data-a="geral" aria-label="Configurações gerais">${ico('gear')}</button></header>`;
const back=t=>`<header class="top"><button class="rnd" data-a="voltar" aria-label="Voltar">${ico('left')}</button><b>${t}</b></header>`;
const played=()=>games.filter(g=>g.last).sort((a,b)=>b.last-a.last);

/* ---------- Jogos ---------- */
function vJogos(){
 const rec=played(), l=rec[0], ds=fDate;
 const hero=l&&G.showLast?`<section class="card hero"><svg class="mt" viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="292" cy="46" r="25" fill="var(--acc)" opacity=".28"/><circle cx="292" cy="46" r="34" fill="var(--acc)" opacity=".1"/><path d="M60 170 170 92l50 36 62-44 78 48v38z" fill="var(--acc)" opacity=".13"/><path d="M0 170l120-38 90 22 90-46 60 24v38z" fill="var(--acc)" opacity=".16"/><path d="M240 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--acc)" opacity=".5"/></svg>
  ${cover(l)}<div class="in"><small>ÚLTIMA PARTIDA</small><h2>${esc(l.name)}</h2><span>${SYS[l.sys].name} · ${ds(l.last).slice(0,5)}, ${fTime(l.last)}</span>
  <div class="row"><button class="btn acc sm" data-a="retomar" data-g="${l.id}">Retomar</button><button class="btn sm" data-a="abrir" data-g="${l.id}">Abrir jogo</button></div></div></section>`:'';
 const recs=rec.length>1&&G.showRecent?`<h2 class="sec">Recentes</h2><div class="hs">${rec.slice(0,8).map(g=>`<button data-a="retomar" data-g="${g.id}">${esc(g.name)}</button>`).join('')}</div>`:'';
 return `${head()}${updBanner()}${hero}${recs}<div class="hd"><h1>Biblioteca<small>${games.length}</small></h1><button class="btn acc sm" data-a="importar">${ico('plus')} Importar</button></div>
 <div class="srch">${ico('search')}<input class="field" id="q" type="search" placeholder="Buscar jogo" aria-label="Buscar jogo" value="${esc(q)}"></div>
 <div class="hs chips" data-seg="chips">${[['all','Todos'],['gba','GBA'],['nds','Nintendo DS'],['fav','★ Favoritos'],...[...new Set(games.map(g=>g.coll).filter(Boolean))].sort().map(c=>['c:'+c,c]),...(games.some(g=>g.status==='zerado')?[['z','Zerados']]:[])].map(([k,t])=>`<button data-a="filtro" data-k="${esc(k)}" class="${filter===k?'on':''}">${esc(t)}</button>`).join('')}</div>
 <div class="srt"><span class="mut">Ordenar</span>${select('sort',[['recent','Recentes'],['name','Nome'],['added','Adicionados'],['time','Mais jogados']],G.sort)}<button data-a="visao">${ico(G.view==='grid'?'list':'grid')} ${G.view==='grid'?'Lista':'Grade'}</button></div><div id="lib">${lib()}</div>`}
function lib(){
 const nq=q.toLowerCase();let l=games.filter(g=>(filter==='all'||(filter==='fav'?g.fav:filter==='z'?g.status==='zerado':filter.startsWith('c:')?g.coll===filter.slice(2):g.sys===filter))&&g.name.toLowerCase().includes(nq));
 l.sort({recent:(a,b)=>(b.last||b.added)-(a.last||a.added),name:(a,b)=>a.name.localeCompare(b.name,'pt-BR'),added:(a,b)=>b.added-a.added,time:(a,b)=>(b.time||0)-(a.time||0)}[G.sort]);
 if(!l.length){const none=!games.length;return `<div class="card empty"><img src="logo.png" alt=""><h2>${none?'Sua biblioteca está vazia':'Nenhum jogo encontrado'}</h2><p class="mut">${none?'Importe seus arquivos .gba, .nds ou .zip para começar.':'Experimente outra busca ou filtro.'}</p>${none?`<button class="btn acc" data-a="importar">${ico('plus')} Importar jogo</button>`:''}</div>`}
 return `<div class="games ${G.view==='list'?'list':''}">${l.map(g=>`<article class="g" data-game="${g.id}"><button class="cvb" data-a="capa" data-g="${g.id}" aria-label="Jogar ${esc(g.name)}">${cover(g)}</button>${G.showName?`<h3>${esc(g.name)}</h3>`:''}<div class="bt">${G.showTag?`<span class="tag">${SYS[g.sys].tag}</span>`:'<span></span>'}${g.missing?'<span class="mut">sem ROM</span>':G.showDate?`<span class="mut">${fDate(g.last||g.added)}</span>`:''}</div>
 <div class="bt ac2"><button class="st ${g.fav?'on':''}" data-a="fav" data-g="${g.id}" aria-label="Favorito" aria-pressed="${!!g.fav}">${ico('star')}</button><button class="dt" data-a="detalhes" data-g="${g.id}">Detalhes</button></div></article>`).join('')}</div>`}

/* ---------- Atualização pelo GitHub ---------- */
let U={estado:'',novidades:[]},updQuiet=false;
/* automática: procura ao abrir e ao voltar para o app; só reinicia sozinha se ninguém estiver usando a tela */
let updMexeu=false,updSeletor=0,updInicio=0;
addEventListener('pointerdown',e=>{if(!e.target.closest?.('.intro'))updMexeu=true},true);addEventListener('keydown',()=>updMexeu=true,true);
const updNota=r=>{try{localStorage.setItem('lagann.auto',JSON.stringify({t:Date.now(),r}))}catch{}};
const updUltima=()=>{try{const a=JSON.parse(localStorage.getItem('lagann.auto'));return a?`Última verificação automática: ${new Date(a.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} — ${esc(a.r)}`:'Ainda não houve verificação automática.'}catch{return ''}};
const updLivre=()=>!updMexeu&&!leaving&&!dialogs.length&&!picking&&Date.now()-pickedAt>6e4&&document.activeElement?.tagName!=='INPUT';
function updAplica(){if(U.estado!=='pronta'||!G.autoUpd||!updLivre()||Date.now()-(+sessionStorage.getItem('updR')||0)<6e4)return false;sessionStorage.setItem('updR',Date.now());toast('Atualizando…');N.updateRestart();return true}
function updAuto(frio){if(!N?.updateCheck||!G.autoUpd||picking||['verificando','baixando','instalando','pronta'].includes(U.estado)||Date.now()-updInicio<6e4)return;
 if(!frio&&Date.now()-(+localStorage.getItem('lagann.upd')||0)<6e5)return;
 if(navigator.onLine===false)return updNota('sem internet');
 updInicio=Date.now();try{localStorage.setItem('lagann.upd',updInicio)}catch{}updQuiet=true;N.updateCheck()}
window.lagannResume=()=>{if(picking||Date.now()-pickedAt<6e4)return;updMexeu=false;if(!updAplica())updAuto()};
const mb=b=>b>1048576?(b/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1024))+' KB';
const updText=()=>({'':'Toque para procurar novidades no GitHub.',verificando:'Procurando…',atual:'Você está na versão mais recente.',nova:`Há uma atualização${U.versao&&U.versao!==VERSION?' ('+esc(U.versao)+')':''}: ${U.arquivos} ${U.arquivos===1?'arquivo':'arquivos'}, ${mb(U.bytes||0)}.${U.ruim?' Ela não abriu bem da última vez.':''}`,apk:`A versão ${esc(U.versao||'')} traz mudanças no próprio Android. O instalador vai pedir sua confirmação; nada é apagado.`,baixando:U.total>1?`Baixando ${U.feito} de ${U.total}…`:'Baixando…',instalando:'Confirme na janela do Android.',pronta:'Tudo pronto. Reinicie para usar.',erro:esc(U.erro||'Algo deu errado.')}[U.estado]);
const updButton=()=>{const d=['verificando','baixando'].includes(U.estado),[a,t]={nova:['updGo','Atualizar agora'],apk:['updApk','Baixar e instalar'],pronta:['updNow','Reiniciar agora']}[U.estado]||['updCheck','Verificar agora'];return `<button class="btn acc" data-a="${a}" ${d?'disabled':''}>${t}</button>`};
const updBanner=()=>['nova','apk','pronta'].includes(U.estado)&&!U.ruim?`<section class="card upd">${ico('undo')}<div class="tx">${U.estado==='pronta'?'Atualização pronta':'Nova versão disponível'}<small>${U.estado==='pronta'?'Leva um segundo.':'Multi Emulator '+esc(U.versao||'')}</small></div><button class="btn acc sm" data-a="${U.estado==='pronta'?'updNow':U.estado==='apk'?'updApk':'updGo'}">${U.estado==='pronta'?'Reiniciar':'Atualizar'}</button></section>`:'';
/* o nome embaixo do ícone fica no APK: só muda instalando por cima */
const oldShell=()=>{try{const a=JSON.parse(N?.updateInfo?.()||'{}').apk;return a>0&&a<720}catch{return false}};
const iconCard=()=>oldShell()&&!['baixando','instalando','verificando','nova','pronta'].includes(U.estado)?`<section class="card set"><h3>Nome novo no ícone</h3><p>Na tela inicial do celular o app ainda aparece como Lagann Emulator. Para trocar, o Android precisa instalar por cima. Jogos e saves continuam.</p><button class="btn" style="margin-top:11px" data-a="updApk">Trocar o nome do ícone</button></section>`:'';
window.lagannUpdate=o=>{const was=U.estado;U={...U,...o};if(updQuiet){if(o.estado==='erro')updNota('falhou: '+(o.erro||'erro desconhecido'));else if(o.estado==='atual')updNota('você já está na versão mais recente');else if(o.estado==='pronta')updNota('versão '+(o.versao||'')+' baixada');else if(o.estado==='apk')updNota('há um APK novo para instalar')}if(o.estado==='erro'&&updQuiet){U={estado:'',novidades:[]};updQuiet=false;return}
 if(o.estado==='nova'&&updQuiet&&G.autoUpd&&!U.ruim){N.updateApply();return}if(o.estado==='baixando'&&updQuiet)return;updQuiet=false;if(o.estado==='pronta'&&G.autoUpd&&updAplica())return
 if(dialogs.length)return;if(view==='ajustes'&&stab==='atual')render(true);else if(view==='jogos'&&was!==U.estado&&document.activeElement?.id!=='q')render(true)};

/* ---------- Saves ---------- */
async function vSaves(){
 const all=await DB.states(), sk=new Set((await DB.keys('srams')).map(k=>k)); const by={};all.forEach(s=>(by[s.game]=by[s.game]||[]).push(s));
 const gl=games.filter(g=>by[g.id]||sk.has(g.id)).sort((a,b)=>(b.last||0)-(a.last||0)); let h='';
 for(const g of gl){const l=by[g.id]||[],r=l.find(s=>s.kind==='resume'),o=l.filter(s=>s!==r),m=more.has(g.id),sr=sk.has(g.id)&&await DB.get('srams',g.id);
  const th=s=>s.thumb?`<div class="th" style="background-image:url('${url(s.thumb)}')"></div>`:`<div class="th">${ico('undo')}</div>`;
  h+=`<section class="card sv ${g.sys}"><div class="gh">${cover(g)}<h2>${esc(g.name)}</h2><span class="ac" style="font-size:.95rem">${SYS[g.sys].tag}</span></div>
  ${sr?`<div class="box">${ico('save')}<div class="tx">Progresso do cartucho<small class="ac">Gravado no aparelho · ${fDate(sr.at)} · ${fTime(sr.at)}</small></div><button class="sqb" data-a="cartucho" data-g="${g.id}" aria-label="Opções do cartucho">${ico('dots')}</button></div>`:''}
  ${l.length?`<div class="sub"><b style="font-weight:500">Pontos de save</b><span>${l.length} ${l.length>1?'pontos':'ponto'}</span></div>`:''}
  ${r?`<div class="rs"><div class="t">${th(r)}<div><small class="ac">Retomada automática</small><h3>Ponto de retomada</h3><span class="mut">${fDate(r.at)} · ${fTime(r.at)}</span></div></div><button class="btn acc" data-a="ponto" data-g="${g.id}" data-s="${r.id}">${ico('play')} Retomar partida</button></div>`:''}
  ${o.length?`<div class="sub"><b style="font-weight:500">Outros pontos</b></div>`:''}${(m?o:o.slice(0,2)).map(s=>`<div class="box pt">${th(s)}<button class="tx" style="text-align:left" data-a="opcoes" data-s="${s.id}">${esc(stateName(s))}<small class="mut">${fDate(s.at)} · ${fTime(s.at)}</small></button><button class="sqb" data-a="ponto" data-g="${g.id}" data-s="${s.id}" aria-label="Carregar este ponto">${ico('undo')}</button></div>`).join('')}
  ${o.length>2?`<button class="btn" style="color:var(--acc);margin-bottom:9px" data-a="mais" data-g="${g.id}">${m?'Ver menos':`Ver mais ${o.length-2} ${o.length>3?'pontos':'ponto'}`}</button>`:''}
  <button class="btn" style="margin-top:9px" data-a="abrir" data-g="${g.id}">${ico('pad')} Abrir jogo</button></section>`}
 const qk=all.filter(s=>s.kind==='quick').length;
 return `${head()}<div class="hd" style="margin-top:0"><h1>Seus saves</h1><button class="btn sm" style="background:var(--surf);color:var(--acc)" data-a="backup">${ico('save')} Backup</button></div>
 ${gl.length?`<div class="pills"><span>${gl.length} ${gl.length>1?'jogos salvos':'jogo salvo'}</span><span>${qk} ${qk===1?'ponto rápido':'pontos rápidos'}</span></div>${h}`:`<div class="card empty"><img src="logo.png" alt=""><h2>Nenhum save ainda</h2><p class="mut">Seu progresso aparece aqui assim que você jogar.</p><button class="btn" data-a="backup">Restaurar um backup</button></div>`}`}

/* ---------- Ajustes ---------- */
const swLine=(k,t,s)=>`<div class="ln"><div class="tx">${t}${s?`<p>${s}</p>`:''}</div>${toggle(k,G[k])}</div>`;
const prevHTML=t=>`<section class="card prev"><div class="art big" style="background:${bodyBG(t,true)}">${padPreview(G.dDesign,158,{full:true})}</div><div class="ft"><b>${t.name}</b><span>${t.sub}</span></div></section>`;
const themeList=()=>THEMES.filter(x=>tcat==='all'||x.cat===tcat);
const themeCard=x=>`<button class="card ${x.id===G.theme?'on':''}" data-a="tema" data-k="${x.id}" aria-pressed="${x.id===G.theme}">${consoleArt(x)}<div class="in"><h3>${x.name}</h3><small>${x.sub}</small></div></button>`;
/* os temas entram aos poucos, um quadro por vez, para a aba abrir na hora */
let themeFirst=6,themeJob=0;
function fillThemes(wait){const job=++themeJob,box=$('.thm',app);if(!box)return;const l=themeList();const step=()=>{if(job!==themeJob||!box.isConnected)return;const n=box.children.length;if(n>=l.length)return;box.insertAdjacentHTML('beforeend',l.slice(n,n+4).map(themeCard).join(''));requestAnimationFrame(step)};setTimeout(step,wait)}
function vAjustes(){const t=theme(G.theme);
 const prev=prevHTML(t);
 let b='';
 if(stab==='aparencia'){const l=themeList();
  b=`${prev}<div class="hd" style="margin:0 0 11px"><h2 style="font-size:1.3rem">Temas</h2><span class="mut">${l.length} temas</span></div><div class="hs chips" data-seg="tcat">${[['all','Todos'],['cos','Cósmicos'],['mat','Materiais'],['cor','Cores']].map(([k,n])=>`<button data-a="tcat" data-k="${k}" class="${tcat===k?'on':''}">${n}</button>`).join('')}</div>
  <div class="thm">${l.slice(0,themeFirst).map(themeCard).join('')}</div>`}
 if(stab==='pers'){const s=(k,h,p,o)=>`<section class="card set"><h3>${h}</h3><p>${p}</p>${select(k,o,G[k])}</section>`;
  b=`${prev}<h2 style="font-size:1.3rem;margin-bottom:12px">Personalização</h2><section class="card set"><h3>Cor de destaque</h3><p>Escolha uma cor; o contraste é ajustado automaticamente.</p><div class="sws"><button data-a="cor" data-k="" class="${G.accent?'':'on'}" style="--c:var(--inset)">Auto</button>${ACC.map(c=>`<button data-a="cor" data-k="${c}" class="${G.accent===c?'on':''}" style="--c:${c}" aria-label="Cor ${c}"></button>`).join('')}<label class="${G.accent&&!ACC.includes(G.accent)?'on':''}"><input type="color" id="corlivre" value="${G.accent||t.acc}" aria-label="Cor livre"></label></div></section>
  <section class="card set" style="padding-bottom:4px"><h3>Design do controle</h3><p>Vale para jogos novos e para os que ainda não têm ajuste próprio.</p>${designGallery(G.dDesign,'data-a="design" data-k')}</section>
  ${s('material','Material','Acabamento do corpo do console.',[['','Original do tema'],['escovado','Metal escovado'],['veludo','Veludo'],['beams','Vidro polar'],['fibra','Fibra trançada'],['circuito','Circuito impresso'],['grade','Vidro digital'],['estrelas','Céu estrelado'],['ondas','Ondas'],['espiral','Energia espiral'],['neon','Neon'],['petalas','Pétalas'],['pontos','Pontilhado'],['liso','Liso']])}
  ${s('tex','Intensidade da textura','Use Suave ou Sem textura para um visual mais limpo.',[['completa','Completa'],['suave','Suave'],['sem','Sem textura']])}
  ${s('finish','Acabamento dos botões','Defina a superfície dos controles.',FINISH)}
  ${s('anim','Estilo das animações','Escolha quanto movimento você quer.',[['full','Completo'],['soft','Suave'],['off','Sem movimento']])}${s('animSpeed','Ritmo das animações','Mais rápidas ou mais lentas.',[[.7,'Rápido'],[1,'Normal'],[1.4,'Calmo']])}
  ${s('shape','Formato das capas','Cantos das capas na biblioteca.',[['round','Arredondado'],['soft','Discreto'],['square','Reto'],['cart','Cartucho']])}${s('cols','Capas por linha','Vale com a biblioteca em grade, celular em pé.',[[2,'2'],[3,'3'],[4,'4']])}
  ${s('density','Densidade da biblioteca','Ajusta o espaço entre os jogos.',[['conf','Confortável'],['comp','Compacta']])}
  <section class="card grp">${swLine('ambient','Iluminação ambiente','Brilho sutil no fundo da biblioteca.')}${swLine('ambLive','Fundo vivo','Estrelas, brasas, bolhas, pétalas: cada tema tem a sua.')}${swLine('bootAnim','Animação ao iniciar','A capa voa e vira a abertura do console.')}${swLine('uiAnim','Animações da interface','Transições, seleção e movimentos suaves.')}${swLine('ripple','Onda ao tocar','Brilho que se espalha a partir do dedo.')}${swLine('contrast','Alto contraste')}${swLine('bigText','Texto ampliado')}</section>
  <button class="btn" style="color:var(--acc);background:var(--surf);margin-bottom:11px" data-a="persreset">Restaurar personalização padrão</button>
  <section class="card set"><h3>Meus temas</h3><input class="field" id="tnome" placeholder="Nome do novo tema" maxlength="30"><button class="btn" style="margin-top:9px" data-a="tsalvar">Salvar tema</button>${G.myThemes.length?`${select('meutema',G.myThemes.map((m,i)=>[i,m.name]),0)}<div class="row" style="margin-top:9px"><button class="btn" data-a="taplicar">Aplicar</button><button class="btn bad" data-a="texcluir">Excluir</button></div>`:''}</section>`}
 if(stab==='atual'){const u=U,pct=u.estado==='baixando'&&u.total?u.feito/u.total:u.estado==='pronta'?1:u.estado==='verificando'?.25:0;
  b=`<section class="card set"><div class="uc ${u.estado==='verificando'?'busy':''}"><svg class="r" viewBox="0 0 86 86"><circle cx="43" cy="43" r="40"/><circle cx="43" cy="43" r="40" stroke-dashoffset="${251*(1-pct)}"/></svg>${ico(u.estado==='pronta'||u.estado==='atual'?'star':'undo')}</div>
  <h2 style="text-align:center;font-size:1.25rem">Multi Emulator ${VERSION}</h2><p class="us">${updText()}</p>${updButton()}
  <div class="ln" style="padding:14px 0 0;border:0;margin-top:6px"><div class="tx">Atualizar automaticamente<p>Procura ao abrir o app e ao voltar para ele.</p></div>${toggle('autoUpd',G.autoUpd)}</div><p class="mut" style="font-size:.78rem">${updUltima()}</p></section>
  ${iconCard()}${u.novidades?.length?`<section class="card set"><h3>${u.estado==='atual'?'Nesta versão':'O que muda na '+esc(u.versao)}</h3><ul class="nl">${u.novidades.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></section>`:''}
  <section class="card set"><h3>Como funciona</h3><p>O app compara os arquivos dele com os do GitHub e baixa só o que mudou, conferindo cada um. Jogos, saves e capas ficam no aparelho. Se uma atualização não abrir, a anterior volta sozinha.</p></section>`}
 if(stab==='dados')b=['backup:save:Backup completo','geral:gear:Configurações gerais','legal:doc:Avisos de software livre'].map(x=>{const[a,i,n]=x.split(':');return `<button class="card ln" style="margin-bottom:9px;min-height:62px;border-top:1px solid var(--line)" data-a="${a}">${ico(i)}<span class="tx ${a==='backup'?'ac':a==='legal'?'mut':''}" style="font-size:1.05rem">${n}</span><span class="go">›</span></button>`}).join('');
 return `${head()}<h1 style="font-size:2.100rem;margin-top:22px">Ajustes</h1><div class="card tabs" data-seg="aj">${[['aparencia','palette','Aparência'],['pers','sliders','Personalizar'],['atual','undo','Atualizações'],['dados','save','Dados']].map(([k,i,n])=>`<button data-a="stab" data-k="${k}" class="${stab===k?'on':''}">${ico(i)}<span>${n}</span></button>`).join('')}</div>${b}`}

const sln=(k,t,o,p)=>`<div class="ln"><div class="tx">${t}${p?`<p>${p}</p>`:''}</div>${select(k,o,G[k])}</div>`, grg=(k,t,a,b)=>`<div class="ln"><div class="tx">${t}<p id="g-${k}">${G[k]}%</p></div><input type="range" data-gr="${k}" min="${a}" max="${b}" step="5" value="${G[k]}" aria-label="${t}"></div>`;
function vGeral(){const l=played()[0], go=(a,i,t,s)=>`<button class="ln" data-a="${a}">${ico(i)}<div class="tx">${t}<p>${s}</p></div><span class="go">›</span></button>`;
 return `${back('Configurações gerais')}<div class="srch">${ico('search')}<input class="field" id="qs" type="search" placeholder="Buscar ajuste" aria-label="Buscar ajuste"></div>
 <section class="card grp"><h2>Navegação e toque</h2>${sln('back','Gesto de voltar no jogo',[['menu','Menu, depois sair'],['exit','Sair direto'],['toggle','Só abrir e fechar menu']],'O que acontece ao deslizar da lateral.')}${sln('tap','Tocar na capa',[['resume','Retomar partida'],['none','Abrir do cartucho'],['details','Ver detalhes']])}${sln('startView','Abrir o app em',[['jogos','Jogos'],['saves','Saves'],['medalhas','Medalhas'],['ajustes','Ajustes']])}${swLine('medOn','Avisos de conquista','A medalha aparece no topo, sem pausar o jogo.')}${swLine('swipe','Deslizar entre abas','Passe o dedo para os lados para trocar de aba.')}${swLine('rotLib','Girar a biblioteca','O app acompanha a posição do celular.')}${swLine('uiVib','Vibração da interface')}${swLine('uiSnd','Sons da interface','Um toque discreto ao usar botões.')}</section>
 <section class="card grp"><h2>Biblioteca</h2>${swLine('showName','Nome dos jogos')}${swLine('showTag','Etiqueta do console')}${swLine('showDate','Data da última partida')}${swLine('showLast','Última partida','Exibir o cartão para continuar jogando.')}${swLine('showRecent','Jogos recentes','Mostrar atalhos dos últimos jogos.')}
 <div class="ln"><div class="tx">Filtro ao abrir<p>Escolha quais jogos aparecem primeiro.</p></div>${select('filter',[['all','Todos'],['gba','GBA'],['nds','Nintendo DS'],['fav','Favoritos']],G.filter)}</div>
 <div class="ln"><div class="tx">Ordenação</div>${select('sort',[['recent','Recentes'],['name','Nome'],['added','Adicionados'],['time','Mais jogados']],G.sort)}</div><div class="ln"><div class="tx">Visualização</div>${select('view',[['grid','Grade'],['list','Lista']],G.view)}</div></section>
 <section class="card grp"><h2>Padrões de partida</h2><p>Aplicados aos jogos sem um perfil de configurações. Seus jogos já configurados mantêm seus ajustes.</p><div class="ln"><div class="tx">Volume inicial<p id="vv">${G.defVol}%</p></div><input type="range" id="defVol" min="0" max="100" step="5" value="${G.defVol}" aria-label="Volume inicial"></div>${swLine('defVib','Vibração dos controles')}${sln('dSpeed','Velocidade inicial',[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']])}${sln('dOrient','Orientação do jogo',[['auto','Girar com o celular'],['portrait','Sempre em pé'],['landscape','Sempre deitado']])}${sln('dDesign','Design do controle',DESIGNS)}${grg('dSize','Tamanho dos controles',70,140)}${grg('dOpa','Visibilidade dos controles',20,100)}${sln('dResume','Ponto de retomada',[[1,'A cada 1 min'],[5,'A cada 5 min'],[10,'A cada 10 min'],[0,'Só ao pausar']])}${swLine('hz60','Tela a 60 Hz no jogo','Sobra mais processador para a emulação.')}
 <div class="ln"><div class="tx">Gravação do cartucho<p>Intervalo entre as cópias do progresso interno.</p></div>${select('defSram',[[5,'5 segundos'],[15,'15 segundos'],[30,'30 segundos'],[60,'1 minuto']],G.defSram)}</div></section>
 <section class="card grp"><h2>Dados e segurança</h2>${go('backup','save','Backup completo','Exportar ou restaurar saves e configurações.')}${l?go('backup1','save','Backup do último jogo',esc(l.name)):''}${swLine('autoBk','Backups automáticos','Preserva até três cópias diárias do ponto de retomada por jogo.')}${swLine('protect','Proteção ao carregar','Cria um ponto de segurança antes de carregar outro save.')}</section>
 <section class="card grp"><h2>Aplicativo</h2>${go('versao','undo','Atualizações','Verificar a versão e atualizar pelo GitHub.')}${go('diag','doc','Copiar diagnóstico','Versão, aparelho, WebView e resumo técnico.')}${go('legal','doc','Créditos e licenças','Projetos de software livre usados aqui.')}${go('gerreset','sliders','Restaurar preferências gerais','Sem apagar jogos, saves ou capas.')}</section>`}
function vLegal(){return `${back('Créditos e licenças')}<div class="legal"><p>O Multi Emulator é distribuído sob a <b>GNU GPL v3</b>, porque incorpora o EmulatorJS. Quem recebe o app tem direito ao código-fonte.</p>
 <h2>EmulatorJS 4.2.3</h2><p class="mut">Motor web, GNU GPL v3. github.com/EmulatorJS/EmulatorJS</p><h2>mGBA</h2><p class="mut">Núcleo de Game Boy Advance, Mozilla Public License 2.0. github.com/mgba-emu/mgba</p><h2>DeSmuME 2015</h2><p class="mut">Núcleo de Nintendo DS, GNU GPL v2. github.com/libretro/desmume2015</p><h2>RetroArch</h2><p class="mut">GNU GPL v3. github.com/libretro/RetroArch</p><h2>pret/pokeemerald</h2><p class="mut">Referência dos números usados no Painel Pokémon. github.com/pret/pokeemerald. Os desenhos vêm do jogo que você importou e não fazem parte do app.</p><h2>fflate</h2><p class="mut">Compactação ZIP, licença MIT. github.com/101arrowz/fflate</p>
 <p class="mut" style="margin:18px 0">Game Boy Advance e Nintendo DS são marcas da Nintendo. Este app não tem vínculo com ela e não inclui jogos nem BIOS.</p><button class="btn" data-a="gpl">Ler a GNU GPL v3</button><pre id="gpl"></pre></div>`}

/* ---------- Conquistas ---------- */
const RANK=['Novato','Aprendiz','Explorador','Aventureiro','Veterano','Mestre','Lenda'];let medL={};
const medCache={};
async function medRead(g,D){const s=await DB.get('srams',g.id),k=[g.last||0,g.sessions||0,s?.at||0].join('|'),c=medCache[g.id];if(c?.k===k)return c.r;const r=await readSaved(g,D,true);medCache[g.id]={k,r};return r}
/* deixa a aba Medalhas pronta enquanto nada acontece */
const medWarm=()=>(window.requestIdleCallback||setTimeout)(async()=>{try{const pk=games.filter(g=>PK.kind(g.code)&&!g.missing);if(pk.length){const D=await PK.data();for(const g of pk)await medRead(g,D)}}catch(e){console.warn(e)}});
const panelFor=(g,at)=>openPanel({game:g,at,read:D=>readSaved(g,D)});
async function vMedalhas(){medL={};const A=medList(MED_APP,appStats(games),G.med||{}),pk=games.filter(g=>PK.kind(g.code)),D=pk.length?await PK.data():null,secs=[];
 for(const g of pk){let r=null;try{r=await medRead(g,D)}catch(e){console.warn(e)}secs.push([g,medList(MED_PK,r,g.med||{})])}
 const all=[...A,...secs.flatMap(s=>s[1])],on=all.filter(e=>e.on),pts=on.reduce((a,e)=>a+TIER[e.m.tier][1],0),lv=Math.floor(Math.sqrt(pts/25))+1,a=25*(lv-1)**2,b=25*lv**2,p=(pts-a)/(b-a),c=2*Math.PI*40;
 const grid=(l,key)=>{medL[key]=l;const op=more.has('m'+key),s=op?l:l.slice(0,9);return `<div class="mds" data-mk="${key}">${s.map((e,i)=>medHTML(e.m,e.on,e.v,Math.min(i,12))).join('')}${l.length>9?`<button class="btn more" data-a="medmais" data-k="${key}">${op?'Ver menos':`Ver todas as ${l.length}`}</button>`:''}</div>`},cnt=l=>`${l.filter(e=>e.on).length} de ${l.length}`;
 return `${head()}<section class="card ahead"><div class="lvl"><svg viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40"/><circle cx="46" cy="46" r="40" stroke-dasharray="${c}" style="--o:${c};stroke-dashoffset:${c*(1-p)}"/></svg><div style="text-align:center"><small>NÍVEL</small><br><b>${lv}</b></div></div><div><h2>${RANK[Math.min(RANK.length-1,Math.floor((lv-1)/2))]}</h2><p>${on.length} de ${all.length} medalhas · ${pts} pontos</p><p>Faltam ${b-pts} para o nível ${lv+1}</p></div></section>
 ${secs.map(([g,l],i)=>`<div class="asec">${cover(g)}<h2>${esc(g.name)}</h2><span>${cnt(l)}</span><button class="sqb" data-a="painel" data-g="${g.id}" aria-label="Painel Pokémon">${ico('dex')}</button></div>${grid(l,'g'+i)}`).join('')}
 <div class="asec"><h2>Multi Emulator</h2><span>${cnt(A)}</span></div>${grid(A,'app')}`}
/* procura conquistas do progresso que já existe; só relê um jogo quando ele mudou */
async function scanMedals(){let n=[];try{n=await awardApp(games);for(const g of games){if(g.sys!=='gba'||g.missing)continue;if(!g.code){const rom=await DB.get('roms',g.id);if(!rom)continue;g.code=await PK.code(rom);await DB.editGame(g.id,x=>{x.code=g.code})}if(!PK.kind(g.code))continue;const sr=await DB.get('srams',g.id),k=(g.last||0)+'|'+(sr?.at||0)+'|1';if(g.medAt===k)continue;const r=await readSaved(g,await PK.data());if(r)n.push(...await awardPk(g,r));g.medAt=k;await DB.editGame(g.id,x=>{x.medAt=k})}}catch(e){console.warn('conquistas',e)}medWarm();if(n.length){celebrate(n);if(view==='medalhas'&&!dialogs.length)render(true)}}

/* ---------- navegação ---------- */
const TABV=['jogos','saves','medalhas','ajustes'];
$('#nav').innerHTML=`<i class="ind"></i>`+[['jogos','books','Jogos'],['saves','save','Saves'],['medalhas','medal','Medalhas'],['ajustes','sliders','Ajustes']].map(([k,i,n])=>`<button data-a="ir" data-k="${k}">${ico(i)}<span>${n}</span></button>`).join('');
let depth=v=>TABV.indexOf(v)<0?3:TABV.indexOf(v),prevV=view;
/* a tela antiga sai enquanto a nova entra, como páginas lado a lado. Só transform: não recalcula a tela */
let first=true,rseq=0,dragX=0;const SLIDE='cubic-bezier(.22,.82,.22,1)';
const page=()=>[...app.children].filter(e=>!e.matches('.top'));
function slideOut(dir,y,old){$$('.pghost').forEach(e=>e.remove());const g=document.createElement('div');g.className='pghost';g.setAttribute('aria-hidden','true');g.inert=true;const b=document.createElement('div');b.style.transform=`translateY(${-y}px)`;b.append(...app.childNodes);g.append(b);app.after(g);
 const done=()=>{g.remove();old.forEach(URL.revokeObjectURL)},W=innerWidth,a=$$(':scope>:not(.top)',b);$('.top',b)?.style.setProperty('visibility','hidden');
 g.animate([{transform:`translate3d(${dragX}px,0,0)`,opacity:1},{transform:`translate3d(${-dir*W}px,0,0)`,opacity:.4}],{duration:T(340),easing:SLIDE,fill:'forwards'}).finished.then(done,done);setTimeout(done,T(340)+400);
 for(const e of a)e.style.transform=''}
function slideIn(dir){for(const e of page())e.animate([{transform:`translate3d(${dir*innerWidth+dragX}px,0,0)`},{transform:'none'}],{duration:T(340),easing:SLIDE,fill:'backwards'})}
async function render(keep){const seq=++rseq;themeFirst=keep&&scrollY>200?1e3:6;
 const y=scrollY,old=urls;urls=[];let h;
 try{h=view==='saves'?await vSaves():view==='medalhas'?await vMedalhas():{jogos:vJogos,ajustes:vAjustes,geral:vGeral,legal:vLegal}[view]()}catch(e){h=`${head()}<div class="card empty"><h2>Não foi possível abrir os dados</h2><p class="mut">${esc(e.message)}</p></div>`}
 if(seq!==rseq){urls.push(...old);return}
 const pager=!keep&&!first&&moving()&&view!==prevV&&TABV.includes(view)&&TABV.includes(prevV),dir=depth(view)>depth(prevV)?1:-1;
 if(pager)slideOut(dir,y,old);app.innerHTML=h;if(!pager)old.forEach(URL.revokeObjectURL);
 app.classList.remove('in','up','fwd','bwd');if(!keep&&!pager&&moving()){app.offsetWidth;app.classList.add('in',first?'up':depth(view)>=depth(prevV)?'fwd':'bwd');first=false;$$('.g,.thm>button,.sv,.grp,.set',app).slice(0,14).forEach((e,i)=>e.style.setProperty('--i',i));if(view==='jogos'){const x0=$('.g')?.offsetLeft,y0=$('.g')?.offsetTop;$$('.g',app).slice(0,24).forEach(e=>e.style.setProperty('--i',Math.round((e.offsetLeft-x0)/110+(e.offsetTop-y0)/130)))}}prevV=view;
 const nv=TABV.includes(view)?view:'ajustes';$('.ind').style.transform=`translateX(${TABV.indexOf(nv)*100}%)`;
 $$('#nav button').forEach(b=>{const on=b.dataset.k===nv;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
 segs(app);if(view==='ajustes'&&stab==='aparencia')fillThemes(T(360));$$('input[type=range]',app).forEach(fillRange);$$('.gal',app).forEach(g=>{const o=$('.on',g);if(o)g.scrollLeft=o.offsetLeft-g.clientWidth/2+o.offsetWidth/2});scrollTo(0,keep?y:0);if(pager)slideIn(dir);dragX=0;if(!keep&&!pager)reveal();else if(pager)io?.disconnect();sessionStorage.setItem('v',nv)}
const go=v=>{view=v;return render()};
window.lagannBack=()=>{if(dialogs.length){const d=dialogs.at(-1);d.ask?d.ask():d.close();return true}if(panelBack())return true;if(view==='geral'||view==='legal'){go('ajustes');return true}if(view!=='jogos'){go('jogos');return true}return false};
/* a capa voa para o centro e vira a abertura do console */
let leaving=false;
async function play(id,state,el){const g=games.find(x=>x.id===id);if(!g||leaving)return;if(g.missing)return toast('Importe a ROM deste jogo de novo para jogar.');leaving=true;
 const src=(el&&(el.classList?.contains('cv')?el:$('.cv',el.closest('.g,.hero,.sv,.dh')||el)))||$(`[data-game="${id}"] .cv`)||$('.hero .cv'),to=`play.html?g=${encodeURIComponent(id)}&s=${state}`;
 if(moving()&&G.bootAnim&&src){const r=src.getBoundingClientRect(),v=document.createElement('div');v.className='launch';const c=src.cloneNode(true);c.style.cssText+=`;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;--fs:${r.width*.3}px`;v.append(c);document.body.append(v);src.style.visibility='hidden';c.offsetWidth;const k=132/r.width;
  v.classList.add('on');c.style.transform=`translate(${innerWidth/2-r.left-r.width/2}px,${innerHeight/2-46-r.top-r.height/2}px) scale(${k})`;await sleep(T(430))}
 sessionStorage.setItem('back',id);location.href=to}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
/* deslizar para os lados troca de aba */
let sw=null;app.addEventListener('touchstart',e=>{const t=e.touches[0];sw=G.swipe&&e.touches.length===1&&TABV.includes(view)&&!e.target.closest('.hs,input,select,textarea')&&t.clientX>34&&t.clientX<innerWidth-34?[t.clientX,t.clientY]:null},{passive:true});
const nextTab=dx=>TABV[TABV.indexOf(view)+(dx<0?1:-1)];
app.addEventListener('touchmove',e=>{if(!sw||!moving())return;const t=e.touches[0],dx=t.clientX-sw[0],dy=t.clientY-sw[1];if(!sw[2]){if(Math.abs(dy)>14)return void(sw=null);if(Math.abs(dx)<14||Math.abs(dx)<1.8*Math.abs(dy))return;sw[2]=1}
 dragX=dx*(nextTab(dx)?.5:.15);for(const c of page())c.style.transform=`translate3d(${dragX}px,0,0)`},{passive:true});
const dragBack=()=>{if(!dragX)return;for(const c of page()){c.style.transform='';c.animate([{transform:`translate3d(${dragX}px,0,0)`},{transform:'none'}],{duration:T(260),easing:SLIDE})}dragX=0};
app.addEventListener('touchcancel',()=>{sw=null;dragBack()});
app.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw[0],dy=t.clientY-sw[1],drag=sw[2];sw=null;const n=nextTab(dx);if(Math.abs(dx)<(drag?64:80)||Math.abs(dx)<(drag?1.2:2.2)*Math.abs(dy)||!n)return dragBack();tick();go(n)});
/* segurar uma capa abre o menu rápido */
let lp=null,lpFired=0;app.addEventListener('pointerdown',e=>{const g=e.target.closest('.g');if(!g||!e.target.closest('.cvb'))return;lp={x:e.clientX,y:e.clientY,t:setTimeout(()=>{lpFired=Date.now();lp=null;tick(1.5);quick(g.dataset.game)},480)}});
for(const n of ['pointerup','pointercancel','pointermove'])app.addEventListener(n,e=>{if(lp&&(n!=='pointermove'||Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>9)){clearTimeout(lp.t);lp=null}});
app.addEventListener('contextmenu',e=>e.preventDefault());
async function quick(id){const g=games.find(x=>x.id===id),k=await menuBox(g.name,[['resume','Retomar partida','acc'],['none','Abrir do save do cartucho'],['fav',g.fav?'Tirar dos favoritos':'Adicionar aos favoritos'],['z',g.status==='zerado'?'Marcar como não zerado':'Marcar como zerado'],['det','Detalhes do jogo']]);
 if(k==='resume'||k==='none')return play(id,k);if(k==='det')return details(id);if(k){await DB.editGame(id,x=>{if(k==='fav')x.fav=!x.fav;else x.status=x.status==='zerado'?'':'zerado'});await load();render(true)}}
let sct=0;addEventListener('scroll',()=>{if(sct)return;sct=requestAnimationFrame(()=>{sct=0;const y=scrollY,h=$('.hero .mt');if(h&&y<300&&moving())h.style.transform=`translateY(${Math.min(160,y)*.22}px)`;document.body.classList.toggle('scr',y>14)})},{passive:true});
/* Troca de tema: um disco com as cores novas cresce a partir do dedo. A página só é repintada quando está
   toda coberta, então o custo da troca não aparece. Nada é reconstruído: só as cores e as marcas mudam. */
let lastTap=[innerWidth/2,innerHeight/2],wiping=null;addEventListener('pointerdown',e=>{lastTap=[e.clientX,e.clientY]},true);
const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
function refreshTheme(){if(view!=='ajustes')return;const t=theme(G.theme),p=$('.prev');if(p)p.outerHTML=prevHTML(t);$$('.thm [data-k]').forEach(b=>{const on=b.dataset.k===G.theme;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 $$('.sws [data-a=cor]').forEach(b=>b.classList.toggle('on',b.dataset.k===G.accent));const l=$('#corlivre');if(l){l.value=G.accent||t.acc;l.parentNode.classList.toggle('on',!!G.accent&&!ACC.includes(G.accent))}}
async function themed(fn,name=true){const old=G.theme+G.accent;fn();saveG();if(G.theme+G.accent===old)return;if(!moving()){applyTheme();return refreshTheme()}
 const my=wiping={},[x,y]=lastTap,t=theme(G.theme),R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)),k=R*2/440*1.06,w=document.createElement('div'),acc=G.accent||t.acc;$$('.wipe').forEach(e=>e.remove());
 w.className='wipe';w.innerHTML=`<i style="left:${x-220}px;top:${y-220}px;background:radial-gradient(circle,${t.bg} 0 62%,${mix(t.bg,t.body[1],.75)} 88%,${acc} 97%)"></i>${name?`<div style="color:${acc}"><b>${t.name}</b><span>${t.sub}</span></div>`:''}`;document.body.append(w);
 try{await w.firstChild.animate([{transform:'scale(.04)'},{transform:`scale(${k})`}],{duration:T(400),easing:'cubic-bezier(.45,.05,.35,1)',fill:'forwards'}).finished}catch{return w.remove()}
 if(wiping!==my)return w.remove();applyTheme();refreshTheme();await frame();await frame();await sleep(T(name?170:0));
 try{await w.animate([{opacity:1},{opacity:0}],{duration:T(300),easing:'ease-out',fill:'forwards'}).finished}catch{}w.remove()}
/* Abertura, uma vez por sessão: o logo e o nome nascem no centro e voam até o cabeçalho, enquanto a biblioteca
   entra por baixo. O app carrega por trás: a abertura nunca espera à toa, e um toque a encerra. */
function intro(loaded){if(sessionStorage.getItem('intro')||!moving()||!G.bootAnim)return;sessionStorage.setItem('intro','1');const d=document.createElement('div'),B=document.body;d.className='intro';let n=0;const ls=w=>[...w].map(c=>`<i style="--n:${n++}">${c}</i>`).join('');
 d.innerHTML=`<div class="bk"></div><div class="lg"><u></u><u></u><img src="logo.png" alt=""><s></s></div><b aria-label="Multi Emulator"><em>${ls('Multi')}</em> <em class="ac">${ls('Emulator')}</em></b>`;B.append(d);B.classList.add('hold');
 const tap=new Promise(r=>d.addEventListener('pointerdown',r,{once:true}));
 Promise.all([loaded.catch(()=>{}),Promise.race([sleep(T(1250)),tap])]).then(async()=>{const a=$('.lg',d),b=$('b',d),ti=$('.top.main img'),tb=$('.top.main b');d.classList.add('go');await frame();
  const E='cubic-bezier(.5,0,.1,1)',fly=(e,t,by,o)=>{if(!t)return e.animate([{opacity:1},{opacity:0}],{duration:T(250),fill:'forwards'}).finished;const p=e.getBoundingClientRect(),q=t.getBoundingClientRect(),k=by?by:q.width/p.width;return e.animate([{transform:'none'},{transform:`translate(${q.left-p.left}px,${q.top+q.height/2-p.top-p.height*k/2}px) scale(${k})`}],{duration:T(520),easing:E,fill:'both',...o}).finished};
  const wid=document.createRange();if(tb)wid.selectNodeContents(tb);const k=tb?wid.getBoundingClientRect().width/b.getBoundingClientRect().width:1;
  const f=Promise.all([fly(a,ti),fly(b,tb,k,{duration:T(570),delay:T(95)})]);$('.bk',d).animate([{opacity:1},{opacity:0}],{duration:T(460),delay:T(110),easing:'ease-out',fill:'forwards'});setTimeout(()=>B.classList.replace('hold','land1'),T(200));
  await f.catch(()=>{});B.classList.remove('hold','land1');d.remove()}).catch(()=>{B.classList.remove('hold','land1');d.remove()})}
/* de volta do jogo: a capa sai do centro e pousa no lugar */
function comeBack(){const id=sessionStorage.getItem('back');sessionStorage.removeItem('back');if(!id||view!=='jogos'||!moving()||!G.bootAnim)return;const g=games.find(x=>x.id===id),c=$('.hero .cv')&&played()[0]===g?$('.hero .cv'):$(`[data-game="${CSS.escape(id)}"] .cv`);if(!c)return;const r=c.getBoundingClientRect();if(r.top>innerHeight)return;
 c.closest('.hero')?.classList.add('ov');c.animate([{transform:`translate(${innerWidth/2-r.left-r.width/2}px,${innerHeight/2-46-r.top-r.height/2}px) scale(${132/r.width})`,opacity:.2,offset:0},{opacity:1,offset:.3},{transform:'none',opacity:1}],{duration:T(620),easing:'cubic-bezier(.3,0,.1,1)'}).finished.finally(()=>c.closest('.hero')?.classList.remove('ov'))}
/* o que está abaixo da dobra surge conforme a rolagem */
let io=null;function reveal(){io?.disconnect();if(!moving())return;io=new IntersectionObserver(es=>{let n=0;for(const e of es)if(e.isIntersecting){io.unobserve(e.target);e.target.style.setProperty('--i',n++%4);e.target.classList.remove('wait');e.target.classList.add('seen')}},{rootMargin:'0px 0px -5% 0px'});
 const h=innerHeight;$$('.g,.thm>button,.sv,.grp,.set',app).filter(e=>e.getBoundingClientRect().top>h).forEach(e=>{e.classList.add('wait');io.observe(e)})}
/* a capa inclina para o lado tocado */
app.addEventListener('pointerdown',e=>{const c=e.target.closest('.cvb');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-16+'deg');c.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*16+'deg')},{passive:true});

/* ---------- importação de ROM ---------- */
async function addRom(name,buf){
 const u=new Uint8Array(buf);let sys=/\.nds$/i.test(name)?'nds':/\.(gba|agb)$/i.test(name)?'gba':'';
 if(!sys)return 0;if((sys==='gba'&&(u.length<192||u.length>33554432))||(sys==='nds'&&u.length<512))return 0;
 const id=sys+'-'+hexd(await crypto.subtle.digest('SHA-1',buf)).slice(0,20), ex=await DB.get('games',id);
 await DB.put('roms',new Blob([buf]),id);
 if(ex){await DB.editGame(id,g=>{delete g.missing;g.size=u.length});return ex.missing?1:2}
 await DB.put('games',{id,sys,name:name.replace(/^.*[\\/]/,'').replace(/\.[^.]+$/,''),size:u.length,added:Date.now(),time:0});return 1}
const hexd=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function importRoms(){
 const fs=await pick('',true);if(!fs.length)return;let ok=0,dup=0,bad=[],bk;
 for(const f of fs){toast(`Importando ${f.name}…`);await sleep(30);
  try{let n=0;if(/\.zip$/i.test(f.name)){const z=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:e=>/\.(gba|agb|nds)$/i.test(e.name)});
    for(const k in z){n=await addRom(k,z[k].slice().buffer);n===1?ok++:n===2&&dup++}if(!Object.keys(z).length){if(isBackup(new Uint8Array(await f.arrayBuffer())))bk=f;else bad.push(f.name)}}
   else{n=await addRom(f.name,await f.arrayBuffer());n===1?ok++:n===2?dup++:bad.push(f.name)}
  }catch(e){bad.push(f.name+(e.name==='QuotaExceededError'?' (sem espaço)':''))}}
 await load();filter='all';q='';await go('jogos');
 const back=await pendingBackup();if(bk&&!bad.length&&!ok)return restoreBackup(bk);
 toast(bad.length?`Não importado: ${bad.join(', ')}. Use .gba, .nds ou .zip.`:ok?`${ok} ${ok>1?'jogos importados':'jogo importado'}.`:dup?'Esse jogo já está na biblioteca.':'Nada importado.');if(back)toast(back);if(bk)await restoreBackup(bk)}
function isBackup(u){let yes=false;try{fflate.unzipSync(u,{filter:e=>{if(e.name==='manifest.json'||/\.(sav|srm|dsv)$/i.test(e.name))yes=true;return false}})}catch{}return yes}

/* ---------- backup ---------- */
async function exportBackup(only){
 toast('Preparando backup…');await sleep(30);const gs=games.filter(g=>!only||g.id===only),files={},man={app:'lagann6',v:1,at:Date.now(),games:gs.map(g=>({...g,missing:undefined})),states:[],srams:{},settings:only?null:G};
 for(const g of gs){const s=await DB.get('srams',g.id);if(s){files[`cartucho/${g.id}.sav`]=s.data;man.srams[g.id]=s.at}
  const c=await DB.get('covers',g.id);if(c)files[`capas/${g.id}`]=[new Uint8Array(await c.arrayBuffer()),{level:0}];
  const og=await DB.get('blobs','orig-'+g.id);if(og)files[`capas/orig-${g.id}`]=[new Uint8Array(await og.arrayBuffer()),{level:0}];for(const st of await DB.states(g.id)){const d=await DB.get('blobs',st.id);if(!d)continue;files[`pontos/${st.id}.state.gz`]=[d,{level:0}];if(st.thumb)files[`pontos/${st.id}.jpg`]=[new Uint8Array(await st.thumb.arrayBuffer()),{level:0}];man.states.push({...st,thumb:undefined})}}
 files['manifest.json']=fflate.strToU8(JSON.stringify(man));
 const z=await new Promise((r,j)=>fflate.zip(files,{level:1},(e,d)=>e?j(e):r(d)));
 await saveFile(`Multi Emulator backup ${only?gs[0].name+' ':''}${fDate(Date.now()).replace(/\//g,'-')}.zip`,z,'application/zip')}
async function restoreBackup(file){
 const f=file||(await pick(''))[0];if(!f)return;toast('Lendo backup…');await sleep(30);let z,u;
 try{u=new Uint8Array(await f.arrayBuffer())}catch{return dialog(`<h2>Não consegui ler o arquivo</h2><p>O celular não entregou o conteúdo. Baixe ou copie o backup de novo e tente outra vez.</p><button class="btn" data-close>Entendi</button>`)}
 if(!u.length)return dialog(`<h2>Arquivo vazio (0 B)</h2><p>"${esc(f.name)}" chegou sem nada dentro, então não há saves para restaurar. Baixe ou copie o backup de novo e escolha o arquivo novo.</p><button class="btn" data-close>Entendi</button>`);
 try{z=fflate.unzipSync(u)}catch{return toast('Esse arquivo não é um ZIP válido.')}
 let m;try{m=JSON.parse(fflate.strFromU8(z['manifest.json']))}catch{}
 if(m?.format==='fire-game-full')return oldBackup(z,m,f);if(!m||m.app!=='lagann6')return foreign(z);
 if(!await confirmBox('Restaurar backup?',`${m.games.length} jogo(s) e ${m.states.length} ponto(s). Os saves do cartucho e as configurações presentes no backup substituem os atuais. Pontos de save existentes são preservados.`,'Restaurar'))return;
 for(const g of m.games){const c=await DB.get('games',g.id),rom=(await DB.keys('roms')).includes(g.id);const n={...c,...g};if(rom)delete n.missing;else n.missing=true;await DB.put('games',n);
  const s=z[`cartucho/${g.id}.sav`];if(s)await setSram(g.id,s);const cv=z[`capas/${g.id}`];if(cv){await DB.put('covers',new Blob([cv]),g.id);delete covers[g.id]}const og=z[`capas/orig-${g.id}`];if(og)await DB.put('blobs',new Blob([og]),'orig-'+g.id)}
 const have=new Set((await DB.states()).map(s=>s.game+s.at+s.kind));
 for(const s of m.states){if(have.has(s.game+s.at+s.kind))continue;const d=z[`pontos/${s.id}.state.gz`];if(!d)continue;const n={...s},t=z[`pontos/${s.id}.jpg`];delete n.id;if(t)n.thumb=new Blob([t]);
  if(n.kind==='resume'){const cur=(await DB.states(s.game)).find(x=>x.kind==='resume');if(cur){n.kind='quick';n.label='Retomada do backup'}}await DB.addState(n,d)}
 if(m.settings){const md=G.med,sk=G.streak;G={...G_DEF,...m.settings,med:{...(md||{}),...(m.settings.med||{})}};if(sk&&(!G.streak||sk.best>G.streak.best))G.streak=sk;saveG();applyTheme()}
 await load();await render();toast('Backup restaurado.')}
/* backup completo do Lagann/Fire Game antigo: jogos identificados pelo SHA-256 da ROM */
async function sha256Of(g){if(g.sha256)return g.sha256;const b=await DB.get('roms',g.id);if(!b)return'';const h=hexd(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()));await DB.editGame(g.id,x=>{x.sha256=h});return h}
const b64=s=>{const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u};
const dataBlob=u=>{const m=/^data:(image\/[a-z+]+);base64,(.+)$/i.exec(u);if(!m)throw new Error('imagem inválida');return new Blob([b64(m[2])],{type:m[1]})};
async function oldBackup(z,m,file,auto){const J=k=>{try{return JSON.parse(fflate.strFromU8(z[k]))}catch{return null}};if(!auto){toast('Lendo o backup antigo…');await sleep(30)}
 const carts=J('cartridges.json')||{},cat=m.settings?.catalog||{},pref=m.settings?.preferences||{},ids=new Set([...Object.keys(carts),...Object.keys(cat)]),map={};for(const g of games)if(!g.missing){const h=await sha256Of(g);if(h)map[h]=g}
 const info=h=>({name:cat[h]?.name||'Jogo '+h.slice(0,8),sys:cat[h]?.system||(Object.keys(carts[h]||{}).some(k=>/\.dsv$/i.test(k))?'nds':'gba')}),manual=new Set();
 const ok=[...ids].filter(h=>map[h]&&(!auto||auto.includes(h))),miss=[...ids].filter(h=>!map[h]);
 if(auto){if(!ok.length)return''}
 else if(!miss.length){if(!await confirmBox('Restaurar backup do Lagann antigo?',`${ok.length} jogo(s) reconhecido(s): ${ok.map(h=>map[h].name).join(', ')}. O save do cartucho atual será substituído pelo do backup.`,'Restaurar'))return}
 else{const KEY=[/fire|red|vermelh/,/emerald|esmeralda|\bemr\b/,/plat/],used=new Set(ok.map(h=>map[h].id)),guess=h=>{const k=KEY.find(r=>r.test(info(h).name.toLowerCase()));const l=k?games.filter(g=>!g.missing&&g.sys===info(h).sys&&!used.has(g.id)&&k.test(g.name.toLowerCase())):[];if(l.length!==1)return'';used.add(l[0].id);return l[0].id};
  const picked=await dialog(`<h2>Restaurar backup</h2><p>${ok.length?`Reconhecidos: ${esc(ok.map(h=>map[h].name).join(', '))}. `:''}O backup não leva os jogos. Em cada um, escolha o jogo que você já importou. Se ainda não importou, deixe como está e o save entra sozinho depois.</p>${miss.map((h,i)=>`<div><small class="mut">${esc(info(h).name)}</small>${select('m'+i,[['','Restaurar quando eu importar'],...games.filter(g=>!g.missing&&g.sys===info(h).sys).map(g=>[g.id,g.name])],guess(h))}</div>`).join('')}<button class="btn acc" data-y>Restaurar</button><button class="btn" data-close>Cancelar</button>`,(d,c)=>{$('[data-y]',d).onclick=()=>c(miss.map((h,i)=>$(`[data-sel=m${i}]`,d).value))}).result;
  if(!Array.isArray(picked))return;picked.forEach((id,i)=>{const g=games.find(g=>g.id===id);if(g){map[miss[i]]=g;manual.add(miss[i]);ok.push(miss[i])}})}
 let np=0;const seen=new Set((await DB.states()).map(s=>s.game+s.at));
 for(const h of ok){const g=map[h],f=Object.entries(carts[h]||{}).filter(([k,v])=>/\.(srm|sav|dsv)$/i.test(k)&&v).map(([k,v])=>b64(v)).filter(u=>u.some(x=>x!==255&&x!==0)).sort((a,b)=>b.length-a.length)[0];if(f)await setSram(g.id,f);
  let p={};try{p=JSON.parse(pref['meta:'+h]||'{}')}catch{}
  await DB.editGame(g.id,x=>{if(p.name&&!manual.has(h))x.name=p.name.replace(/\.(gba|nds)$/i,'');if(p.notes&&!x.notes)x.notes=p.notes;if(p.collection&&!x.coll)x.coll=p.collection;if(p.favorite)x.fav=true;x.sessions=Math.max(x.sessions||0,p.sessions||0);x.time=Math.max(x.time||0,p.seconds||0);if(p.last)x.last=Math.max(x.last||0,p.last)});
  if(p.cover)try{await setCover(g.id,dataBlob(p.cover))}catch(e){console.error('capa',e)}}
 for(let i=0;i<(m.count||0);i++){const p=J(`point-${i}.json`);const g=p&&ok.includes(p.game)&&!manual.has(p.game)&&map[p.game];if(!g||!p.bytes||seen.has(g.id+p.time))continue;let t;if(p.picture)try{t=dataBlob(p.picture)}catch{}
  const s={game:g.id,kind:'quick',at:p.time||Date.now()};if(p.name)s.label=p.name;if(/^antes de carregar/i.test(p.name||''))s.kind='before';else if(/^backup autom/i.test(p.name||''))s.kind='auto';if(t)s.thumb=t;await DB.addState(s,await gz(b64(p.bytes)));np++;if(i%4===0&&!auto){toast(`Pontos: ${i+1} de ${m.count}`);await sleep(0)}}
 for(const h of ok){await prune(map[h].id,'before',3);for(const s of await DB.states(map[h].id))if(s.kind==='resume'){s.kind='quick';s.label='Retomada antes de restaurar';await DB.put('states',s)}}
 /* o que ficou sem jogo é guardado e restaurado quando a ROM chegar */
 const wait=(auto?G.bkPend:[...ids]).filter(h=>!ok.includes(h));if(!auto&&wait.length)await DB.put('blobs',file,'bkpend');G.bkPend=wait;saveG();
 await load();await render();const msg=ok.length?`Backup restaurado: ${ok.length} jogo(s), ${np} ponto(s).${wait.length?` Faltam ${wait.length}: importe o jogo.`:''}`:'Backup guardado. Importe os jogos e os saves entram sozinhos.';if(!auto)toast(msg);return msg}
async function pendingBackup(){if(!G.bkPend?.length)return'';try{const f=await DB.get('blobs','bkpend');if(!f)return'';const z=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()));return await oldBackup(z,JSON.parse(fflate.strFromU8(z['manifest.json'])),f,[...G.bkPend])||''}catch(e){console.error(e);return''}}
/* backups de outras versões/emuladores: procura saves dentro do ZIP e pergunta de qual jogo são */
async function foreign(z){
 const sizes=[512,8192,8208,32768,32784,65536,65552,131072,131088,262144,524288], found=Object.keys(z).filter(k=>z[k].length&&(/\.(sav|srm|dsv)$/i.test(k)||sizes.includes(z[k].length)||sizes.includes(z[k].length-122)));
 if(!found.length)return dialog(`<h2>Formato não reconhecido</h2><p>Este ZIP não foi feito por esta versão e não encontrei saves de cartucho (.sav, .srm ou .dsv) dentro dele.</p><button class="btn" data-close>Fechar</button>`);
 if(!games.length)return toast('Importe os jogos primeiro, depois restaure os saves.');
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 dialog(`<h2>Saves encontrados</h2><p>Este backup é de outra versão. Escolha a qual jogo pertence cada save de cartucho. Pontos rápidos antigos não são importados.</p>${found.slice(0,30).map((k,i)=>{const g=games.find(g=>norm(k).includes(norm(g.name)));return `<div><small class="mut" style="overflow-wrap:anywhere">${esc(k)} · ${fSize(z[k].length)}</small>${select('f'+i,[['','Não importar'],...games.map(g=>[g.id,g.name])],g?g.id:'')}</div>`}).join('')}<button class="btn acc" data-y>Importar selecionados</button><button class="btn" data-close>Cancelar</button>`,(d,c)=>{
  $('[data-y]',d).onclick=async()=>{let n=0;for(const [i,k] of found.slice(0,30).entries()){const id=$(`[data-sel=f${i}]`,d).value;if(!id)continue;await setSram(id,z[k]);n++;for(const s of await DB.states(id))if(s.kind==='resume'){s.kind='quick';s.label='Retomada antes de importar';await DB.put('states',s)}}c();await render();toast(n?`${n} save(s) importado(s).`:'Nada importado.')}})}

/* ---------- detalhes ---------- */
async function setCover(id,file){const b=await createImageBitmap(file),s=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=Math.min(512,s);c.getContext('2d').drawImage(b,(b.width-s)/2,(b.height-s)/2,s,s,0,0,c.width,c.height);
 const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));await DB.put('covers',o,id);await DB.put('blobs',file,'orig-'+id);if(covers[id])URL.revokeObjectURL(covers[id]);covers[id]=URL.createObjectURL(o)}
const PG=[['speed','Velocidade inicial',[[1,'1×'],[2,'2×'],[3,'3×'],[4,'4×']]],['orient','Orientação',[['auto','Automática'],['portrait','Em pé'],['landscape','Deitado']]],['theme','Tema deste jogo',[['','Igual ao do app'],...THEMES.map(t=>[t.id,t.name])]],['design','Design do controle',DESIGNS],['pos','Posição dos botões',[['classica','Clássica'],['baixa','Mais baixa'],['canhoto','Canhoto']]],['fx','Filtro de imagem',FX.map(f=>[f[0],f[1]])],['skip','Pular quadros',[[0,'Não'],[1,'1'],[2,'2'],[3,'3']]]];
const PD=()=>({speed:G.dSpeed,orient:G.dOrient,theme:'',design:G.dDesign,pos:'classica',fx:'none',skip:0});
async function details(id){
 const g=games.find(x=>x.id===id),st=await DB.states(id),sr=await DB.get('srams',id),cfg={...PD(),...(g.cfg||{})},colls=[...new Set(games.map(x=>x.coll).filter(Boolean))];
 let img=null,crop={z:100,x:50,y:50,...(g.crop||{})},newOrig=null,dirty=false,removed=false,cropDirty=false;const ob=await DB.get('blobs','orig-'+id)||await DB.get('covers',id);if(ob)try{img=await createImageBitmap(ob)}catch{}
 const stat=(n,v,i)=>`<div class="stat" style="--i:${i}"><b>${v}</b><small>${n}</small></div>`,rng=(k,n)=>`<div class="rg"><div><span>${n}</span><span data-v="${k}"></span></div><input type="range" data-c="${k}" min="${k==='z'?100:0}" max="${k==='z'?300:100}" value="${crop[k]}" aria-label="${n}"></div>`;
 dialog(`<div class="dh"><div class="bgc" ${covers[id]?`style="background-image:url('${covers[id]}')"`:''}></div><button class="rnd cls" data-x aria-label="Fechar">${ico('x')}</button><div class="dt1">${cover(g)}<div class="dn"><h2>${esc(g.name)}</h2><span class="tag">${SYS[g.sys].name}</span>${g.status?`<span class="tag">${{jogando:'Jogando',zerado:'Zerado',pausado:'Pausado',quero:'Quero jogar'}[g.status]}</span>`:''}</div></div>
  <div class="row"><button class="btn acc" data-go="resume">${ico('play')} ${st.some(s=>s.kind==='resume')?'Retomar':'Jogar'}</button><button class="btn" data-go="none">Do cartucho</button><button class="sqb st2 ${g.fav?'on':''}" data-fav aria-label="Favorito" aria-pressed="${!!g.fav}">${ico('star')}</button></div></div>
 <div class="stats">${stat('Tempo jogado',g.time?fDur(g.time):'0 min',0)}${stat('Sessões',g.sessions||0,1)}${stat('Pontos de save',st.length,2)}${stat('Última partida',g.last?fDate(g.last).slice(0,5):'—',3)}</div>
 ${PK.kind(g.code)&&!g.missing?`<button class="btn" data-painel>${ico('dex')} Painel Pokémon</button>`:''}<div class="dtabs" data-seg="det">${[['info','info','Sobre'],['capa','img','Capa'],['part','pad','Partida'],['arq','save','Arquivos']].map(([k,i,n],j)=>`<button data-p="${k}" class="${j?'':'on'}">${ico(i)}<span>${n}</span></button>`).join('')}</div>
 <div class="panes"><section data-pane="info"><label>Nome<input class="field" name="name" maxlength="80" value="${esc(g.name)}"></label><label>Coleção<input class="field" name="coll" maxlength="30" placeholder="Coleção (ex.: RPG)" value="${esc(g.coll||'')}"></label>${colls.length?`<div class="minis">${colls.map(c=>`<button data-coll="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
   <label>Situação${select('status',[['','Sem situação'],['quero','Quero jogar'],['jogando','Jogando'],['pausado','Pausado'],['zerado','Zerado']],g.status||'')}</label><label>Anotações<textarea name="notes" maxlength="4000" placeholder="Onde parei, equipe, códigos, objetivos…">${esc(g.notes||'')}</textarea></label></section>
  <section data-pane="capa" hidden><p class="cs"></p><button class="btn" data-pick>${ico('img')} Escolher imagem</button><div class="crop sc"><canvas width="480" height="480"></canvas></div><p>Ajuste o recorte quadrado com zoom ou arrastando. Use dois dedos para aproximar.</p><div class="cg">${rng('z','Zoom')}${rng('x','Posição horizontal')}${rng('y','Posição vertical')}<div class="row"><button class="btn" data-center>Centralizar</button><button class="btn bad" data-rm>Remover capa</button></div></div></section>
  <section data-pane="part" hidden><p>Ajustes que valem só para este jogo. O restante fica na engrenagem, durante a partida.</p>${PG.map(([k,n,op])=>`<div class="ln"><div class="tx">${n}</div>${select('p-'+k,op,cfg[k])}</div>`).join('')}<div class="ln"><div class="tx">Volume<p data-vol>${cfg.vol??G.defVol}%</p></div><input type="range" data-pv min="0" max="100" step="5" value="${cfg.vol??G.defVol}" aria-label="Volume"></div><button class="btn" data-k="zera">Voltar ao padrão do app</button></section>
  <section data-pane="arq" hidden><div class="box">${ico('save')}<div class="tx">Save do cartucho<small class="mut">${sr?`${fDate(sr.at)} · ${fTime(sr.at)} · ${fSize(sr.data.length)}`:'Ainda não existe'}</small></div></div><div class="box">${ico('doc')}<div class="tx">Arquivo do jogo<small class="mut">${g.missing?'Ausente. Importe de novo':fSize(g.size||0)} · adicionado em ${fDate(g.added)}</small></div></div>
   <button class="btn" data-k="imp">Importar save (.sav, .srm, .dsv)</button><button class="btn" data-k="exp">Exportar save (.sav)</button><button class="btn" data-k="bk">Backup deste jogo</button><button class="btn" data-k="limpa">Apagar pontos de segurança e automáticos</button><button class="btn bad" data-k="del">Excluir jogo</button></section></div>
 <div class="dfoot"><button class="btn" data-x>Fechar</button><button class="btn acc" data-save>Salvar</button></div>`,(d,close,o2)=>{
  const f=n=>$(`[name=${n}]`,d),mk=()=>{dirty=true;$('[data-save]',d).classList.add('hot')};segPos.det=null;requestAnimationFrame(()=>segs(d));
  const cv=$('canvas',d),x=cv.getContext('2d');const paint=()=>{const cs=$('.cs',d);cs.textContent=img?'Capa personalizada · disponível offline':'Sem capa. O app mostra as iniciais do jogo.';$('.crop',d).hidden=$('.cg',d).hidden=!img;if(!img)return;const s=Math.min(img.width,img.height)*100/crop.z;x.drawImage(img,(img.width-s)*crop.x/100,(img.height-s)*crop.y/100,s,s,0,0,480,480);for(const k of 'zxy'){const i=$(`[data-c=${k}]`,d);i.value=crop[k];fillRange(i);$(`[data-v=${k}]`,d).textContent=Math.round(crop[k])+'%'}};paint();
  const clamp=v=>Math.min(100,Math.max(0,v)),mv=()=>{cropDirty=true;removed=false;mk();paint()};
  const ps=new Map();let pd=0;cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);ps.set(e.pointerId,[e.clientX,e.clientY]);pd=0};cv.onpointerup=cv.onpointercancel=e=>{ps.delete(e.pointerId);pd=0};
  cv.onpointermove=e=>{const p=ps.get(e.pointerId);if(!p||!img)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ps.set(e.pointerId,[e.clientX,e.clientY]);if(ps.size===2){const [a,b]=[...ps.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)crop.z=Math.min(300,Math.max(100,crop.z*l/pd));pd=l;return mv()}
   const s=Math.min(img.width,img.height)*100/crop.z,k=s/cv.clientWidth;if(img.width-s>1)crop.x=clamp(crop.x-dx*k/(img.width-s)*100);if(img.height-s>1)crop.y=clamp(crop.y-dy*k/(img.height-s)*100);mv()};
  d.addEventListener('input',e=>{const t=e.target;if(t.dataset.c){crop[t.dataset.c]=+t.value;return mv()}if(t.hasAttribute('data-pv'))$('[data-vol]',d).textContent=t.value+'%';mk()});
  const save=async()=>{const name=f('name').value.trim()||g.name,pf={};for(const [k] of PG)pf[k]=typeof PD()[k]==='number'?+$(`[data-sel="p-${k}"]`,d).value:$(`[data-sel="p-${k}"]`,d).value;pf.vol=+$('[data-pv]',d).value;const base={...cfg,vol:cfg.vol??G.defVol};
   if(newOrig)await DB.put('blobs',newOrig,'orig-'+id);if(removed){await DB.del('covers',id);await DB.del('blobs','orig-'+id);delete covers[id]}
   else if(cropDirty&&img){if(!newOrig&&!await DB.get('blobs','orig-'+id))await DB.put('blobs',ob,'orig-'+id);const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));await DB.put('covers',b,id);if(covers[id])URL.revokeObjectURL(covers[id]);covers[id]=URL.createObjectURL(b)}
   await DB.editGame(id,q=>{q.name=name;q.coll=f('coll').value.trim();q.notes=f('notes').value;q.status=$('[data-sel=status]',d).value;q.crop=crop;const ch={};for(const k in pf)if(pf[k]!==base[k])ch[k]=pf[k];if(Object.keys(ch).length)q.cfg={...(q.cfg||{}),...ch}});dirty=false;await load();render(true)};
  o2.ask=async()=>{if(dirty&&!await confirmBox('Descartar alterações?','O que você mudou nos detalhes não foi salvo.','Descartar'))return;close()};
  d.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const z=b.dataset;try{
   if('painel' in z){const r=b.getBoundingClientRect();return panelFor(g,[r.left+r.width/2,r.top+r.height/2])}if('x' in z)return o2.ask();if(z.go){if(dirty)await save();close();return play(id,z.go,$('.dh',d))}
   if('fav' in z){let on;await DB.editGame(id,q=>{on=q.fav=!q.fav});b.classList.toggle('on',on);b.classList.toggle('burst',on);tick(1.3);await load();return render(true)}
   if(z.p){const ord=['info','capa','part','arq'],old=$('.dtabs .on',d).dataset.p;$$('.dtabs button',d).forEach(q=>q.classList.toggle('on',q===b));$('.dtabs .sel',d)?.remove();segs(d);$$('[data-pane]',d).forEach(q=>{q.hidden=q.dataset.pane!==z.p;q.className=ord.indexOf(z.p)>ord.indexOf(old)?'fwd':'bwd'});tick();return}
   if(z.coll){f('coll').value=z.coll;return mk()}if('center' in z){crop={z:100,x:50,y:50};return mv()}if('rm' in z){img=null;newOrig=null;removed=true;cropDirty=false;mk();return paint()}
   if('pick' in z){const [q]=await pick('image/*');if(!q)return;try{const bm=await createImageBitmap(q),k=Math.min(1,1280/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=bm.width*k;c.height=bm.height*k;c.getContext('2d').drawImage(bm,0,0,c.width,c.height);newOrig=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));img=await createImageBitmap(newOrig);crop={z:100,x:50,y:50};mv()}catch{toast('Não consegui abrir essa imagem.')}return}
   if('save' in z){await save();close();return toast('Detalhes salvos.')}
   if(z.k==='exp')return exportSram(g);if(z.k==='bk')return exportBackup(id);if(z.k==='imp'){if(await importSram(g)){close();render(true)}return}
   if(z.k==='zera'){if(await confirmBox('Voltar ao padrão?','Velocidade, controles, imagem e posições deste jogo voltam ao padrão do app. Códigos de trapaça são mantidos.','Voltar ao padrão')){await DB.editGame(id,q=>{q.cfg=q.cfg?.cheats?.length?{cheats:q.cfg.cheats}:undefined});await load();dirty=false;close();toast('Ajustes do jogo restaurados.')}return}
   if(z.k==='limpa'){const l=st.filter(s=>s.kind==='before'||s.kind==='auto');if(!l.length)return toast('Não há pontos desse tipo.');if(await confirmBox('Apagar esses pontos?',`${l.length} ponto(s) de segurança e automáticos. Retomada e pontos rápidos são mantidos.`,'Apagar')){for(const s of l)await DB.delState(s.id);close();render(true);toast('Pontos apagados.')}return}
   if(z.k==='del'&&await confirmBox('Excluir jogo?',`"${g.name}", o save do cartucho e ${st.length} ponto(s) serão apagados deste aparelho. Não dá para desfazer.`,'Excluir')){for(const s of st)await DB.delState(s.id);for(const s of ['games','roms','covers','srams'])await DB.del(s,id);await DB.del('srams',id+'|antes');await DB.del('blobs','orig-'+id);delete covers[id];await load();close();render(true)}
  }catch(x){console.error(x);toast('Não foi possível: '+x.message)}})},'sheet')}
async function stateMenu(id){const s=(await DB.states()).find(x=>x.id===id);if(!s)return;const k=await menuBox(stateName(s),[['load','Carregar este ponto','acc'],['nome','Renomear'],['del','Apagar','bad']]);
 if(k==='load')return play(s.game,id);if(k==='nome'){const n=await promptBox('Nome do ponto',stateName(s));if(n){s.label=n;await DB.put('states',s)}}if(k==='del'&&await confirmBox('Apagar ponto?',`${stateName(s)} · ${fDate(s.at)} ${fTime(s.at)}`,'Apagar'))await DB.delState(id);if(k)render(true)}

/* ---------- eventos ---------- */
/* As capas que continuam deslizam do lugar antigo para o novo; as que entram crescem; as que saem somem no lugar. */
let flips=[];function relib(){const l=$('#lib');if(!l)return;app.classList.remove('in','up','fwd','bwd');flips.forEach(a=>a.cancel());flips=[];if(!moving()){l.innerHTML=lib();return}
 const H=innerHeight,see=r=>r.bottom>-60&&r.top<H+60,old=new Map();for(const g of $$('.g',l)){const c=$('.cv',g),b=c.getBoundingClientRect();if(see(b))old.set(g.dataset.game,[b,c])}
 const lw=l.getBoundingClientRect();l.innerHTML=lib();l.classList.remove('pop');const box=$('.games',l);box?.classList.add('flip');const E='cubic-bezier(.22,1,.3,1)',run=(e,k,o)=>{const a=e.animate(k,{fill:'backwards',easing:E,...o});flips.push(a);return a};
 const now=$$('.g',l).slice(0,60).map(g=>[g,$('.cvb',g),$('.cv',g).getBoundingClientRect()]);let n=0;
 for(const [g,c,b] of now){const o=old.get(g.dataset.game);old.delete(g.dataset.game);if(o){const a=o[0],dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2,k=a.width/b.width;if(Math.abs(dx)+Math.abs(dy)<1&&Math.abs(k-1)<.01)continue;
   run(c,[{transform:`translate(${dx}px,${dy}px) scale(${k})`},{transform:'none'}],{duration:T(520)});for(const t of g.children)if(t!==c)run(t,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:T(300),delay:T(170)})}
  else if(see(b))run(g,[{opacity:0,transform:'translateY(14px) scale(.9)'},{opacity:1,transform:'none'}],{duration:T(440),delay:T(60+Math.min(n++,8)*38)})}
 for(const [a,c] of [...old.values()].slice(0,9)){c.style.cssText+=`;position:absolute;left:${a.left-lw.left}px;top:${a.top-lw.top}px;width:${a.width}px;height:${a.height}px;margin:0;pointer-events:none;z-index:0;border-radius:16px;--fs:${a.width*.3}px`;l.append(c);run(c,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.82)'}],{duration:T(210),easing:'ease-in',fill:'forwards'}).finished.catch(()=>{}).then(()=>c.remove())}
 const mine=flips;Promise.allSettled(mine.map(a=>a.finished)).then(()=>{if(flips===mine)box?.classList.remove('flip')})}
const A={
 updCheck:()=>{if(!N?.updateCheck)return toast('Disponível no app instalado.');updQuiet=false;U={estado:'verificando',novidades:[]};render(true);N.updateCheck()},updGo:()=>{updQuiet=false;stab='atual';view='ajustes';U.estado='baixando';U.feito=0;U.total=U.arquivos;render();N.updateApply()},updNow:()=>{toast('Reiniciando…');N.updateRestart()},updApk:()=>{updQuiet=false;stab='atual';view='ajustes';U.estado='baixando';U.total=1;render();N.updateApk()},
 ir:e=>go(e.k),geral:()=>go('geral'),legal:()=>go('legal'),voltar:()=>go('ajustes'),versao:()=>{stab='atual';go('ajustes')},importar:importRoms,painel:(e,b)=>{const r=b.getBoundingClientRect();return panelFor(games.find(g=>g.id===e.g),[r.left+r.width/2,r.top+r.height/2])},medmais:e=>{const k='m'+e.k;more.has(k)?more.delete(k):more.add(k);render(true)},
 retomar:(e,b)=>play(e.g,'resume',b),abrir:(e,b)=>play(e.g,'none',b),ponto:(e,b)=>play(e.g,e.s,b),capa:(e,b)=>{if(Date.now()-lpFired<700)return;G.tap==='details'?details(e.g):play(e.g,G.tap,b)},filtro:(e,b)=>{if(filter===e.k)return;filter=e.k;const n=b.parentNode;$$('button',n).forEach(x=>x.classList.toggle('on',x===b));$('.sel',n)?.remove();segs(n.parentNode,n);n.scrollTo({left:b.offsetLeft-n.clientWidth/2+b.offsetWidth/2,behavior:'smooth'});relib()},visao:(e,b)=>{G.view=G.view==='grid'?'list':'grid';saveG();b.innerHTML=`${ico(G.view==='grid'?'list':'grid')} ${G.view==='grid'?'Lista':'Grade'}`;relib()},
 fav:async(e,b)=>{let on;await DB.editGame(e.g,g=>{on=g.fav=!g.fav});await load();if(filter==='fav'&&$('#lib'))return relib();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(on&&moving()){b.classList.add('burst');setTimeout(()=>b.classList.remove('burst'),700)}},detalhes:e=>details(e.g),mais:e=>{more.has(e.g)?more.delete(e.g):more.add(e.g);render(true)},opcoes:e=>stateMenu(+e.s),
 cartucho:async e=>{const g=games.find(x=>x.id===e.g),old=await DB.get('srams',g.id+'|antes');const k=await menuBox('Progresso do cartucho',[['exp','Exportar (.sav)'],['imp','Importar outro save'],old&&['volta',`Voltar ao save anterior (${fDate(old.at)} ${fTime(old.at)})`]]);if(k==='exp')exportSram(g);if(k==='imp'&&await importSram(g))render(true);if(k==='volta'){await setSram(g.id,old.data);toast('Save anterior recuperado.');render(true)}},
 stab:e=>{stab=e.k;render(true);scrollTo({top:0});app.classList.add('in','fade')},tcat:(e,b)=>{tcat=e.k;for(const c of b.parentNode.children)if(c.dataset.k!==undefined)c.classList.toggle('on',c===b);const w=b.parentNode;$('.sel',w)?.remove();segs(null,w);const box=$('.thm',app),l=themeList();themeJob++;box.innerHTML=l.slice(0,6).map(themeCard).join('');const n=$('.hd .mut',app);if(n)n.textContent=l.length+' temas';fillThemes(0)},design:(e,b)=>{G.dDesign=e.k;saveG();$$('.gal .gc').forEach(g=>{g.classList.toggle('on',g===b);g.setAttribute('aria-pressed',g===b)});$('.prev').outerHTML=prevHTML(theme(G.theme));b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})},tema:e=>themed(()=>{G.theme=e.k}),cor:e=>themed(()=>{G.accent=e.k},false),
 persreset:()=>{for(const k of ['accent','material','tex','finish','density','ambient','ambLive','bootAnim','uiAnim','ripple','anim','animSpeed','shape','cols','dDesign','contrast','bigText'])G[k]=G_DEF[k];saveG();applyTheme();render(true);toast('Personalização restaurada.')},
 tsalvar:()=>{const n=$('#tnome').value.trim();if(!n)return toast('Dê um nome ao tema.');const t={name:n};for(const k of ['theme','accent','material','tex','finish'])t[k]=G[k];G.myThemes.push(t);saveG();render(true);toast('Tema salvo.')},
 taplicar:()=>{const{name,...t}=G.myThemes[$('[data-sel=meutema]').value];Object.assign(G,t);saveG();applyTheme();render(true)},texcluir:()=>{G.myThemes.splice($('[data-sel=meutema]').value,1);saveG();render(true)},
 backup:async()=>{const k=await dialog(`<h2>Backup completo</h2><p>Guarde os saves de todos os jogos, capas, controles e configurações em um único arquivo ZIP. As ROMs não são incluídas.</p><p>Na restauração, os saves do cartucho e as configurações presentes no backup substituem os correspondentes atuais. Outros jogos são mantidos; pontos de save existentes são preservados.</p><button class="btn acc" data-k="e">Exportar tudo</button><button class="btn" data-k="r">Restaurar backup completo</button>`,(d,c)=>$$('[data-k]',d).forEach(b=>b.onclick=()=>c(b.dataset.k))).result;if(k==='e')await exportBackup();if(k==='r')await restoreBackup()},
 backup1:()=>exportBackup(played()[0].id),
 diag:async()=>{const e=await navigator.storage?.estimate?.()||{};await copyText(`Multi Emulator ${VERSION}\n${N?N.info():''}\n${navigator.userAgent}\nTela ${innerWidth}x${innerHeight} @${devicePixelRatio}\nJogos ${games.length}, pontos ${(await DB.states()).length}\nEspaço ${fSize(e.usage||0)} de ${fSize(e.quota||0)}`);toast('Diagnóstico copiado.')},
 gerreset:async()=>{if(!await confirmBox('Restaurar preferências?','Jogos, saves e capas não são apagados.','Restaurar'))return;G={...G_DEF,myThemes:G.myThemes,med:G.med,streak:G.streak};saveG();applyTheme();render()},
 gpl:async()=>{$('#gpl').textContent=await(await fetch('engine/LICENSE.txt')).text()}
};
app.addEventListener('click',e=>{const b=e.target.closest('[data-md]');if(b){const x=medL[b.closest('[data-mk]').dataset.mk]?.find(q=>q.m.id===b.dataset.md);if(x)showMedal(x)}});
document.addEventListener('click',async e=>{const s=e.target.closest('[data-sw]');if(s&&app.contains(s)){G[s.dataset.sw]=!G[s.dataset.sw];saveG();applyTheme();s.classList.toggle('on');s.setAttribute('aria-checked',G[s.dataset.sw]);if(s.dataset.sw==='rotLib')rot();return}
 const b=e.target.closest('[data-a]');if(b)try{await A[b.dataset.a](b.dataset,b)}catch(x){console.error(x);toast('Algo deu errado: '+x.message)}});
document.addEventListener('change',e=>{const k=e.target.dataset.sel;if(k&&k in G&&app.contains(e.target)){G[k]=typeof G_DEF[k]==='number'?+e.target.value:e.target.value;if(k==='filter')filter=G.filter;saveG();applyTheme();if(k==='rotLib')rot();if(k==='sort'&&$('#lib'))return relib();render(true)}
 if(e.target.id==='corlivre')themed(()=>{G.accent=e.target.value},false)});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;relib()}if(e.target.id==='qs'){const v=e.target.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');$$('.grp').forEach(g=>{let n=0;$$('.ln',g).forEach(l=>{const o=l.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(v);l.hidden=!o;n+=o});g.hidden=!n})}if(e.target.dataset.gr){const k=e.target.dataset.gr;G[k]=+e.target.value;$('#g-'+k).textContent=G[k]+'%';saveG()}if(e.target.id==='defVol'){G.defVol=+e.target.value;$('#vv').textContent=G.defVol+'%';saveG()}});
const rot=()=>N&&N.setOrientation(G.rotLib?'auto':'portrait');rot();
if(N){N.setRefresh?.(0);N.setImmersive(false);N.keepOn(false)}
const boot=load().catch(()=>{}).then(()=>render());intro(boot);Amb.start();boot.then(()=>{comeBack();setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>scanMedals()),moving()?2600:300);if(!N)return;N.ready?.();
 const frio=!sessionStorage.getItem('updF');sessionStorage.setItem('updF',1);setTimeout(()=>updAuto(frio),1500)});
