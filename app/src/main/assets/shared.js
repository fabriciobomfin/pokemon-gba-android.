const el=id=>document.getElementById(id);
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,data){localStorage.setItem(key,JSON.stringify(data))}
function make(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e}
function action(text,fn){const b=make('button',text);b.onclick=fn;return b}
function gameMeta(id){return read('meta:'+id,{})}
function updateMeta(id,fields){write('meta:'+id,Object.assign(gameMeta(id),fields))}

const iconPaths = {
 expand: 'M8 3H3v5 M16 3h5v5 M21 16v5h-5 M3 16v5h5',
 play: 'M8 4l13 8-13 8z',
 plus: 'M12 4v16 M4 12h16',
 home: 'M3 11l9-8 9 8 M5 10v11h5v-6h4v6h5V10',
 gear: 'M10 3h4l.65 2.34 1.4.81 2.35-.6 2 3.46-1.7 1.73v1.64l1.7 1.73-2 3.46-2.35-.6-1.4.81L14 21h-4l-.65-2.22-1.4-.81-2.35.6-2-3.46 1.7-1.73v-1.64L3.6 10l2-3.46 2.35.6 1.4-.81z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
 screen: 'M3 4h18v13H3z M12 17v3 M8 20h8',
 sound: 'M3 9h4l5-4v14l-5-4H3z M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14',
 controller: 'M8 7h8q4 0 5 6l.5 3q.4 4-3 2l-3-3h-7l-3 3q-3.4 2-3-2l.5-3q1-6 5-6z M6 11h4 M8 9v4 M16 11h.1 M18 13h.1',
 palette: 'M12 3a9 9 0 1 0 0 18q3 0 2-2.5t2-3h1a4 4 0 0 0 4-4Q20 3 12 3z M7 12h.1 M9 8h.1 M14 7h.1 M17 10h.1',
 sliders: 'M3 6h3m4 0h11 M3 12h10m4 0h4 M3 18h5m4 0h9 M6 4v4h4V4z M13 10v4h4v-4z M8 16v4h4v-4z',
 library: 'M3 4h4v16H3z M10 4h3v16h-3z M15 5l3-1 4 15-3 1z',
 guide: 'M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2z M12 6v14',
 restore: 'M4 4v6h6 M4 10a8 8 0 1 1 0 5',
 backup: 'M4 4h13l3 3v13H4z M8 4v6h8V4 M8 20v-6h8v6',
 search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M15 15l6 6',
 document: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6'
};
function brandIcon(){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');
 for(const [d,fill] of [
  ['M34 5 13 36h13l-6 24 31-35H37l7-20-10 12z','#ff8455'],
  ['M34 5 29 28h14L51 25H37l7-20-10 12z','#ffd090'],
  ['M50 43h5v5h-5z M57 36h3v3h-3z','#ffb264']]){
  const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('fill',fill);svg.append(path);
 }
 return svg;
}
function sectionIcon(name) {
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('class','section-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 path.setAttribute('d',iconPaths[name]);svg.append(path);return svg;
}

// One palette controls the whole interface, including text and console buttons.
const themes={
 "ameixa": {
  "name": "Ameixa",
  "colors": [
   "#14111c",
   "#201b2b",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#ba9cff",
   "#14171c"
  ]
 },
 "noite": {
  "name": "Meia-noite",
  "colors": [
   "#0c1018",
   "#171e2b",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#9abaff",
   "#14171c"
  ]
 },
 "roxo": {
  "name": "Violeta",
  "colors": [
   "#100f19",
   "#1d1a2c",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#ae8bfa",
   "#14171c"
  ]
 },
 "ciano": {
  "name": "Ciano",
  "colors": [
   "#0b1418",
   "#15252c",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#68daca",
   "#14171c"
  ]
 },
 "dourado": {
  "name": "Champagne",
  "colors": [
   "#141311",
   "#24221d",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#e7c785",
   "#14171c"
  ]
 },
 "azul": {
  "name": "Azul oceano",
  "colors": [
   "#0b121c",
   "#152234",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#7bb7ed",
   "#14171c"
  ]
 },
 "jade": {
  "name": "Jade",
  "colors": [
   "#0e1512",
   "#1a2821",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#8bcaaa",
   "#14171c"
  ]
 },
 "brasa": {
  "name": "Brasa",
  "colors": [
   "#0c0e12",
   "#1a1d23",
   "#ffffff20",
   "#f5f1e9",
   "#a5a8b1",
   "#ff8455",
   "#241610"
  ]
 },
 "rubi": {
  "name": "Rubi",
  "colors": [
   "#190f16",
   "#2c1b26",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#e18eac",
   "#14171c"
  ]
 },
 "rosa": {
  "name": "Rosé",
  "colors": [
   "#181219",
   "#2a202c",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#e4aed6",
   "#14171c"
  ]
 },
 "circuito": {
  "name": "Circuito",
  "colors": [
   "#0a1512",
   "#142822",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#72d6ac",
   "#14171c"
  ],
  "pattern": "repeating-linear-gradient(135deg,transparent 0 28px,#72d6ac0b 28px 29px),linear-gradient(#10211b,#0a1512)"
 },
 "aurora": {
  "name": "Aurora",
  "colors": [
   "#101522",
   "#20243b",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#9ebeea",
   "#14171c"
  ],
  "pattern": "radial-gradient(ellipse at 10% 80%,#337b8544,transparent 70%),radial-gradient(ellipse at 90% 10%,#8169ab44,transparent 60%)"
 },
 "carbono": {
  "name": "Carbono",
  "colors": [
   "#101214",
   "#202427",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#d6e1df",
   "#14171c"
  ],
  "pattern": "repeating-linear-gradient(45deg,#ffffff03 0 2px,transparent 2px 5px)"
 },
 "grafite": {
  "name": "Titânio",
  "colors": [
   "#14171b",
   "#24292f",
   "#ffffff18",
   "#f3f3f6",
   "#a4a6b4",
   "#b4bfcd",
   "#14171c"
  ]
 }
};
function applyTheme(name){
 const theme=themes[name]||themes.ameixa;
 ['--base','--panel','--line','--paper','--muted','--accent','--on-accent'].forEach((key,i)=>document.documentElement.style.setProperty(key,theme.colors[i]));
 document.documentElement.style.setProperty('--mint',theme.colors[5]);document.documentElement.style.setProperty('--ink',theme.colors[3]);
 document.documentElement.style.setProperty('--console-surface',theme.pattern||'none');
 document.documentElement.dataset.theme=themes[name]?name:'ameixa';
}
// Move the former default to the new brand palette once; chosen themes stay put.
if(!localStorage.getItem('fire-game-ember-theme-migration')){
 if(read('fire-game-theme','ameixa')==='ameixa')write('fire-game-theme','brasa');
 localStorage.setItem('fire-game-ember-theme-migration','1');
}
applyTheme(read('fire-game-theme','brasa'));

