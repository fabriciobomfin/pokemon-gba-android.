#!/usr/bin/env python3
"""Gera app/src/main/assets/www/pokedados.json (números e nomes, sem imagens) a partir de github.com/pret/pokeemerald.
Uso: python3 ferramentas/gerar-dados.py /pasta/do/pokeemerald"""
import re,json,sys,pathlib
R=pathlib.Path(sys.argv[1]);rd=lambda p:(R/p).read_text(encoding='utf-8')
def defs(p,pre):
    d={}
    for a,b in re.findall(r'^#define\s+('+pre+r'\w+)\s+(\d+|0x[0-9A-Fa-f]+|\w+)\b',rd(p),re.M):
        try:d[a]=int(b,0)
        except ValueError:
            if b in d:d[a]=d[b]
    return d
SP=defs('include/constants/species.h','SPECIES_');MV=defs('include/constants/moves.h','MOVE_');AB=defs('include/constants/abilities.h','ABILITY_')
IT={};_n=0
for l in re.sub(r'//.*','',re.search(r'enum\s*\{(.*?)\};',rd('include/constants/items.h'),re.S).group(1)).split(','):
    m=re.match(r'\s*(\w+)\s*(?:=\s*(\w+))?\s*$',l)
    if not m:continue
    if m.group(2):_n=int(m.group(2),0) if m.group(2)[0].isdigit() else IT[m.group(2)]
    IT[m.group(1)]=_n;_n+=1
TY=defs('include/constants/pokemon.h','TYPE_');EV=defs('include/constants/pokemon.h','EVO_');GR={'GROWTH_'+n:i for i,n in enumerate('MEDIUM_FAST ERRATIC FLUCTUATING MEDIUM_SLOW FAST SLOW'.split())}
nm=lambda s:' '.join(w if w in('HP','PP','TM','HM') else w[:1]+w[1:].lower() for w in s.replace('{','').replace('}','').split(' ')) if s.isupper() or ' ' in s or '-' in s or 1 else s
name=lambda p:{k:v for k,v in re.findall(r'\[(\w+)\]\s*=\s*_\("([^"]*)"\)',rd(p))}
sn,mn,an=name('src/data/text/species_names.h'),name('src/data/text/move_names.h'),name('src/data/text/abilities.h')
nat={}
body=re.search(r'sSpeciesToNationalPokedexNum\[.*?\{(.*?)\};',rd('src/pokemon.c'),re.S).group(1)
order=re.search(r'enum\s*\{(.*?)\}',rd('include/constants/pokedex.h'),re.S).group(1);num={n:i for i,n in enumerate(re.findall(r'(NATIONAL_DEX_\w+)',order))}
for n in re.findall(r'SPECIES_TO_NATIONAL\((\w+)\)',body):nat['SPECIES_'+n]=num['NATIONAL_DEX_'+n]
evo={}
t=rd('src/data/pokemon/evolution.h')
for k,b in re.findall(r'\[(SPECIES_\w+)\]\s*=\s*\{(\{.*?\})\}',t,re.S):
    evo[k]=[[EV[a],IT.get(p) if p.startswith('ITEM_') else int(p),SP[c]] for a,p,c in re.findall(r'\{(EVO_\w+),\s*(\w+),\s*(SPECIES_\w+)\}',b)]
L={k:[[int(a),MV[m]] for a,m in re.findall(r'LEVEL_UP_MOVE\(\s*(\d+),\s*(MOVE_\w+)\)',b)] for k,b in re.findall(r'(s\w+LevelUpLearnset)\[\]\s*=\s*\{(.*?)\};',rd('src/data/pokemon/level_up_learnsets.h'),re.S)}
lp=dict(re.findall(r'\[(SPECIES_\w+)\]\s*=\s*(s\w+)',rd('src/data/pokemon/level_up_learnset_pointers.h')))
sp=[0]*412
for k,b in re.findall(r'\n    \[(SPECIES_\w+)\]\s*=\n\s*\{(.*?)\n    \}',rd('src/data/pokemon/species_info.h'),re.S):
    g=lambda f:re.search(r'\.'+f+r'\s*=\s*([^\n]+?),?\n',b).group(1)
    i=SP[k]
    if k not in nat or not nat[k] or nat[k]>386:continue
    ge=g('genderRatio');ge=255 if 'GENDERLESS' in ge else 254 if 'MON_FEMALE' in ge else 0 if 'MON_MALE' in ge else min(254,int(float(re.search(r'[\d.]+',ge).group())*255/100))
    lis=lambda f,D:[D[x] for x in re.findall(r'\w+',g(f))]
    sp[i]=[nm(sn[k]),nat[k],lis('types',TY),[int(g(x)) for x in('baseHP','baseAttack','baseDefense','baseSpeed','baseSpAttack','baseSpDefense')],lis('abilities',AB),ge,GR[g('growthRate')],evo.get(k,[]),[x for p in L[lp[k]] for x in p]]
mv=[0]*(max(MV[k] for k in mn)+1)
for k,b in re.findall(r'\[(MOVE_\w+)\]\s*=\s*\{(.*?)\n    \}',rd('src/data/battle_moves.h'),re.S):
    g=lambda f:re.search(r'\.'+f+r'\s*=\s*(\w+)',b).group(1)
    mv[MV[k]]=[nm(mn.get(k,'')),TY[g('type')],int(g('power')),int(g('accuracy')),int(g('pp'))]
it=['']*377
for k,n in re.findall(r'\[(ITEM_\w+)\]\s*=\s*\{\s*\.name = _\("([^"]*)"\)',rd('src/data/items.h')):
    if IT.get(k,999)<377:it[IT[k]]='' if '?' in n else nm(n)
ab=['']*78
for k,n in an.items():ab[AB[k]]=nm(n)
out=dict(sp=sp,mv=mv,it=it,ab=ab)
p=pathlib.Path(__file__).resolve().parent.parent/'app/src/main/assets/www/pokedados.json'
p.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(p.stat().st_size,sum(1 for x in sp if x),len(mv),sum(1 for x in it if x),sp[SP['SPECIES_KADABRA']],sp[SP['SPECIES_MUDKIP']],mv[60],ab[:3],TY)
