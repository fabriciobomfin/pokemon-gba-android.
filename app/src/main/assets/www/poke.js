/* Leitor de Pokémon (3ª geração): entende o save do cartucho e a memória viva do jogo. Só lê, nunca grava. */
'use strict';
const PK=(()=>{
/* ordem usada em todo o arquivo: PS, Ataque, Defesa, Velocidade, Atq. Esp., Def. Esp. */
const STAT=['PS','Ataque','Defesa','Velocidade','Atq. Esp.','Def. Esp.'],SHORT=['PS','ATQ','DEF','VEL','AE','DE'];
const TYPE={0:['Normal','#9aa0a6'],1:['Lutador','#d3555f'],2:['Voador','#8fa9e8'],3:['Veneno','#b069cf'],4:['Terra','#d59a5c'],5:['Pedra','#bfae78'],6:['Inseto','#9fbf3a'],7:['Fantasma','#6f76c9'],8:['Aço','#7fa3b5'],10:['Fogo','#ff8a4c'],11:['Água','#5aa4ea'],12:['Planta','#63bd63'],13:['Elétrico','#f1c93f'],14:['Psíquico','#f57a92'],15:['Gelo','#79d0cb'],16:['Dragão','#5b7be0'],17:['Sombrio','#6d6577']};
const NAT=['Robusta','Solitária','Brava','Firme','Travessa','Ousada','Dócil','Relaxada','Levada','Displicente','Tímida','Apressada','Séria','Alegre','Ingênua','Modesta','Mansa','Quieta','Acanhada','Imprudente','Calma','Gentil','Atrevida','Cautelosa','Peculiar'],
 NATE='Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split(' ');
/* efetividade da 3ª geração: atacante -> defensor */
const EFF={0:{5:.5,7:0,8:.5},10:{10:.5,11:.5,12:2,15:2,6:2,5:.5,16:.5,8:2},11:{10:2,11:.5,12:.5,4:2,5:2,16:.5},13:{11:2,13:.5,12:.5,4:0,2:2,16:.5},12:{10:.5,11:2,12:.5,3:.5,4:2,2:.5,6:.5,5:2,16:.5,8:.5},15:{11:.5,12:2,15:.5,4:2,2:2,16:2,8:.5,10:.5},
 1:{0:2,15:2,3:.5,2:.5,14:.5,6:.5,5:2,7:0,17:2,8:2},3:{12:2,3:.5,4:.5,5:.5,7:.5,8:0},4:{10:2,13:2,12:.5,3:2,2:0,6:.5,5:2,8:2},2:{13:.5,12:2,1:2,6:2,5:.5,8:.5},14:{1:2,3:2,14:.5,17:0,8:.5},6:{10:.5,12:2,1:.5,3:.5,2:.5,14:2,7:.5,17:2,8:.5},
 5:{10:2,15:2,1:.5,4:.5,2:2,6:2,8:.5},7:{0:0,14:2,7:2,17:.5,8:.5},16:{16:2,8:.5},17:{1:.5,14:2,7:2,17:.5,8:.5},8:{10:.5,11:.5,13:.5,15:2,5:2,8:.5}};
const TYPES=Object.keys(TYPE).map(Number);
function eff(t,def,ab){let m=1;for(const d of new Set(def))m*=EFF[t]?.[d]??1;if(ab===26&&t===4||ab===10&&t===13||ab===11&&t===11||ab===18&&t===10)return 0;if(ab===47&&(t===10||t===15))m/=2;if(ab===25&&m<2)return 0;return m}

const GAMES={frlg:{live:{p1:0x5008,p2:0x500C,pc:0x5010,main:0x30F0,party:0x24284,foe:0x2402C,mons:0x23BE4,n:0x23BCC},count:0x34,flags:0xEE0,badge:0x820,clear:0x82C,money:0x290,key:0xF20,region:'Kanto',starters:[3,6,9]},
 e:{live:{p1:0x5D8C,p2:0x5D90,pc:0x5D94,main:0x22C0,party:0x244EC,foe:0x24744,mons:0x24084,n:0x2406C},count:0x234,flags:0x1270,badge:0x867,clear:0x864,money:0x490,key:0xAC,region:'Hoenn',starters:[254,257,260]},
 rs:{count:0x234,flags:0x1220,badge:0x807,clear:0x804,money:0x490,key:0,region:'Hoenn',starters:[254,257,260]}};
const kind=code=>({BPR:'frlg',BPG:'frlg',BPE:'e',AXV:'rs',AXP:'rs'}[code?.slice(0,3)]||'');
const BADGE={Kanto:[['Rocha','monte','#b9ad98'],['Cascata','gota','#5ab5f0'],['Trovão','raio','#f5c542'],['Arco-Íris','flor','#7fd07a'],['Alma','coracao','#f288b4'],['Pântano','olho','#e8c94a'],['Vulcão','chama','#ff7a4d'],['Terra','folha','#62b36c']],
 Hoenn:[['Pedra','monte','#c9b48a'],['Punho','punho','#6fa0e8'],['Dínamo','raio','#f5c542'],['Calor','chama','#ff7a4d'],['Equilíbrio','balanca','#b3b9c9'],['Pena','pena','#8fc7e8'],['Mente','olho','#e88bd0'],['Chuva','gota','#5ab5f0']]};
const LEGEND=new Set([144,145,146,150,151,243,244,245,249,250,251,377,378,379,380,381,382,383,384,385,386]);

/* ---------- texto ---------- */
const CH={0:' ',0x2D:'&',0x2E:'+',0x35:'=',0x36:';',0x51:'¿',0x52:'¡',0x5A:'Í',0x5B:'%',0x5C:'(',0x5D:')',0x68:'â',0x6F:'í',0xAB:'!',0xAC:'?',0xAD:'.',0xAE:'-',0xAF:'·',0xB0:'…',0xB1:'“',0xB2:'”',0xB3:'‘',0xB4:'’',0xB5:'♂',0xB6:'♀',0xB8:',',0xBA:'/',0xF0:':',0xF1:'Ä',0xF2:'Ö',0xF3:'Ü',0xF4:'ä',0xF5:'ö',0xF6:'ü'};
'ÀÁÂÇÈÉÊËÌ ÎÏÒÓÔŒÙÚÛÑßàá çèéêëì îïòóôœùúûñºª'.split('').forEach((c,i)=>{if(c!==' ')CH[i+1]=c});
for(let i=0;i<10;i++)CH[0xA1+i]=''+i;for(let i=0;i<26;i++){CH[0xBB+i]=String.fromCharCode(65+i);CH[0xD5+i]=String.fromCharCode(97+i)}
/* devolve '' quando aparece um símbolo desconhecido, para usar o nome reserva */
function text(b,o,n,strict){let s='';for(let i=0;i<n;i++){const c=b[o+i];if(c===0xFF)break;if(!(c in CH)){if(strict)return'';continue}s+=CH[c]}return s.trim()}
const nice=s=>/[a-z]/.test(s)?s:s.replace(/[^\s\-.·]+/g,w=>w.length>2||s.length<4?w[0]+w.slice(1).toLowerCase():w.toLowerCase()).replace(/^./,c=>c.toUpperCase());

/* ---------- criaturas ---------- */
const u16=(b,o)=>b[o]|b[o+1]<<8,u32=(b,o)=>(b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24)>>>0;
const ORD='GAEM GAME GEAM GEMA GMAE GMEA AGEM AGME AEGM AEMG AMGE AMEG EGAM EGMA EAGM EAMG EMGA EMAG MGAE MGEA MAGE MAEG MEGA MEAG'.split(' ');
const W=new Uint8Array(48);
/* experiência acumulada para chegar ao nível n */
function expAt(g,n){if(n<=1)return 0;const c=n**3;switch(g){case 0:return c;
 case 1:return Math.floor(n<=50?c*(100-n)/50:n<=68?c*(150-n)/100:n<=98?c*Math.floor((1911-10*n)/3)/500:c*(160-n)/100);
 case 2:return Math.floor(n<=15?c*(Math.floor((n+1)/3)+24)/50:n<=36?c*(n+14)/50:c*(Math.floor(n/2)+32)/50);
 case 3:return Math.floor(6*c/5)-15*n*n+100*n-140;case 4:return Math.floor(4*c/5);default:return Math.floor(5*c/4)}}
function levelOf(g,e){let n=1;while(n<100&&expAt(g,n+1)<=e)n++;return n}
function mon(b,o,full){const pid=u32(b,o),ot=u32(b,o+4),sum=u16(b,o+28);if(!pid&&!ot)return null;const key=(pid^ot)>>>0;let s=0;
 for(let i=0;i<48;i+=4){const v=u32(b,o+32+i)^key;W[i]=v;W[i+1]=v>>>8;W[i+2]=v>>>16;W[i+3]=v>>>24}for(let i=0;i<48;i+=2)s+=W[i]|W[i+1]<<8;
 if((s&0xFFFF)!==sum)return null;const q=ORD[pid%24],G=q.indexOf('G')*12,A=q.indexOf('A')*12,E=q.indexOf('E')*12,M=q.indexOf('M')*12,sp=u16(W,G);if(!sp||sp>439)return null;
 const iv=u32(W,M+4),ppb=W[G+8],m={sp,pid,ot,nick:text(b,o+8,10),item:u16(W,G+2),exp:u32(W,G+4),friend:W[G+9],moves:[0,1,2,3].map(i=>({id:u16(W,A+i*2),pp:W[A+8+i],up:ppb>>(i*2)&3})).filter(v=>v.id),ev:[0,1,2,3,4,5].map(i=>W[E+i]),iv:[0,5,10,15,20,25].map(k=>iv>>>k&31),egg:!!(iv>>>30&1),ab:iv>>>31,nature:pid%25,shiny:((ot&0xFFFF)^(ot>>>16)^(pid&0xFFFF)^(pid>>>16))<8};
 if(full){m.status=u32(b,o+80);m.lvl=b[o+84];m.hp=u16(b,o+86);m.st=[88,90,92,94,96,98].map(k=>u16(b,o+k));m.max=m.st[0];if(m.lvl<1||m.lvl>100||m.hp>m.max)return null}return m}
const natUp=n=>(n/5|0)+1,natDown=n=>n%5+1;
function fill(m,D){const s=D.sp[m.sp];if(!s)return Object.assign(m,{name:m.nick||'???',nat:0,types:[0],base:[0,0,0,0,0,0],unk:true,lvl:m.lvl||1,st:m.st||[0,0,0,0,0,0]});
 m.name=s[0];m.nat=s[1];m.types=[...new Set(s[2])];m.base=s[3];m.ability=s[4][m.ab]||s[4][0];m.growth=s[6];m.gender=s[5]===255?'':s[5]===254?'♀':s[5]===0?'♂':(m.pid&255)>=s[5]?'♂':'♀';if(!m.lvl)m.lvl=levelOf(m.growth,m.exp);
 if(!m.st){m.st=m.base.map((v,i)=>{const x=Math.floor((2*v+m.iv[i]+(m.ev[i]>>2))*m.lvl/100);if(!i)return m.sp===303?1:x+m.lvl+10;return Math.floor((x+5)*(natUp(m.nature)===i&&natDown(m.nature)!==i?1.1:natDown(m.nature)===i&&natUp(m.nature)!==i?.9:1))});m.hp=m.max=m.st[0]}
 if(m.nick.toUpperCase()===s[0].toUpperCase())m.nick='';return m}

/* ---------- save do cartucho ---------- */
function sections(s){let best=null;for(const base of [0,0xE000]){const d=[];let idx=-1;for(let i=0;i<14;i++){const o=base+i*4096;if(o+4096>s.length||u32(s,o+0xFF8)!==0x08012025)break;const id=u16(s,o+0xFF4);if(id>13)break;d[id]=s.subarray(o,o+0xF80);idx=u32(s,o+0xFFC)}
  if(d.length===14&&Object.keys(d).length===14&&(!best||idx>best.idx))best={idx,d}}return best}
const join=(d,a,b)=>{const u=new Uint8Array((b-a+1)*0xF80);for(let i=a;i<=b;i++)u.set(d[i],(i-a)*0xF80);return u};
const bits=(b,o,n)=>{let c=0;for(let i=0;i<n;i++)if(b[o+(i>>3)]>>(i&7)&1)c++;return c};
const owns=(r,n)=>!!(r.own[(n-1)>>3]>>((n-1)&7)&1),saw=(r,n)=>!!(r.see[(n-1)>>3]>>((n-1)&7)&1)||owns(r,n);
function common(k,s1,s2){const g=GAMES[k],f=i=>s1[g.flags+(i>>3)]>>(i&7)&1,key=g.key?u32(s2,g.key):0;
 return{g:k,region:g.region,player:text(s2,0,7),tid:u16(s2,10),h:u16(s2,14),min:s2[16],money:Math.min(999999,(u32(s1,g.money)^key)>>>0),badges:[0,1,2,3,4,5,6,7].map(i=>f(g.badge+i)),clear:!!f(g.clear),own:s2.slice(0x28,0x28+52),see:s2.slice(0x5C,0x5C+52)}}
function party(b,o,n){const l=[];for(let i=0;i<n;i++){const m=mon(b,o+i*100,true);if(!m)return null;l.push(m)}return l}
function boxes(b,o=0){const r=[];for(let i=0;i<14;i++){const mons=[];for(let j=0;j<30;j++){const m=mon(b,o+4+(i*30+j)*80,false);mons.push(m)}r.push({name:text(b,o+0x8344+i*9,8)||'Caixa '+(i+1),mons})}return r}
function fromSram(s,k){const g=GAMES[k];if(!g||!s||s.length<0xE000)return null;const q=sections(s);if(!q)return null;const s1=join(q.d,1,4),n=u32(s1,g.count);if(n>6)return null;const p=party(s1,g.count+4,n);if(!p)return null;
 const pc=join(q.d,5,13);return{...common(k,s1,q.d[0]),party:p,src:'save',pcOf:()=>boxes(pc)}}

/* ---------- memória viva ---------- */
const inE=p=>p>=0x2000000&&p<0x2040000;
/* leve: usada várias vezes por minuto durante o jogo; não copia nada */
function fromRam(ew,iw,k){const g=GAMES[k],L=g?.live;if(!L)return null;const a=u32(iw,L.p1),b=u32(iw,L.p2);if(!inE(a)||!inE(b))return null;const s1=ew.subarray(a-0x2000000),s2=ew.subarray(b-0x2000000),n=ew[L.party-0x24000<0x400?0x24029:0x244E9];
 if(!n||n>6||s1.length<0x2000||s2.length<0xF24)return null;const p=party(ew,L.party,n);if(!p||!s2[10]&&!s2[11]&&!s2[14]&&!s2[16]&&!s2[17])return null;const pcp=u32(iw,L.pc),r={...common(k,s1,s2),party:p,src:'live',foe:null};
 if(inE(pcp)&&pcp-0x2000000+0x83D0<=ew.length){const o=pcp-0x2000000,c=ew.slice(o,o+0x83D0);r.pcOf=()=>boxes(c)}else r.pcOf=()=>null;
 if(iw[L.main+0x439]&2){r.foe=[];for(const i of ew[L.n]>2?[1,3]:[1]){const o=L.mons+i*0x58,sp=u16(ew,o),hp=u16(ew,o+0x28),max=u16(ew,o+0x2C);if(sp&&sp<412&&max&&hp<=max&&ew[o+0x2A]<=100)r.foe.push({sp,lvl:ew[o+0x2A],hp,max,abil:ew[o+0x20],types:[...new Set([ew[o+0x21],ew[o+0x22]])],st:[max,...[2,4,6,8,10].map(x=>u16(ew,o+x))],pid:u32(ew,o+0x48),ot:u32(ew,o+0x54)})}if(!r.foe.length)r.foe=null}
 return r}
/* ponto de save do mGBA: devolve as duas áreas de memória */
function split(st){let o=0;if(st[0]===82&&st[1]===65&&st[2]===83&&st[3]===84){o=8;while(o+8<st.length&&!(st[o]===77&&st[o+1]===69&&st[o+2]===77&&st[o+3]===32))o+=8+((u32(st,o+4)+7)&~7);o+=8}
 return st.length-o>=0x61000?{at:o,iw:st.subarray(o+0x19000,o+0x21000),ew:st.subarray(o+0x21000,o+0x61000)}:null}
const fromState=(st,k)=>{const m=split(st);return m&&fromRam(m.ew,m.iw,k)};

/* ---------- base de números e desenhos tirados da própria ROM ---------- */
let base=null;const data=()=>base||(base=fetch('pokedados.json').then(r=>r.json()).catch(e=>{base=null;throw e}));
function lz(u){if(u[0]!==0x10)return null;const n=u[1]|u[2]<<8|u[3]<<16;if(!n||n>0x8000)return null;const o=new Uint8Array(n);let i=4,p=0;while(p<n){const f=u[i++];for(let k=7;k>=0&&p<n;k--){if(i>=u.length)return null;if(f>>k&1){const a=u[i++],b=u[i++],d=((a&15)<<8|b)+1;let l=(a>>4)+3;if(d>p)return null;while(l--&&p<n){o[p]=o[p-d];p++}}else o[p++]=u[i++]}}return o}
const rom5=p=>{const a=new Uint32Array(16);for(let i=1;i<16;i++){const c=u16(p,i*2),f=v=>v<<3|v>>2;a[i]=0xFF000000|f(c>>10&31)<<16|f(c>>5&31)<<8|f(c&31)}return a};
function paint(px,pal,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),d=new Uint32Array(im.data.buffer);const tw=w/8;for(let t=0;t<tw*h/8;t++)for(let i=0;i<32;i++){const v=px[t*32+i],X=(t%tw)*8+(i%4)*2,Y=(t/tw|0)*8+(i>>2);d[Y*w+X]=pal[v&15];d[Y*w+X+1]=pal[v>>4]}x.putImageData(im,0,0);return c.toDataURL()}
/* rom: Blob. Só os trechos necessários são lidos */
async function art(rom,D){const A={ok:false,icon:async()=>'',front:async()=>'',D};if(!rom)return A;const rd=async(o,n)=>new Uint8Array(await rom.slice(o,o+n).arrayBuffer());
 try{const H=await rd(0xA0,0x160),at=o=>{const p=u32(H,o-0xA0);return p>=0x8000000&&p<0x8000000+rom.size?p-0x8000000:0},T={front:at(0x128),pal:at(0x130),shiny:at(0x134),icon:at(0x138),ids:at(0x13C),ipal:at(0x140),names:at(0x144),moves:at(0x148),abil:at(0x1C0),items:at(0x1C8)};
  const names=T.names?await rd(T.names,412*11):null;if(!names||text(names,11,11).toUpperCase()!=='BULBASAUR')return A;
  /* nomes como aparecem no seu cartucho, inclusive traduzidos */
  const use=async(o,n,len,ref,put)=>{if(!o)return;const b=await rd(o,n*len);let good=0,all=0;const l=[];for(let i=1;i<n;i++){const t=text(b,i*len,Math.min(len,14),true);if(ref(i)){all++;if(t.length>1)good++}l[i]=t}if(good>all*.8)for(let i=1;i<n;i++)if(l[i]&&l[i].length>1&&ref(i))put(i,nice(l[i]))};
  const N={sp:D.sp.map(s=>s&&[...s]),mv:D.mv.map(s=>s&&[...s]),it:[...D.it],ab:[...D.ab]};A.D=N;
  await Promise.all([use(T.moves,355,13,i=>N.mv[i],(i,t)=>N.mv[i][0]=t),use(T.abil,78,13,i=>N.ab[i],(i,t)=>N.ab[i]=t),use(T.items,377,44,i=>N.it[i],(i,t)=>N.it[i]=t)]);
  if(T.icon&&T.ids&&T.ipal){const P=await rd(T.icon,440*4),I=await rd(T.ids,440),h=await rd(T.ipal,48),pals=[];for(let i=0;i<6;i++){const p=u32(h,i*8);if(p<0x8000000||p>=0x8000000+rom.size)break;pals.push(rom5(await rd(p-0x8000000,32)))}
   const c=new Map();if(pals.length>=3)A.icon=sp=>{if(!c.has(sp))c.set(sp,(async()=>{const p=u32(P,sp*4),l=pals[I[sp]];if(!l||p<0x8000000||p+1024>0x8000000+rom.size)return'';return paint(await rd(p-0x8000000,1024),l,32,64)})().catch(()=>''));return c.get(sp)}}
  if(T.front&&T.pal){const F=await rd(T.front,440*8),Pn=await rd(T.pal,440*8),Ps=T.shiny?await rd(T.shiny,440*8):Pn,c=new Map();
   A.front=(sp,sh)=>{const k=sp*2+!!sh;if(!c.has(k))c.set(k,(async()=>{const p=u32(F,sp*8),q=u32(sh?Ps:Pn,sp*8);if(p<0x8000000||q<0x8000000)return'';const [a,b]=await Promise.all([rd(p-0x8000000,0x1400),rd(q-0x8000000,0x60)]),g=lz(a),l=lz(b);if(!g||!l||g.length<0x800||l.length<32)return'';return paint(g,rom5(l),64,g.length>=0x1000?128:64)})().catch(()=>''));return c.get(k)}}
  A.ok=true}catch(e){console.warn('desenhos',e)}return A}
const code=async rom=>{try{return String.fromCharCode(...new Uint8Array(await rom.slice(0xAC,0xB0).arrayBuffer()))}catch{return''}};

/* ---------- contas de batalha ---------- */
const PHYS=t=>t<9;
function moveOf(D,id){const m=D.mv[id];return m?{name:m[0],type:m[1],pow:m[2],acc:m[3],pp:m[4]}:{name:'Golpe '+id,type:0,pow:0,acc:0,pp:0}}
/* estimativa simples: força, afinidade, efetividade e atributos */
function hits(D,a,f){return a.moves.map(v=>{const m=moveOf(D,v.id),e=eff(m.type,f.types,f.abil),s=m.pow>1?m.pow*(a.types.includes(m.type)?1.5:1)*e*((PHYS(m.type)?a.st[1]:a.st[4])/Math.max(1,PHYS(m.type)?f.st[2]:f.st[5]))*(m.acc||100)/100:0;return{...m,id:v.id,left:v.pp,eff:e,score:v.pp?s*(2*a.lvl/5+2)/50:0}}).sort((x,y)=>y.score-x.score)}
const weak=m=>{const r={};for(const t of TYPES){const e=eff(t,m.types,m.ability);if(e!==1)(r[e]=r[e]||[]).push(t)}return r};
return{STAT,SHORT,TYPE,TYPES,NAT,NATE,GAMES,BADGE,LEGEND,eff,kind,code,data,art,fill,fromSram,fromRam,fromState,split,bits,owns,saw,expAt,natUp,natDown,moveOf,hits,weak,text,u32}})();
if(typeof module!=='undefined')module.exports=PK;
