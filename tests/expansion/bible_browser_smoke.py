"""Smoke navigateur des modules 26–30 (bible). Requiert Playwright et Chromium.
Le HTML livré est exécuté tel quel : aucune fonction du jeu n'est remplacée.
Limites : positions et dates scriptées par l'API de débogage, stockage isolé en
mémoire, rendu logiciel. Ce n'est ni un test humain ni une preuve d'équilibrage.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, hashlib, json, shutil, subprocess
root=Path(__file__).resolve().parents[2]
a=argparse.ArgumentParser(description=__doc__);a.add_argument('--html',type=Path,default=root/'index.html');a.add_argument('--output',type=Path,default=root/'verification/bible');a.add_argument('--chromium',default=shutil.which('chromium'));a=a.parse_args()
out=a.output;out.mkdir(parents=True,exist_ok=True);html=a.html.read_text(encoding='utf-8');sha=hashlib.sha256(a.html.read_bytes()).hexdigest()
models=json.loads(subprocess.check_output(['node','-e',"const d='./src/v050/',r=f=>require(d+f);console.log(JSON.stringify({Q:r('29_bible_quests.js').QUESTS,P:r('28_bible_companions.js').PEOPLE,L:r('27_bible_bestiary.js').LAIRS,S:r('27_bible_bestiary.js').SPECIES,G:Object.keys(r('30_bible_life.js').DUELS)}))"],cwd=root,text=True))
Q,P,LAIRS,SP=models['Q'],models['P'],models['L'],models['S']
shim="""<script>const qaStore=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>qaStore.get(k)??null,setItem:(k,v)=>qaStore.set(k,String(v)),removeItem:k=>qaStore.delete(k),clear:()=>qaStore.clear()},configurable:true});</script>"""
checks,errors,captures=[],[],[]
def check(name,ok,detail=None):
 assert ok,(name,detail);checks.append(name)
with sync_playwright() as pw:
 b=pw.chromium.launch(**({'executable_path':a.chromium} if a.chromium else {}),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':640});p.set_default_timeout(60000);p.on('pageerror',lambda e:errors.append(str(e.stack or e)[:500]))
 p.set_content(shim+html,wait_until='load');p.wait_for_function('!!window.__MISTRAL_DEBUG?.b30Info')
 d=lambda n,*x:p.evaluate('([n,x])=>__MISTRAL_DEBUG[n](...x)',[n,list(x)])
 S=lambda path:p.evaluate("path=>path.split('.').reduce((o,k)=>o?.[k],__MISTRAL_DEBUG.getState())??null",path)
 click=lambda i:p.evaluate("i=>{const b=document.querySelectorAll('#dialogueChoices button'),t=b[i<0?b.length+i:i];t?.click();return !!t}",i)
 shown=lambda:p.evaluate("!document.getElementById('dialogue').classList.contains('hidden')");line=lambda:p.evaluate("document.getElementById('dialogueLine').textContent")
 zone=lambda z:d('v018LoadInstance',z)
 def tick(n,dt=.05):p.evaluate('([n,dt])=>{for(let i=0;i<n;i++)__MISTRAL_DEBUG.v020Tick(dt,true)}',[n,dt])
 def shot(name,pos,yaw=0,pitch=-.08):
  d('v018CaptureAt',pos,yaw,pitch);p.wait_for_timeout(300);p.screenshot(timeout=45_000,path=str(out/(name+'.png')),timeout=30000);captures.append(name+'.png')
 qa=lambda:[x for x in d('b27Info')['actors'] if '-qa-' in x['id']]
 d('startStory');p.wait_for_function('__MISTRAL_DEBUG.getState().v035.prologue.titleSeen && document.getElementById("v35pTitle").classList.contains("hidden")')
 d('v047Control',{'auto':False});d('setRenderPaused',True)

 # --- 26 : lancers et tirs réels
 d('b26Give',{'b26Boule13':1,'b26Boule':8,'b26TricolorBomb':1,'b26Tricolor':3,'b26JackSeeker':1,'b26Jack':3,'b26Drum':1,'b26VoltFork':1,'cells':60,'b26Radolive':2,'b26Ceramic':1})
 for w,sp in [('b26Boule13','radscorpionGarrigue'),('b26TricolorBomb','fourmiCiment'),('b26JackSeeker','porteuseChaux')]:
  zone('aubagne');d('v018CaptureAt',[0,1.65,85],0,-.12);d('v020Equip',w);p.keyboard.press('r');tick(90);d('b27Spawn',sp,[0,0,79]);before=qa()[-1]['health'];d('v018CaptureAt',[0,1.65,85],0,-.12)
  check(w+' : lancer accepté',d('b26Fire'));tick(60);last=d('b26Info')['last'];check(w+' : trajectoire terminée',last and last['weapon']==w,last)
  if w=='b26Boule13':check('la boule touche et blesse',qa()[-1]['health']<before,qa())
 check('le cochonnet reste au sol, récupérable',any(g['kind']=='jack' for g in d('b26Info')['ground']),d('b26Info')['ground'])
 check('un vivre se consomme',d('b26Use','b26Radolive') and S('inventory.b26Radolive')==1)

 # --- 27 : repaires, neutralité, traits
 missing=[]
 for z,ids in LAIRS.items():
  zone(z);have={x['id'] for x in d('b27Info')['actors']};missing+=[z+':'+s for s in ids if f'b27-{z}-{s}' not in have]
 check('chaque repaire est habité',not missing,missing)
 for k,ids in {'cigales-et-oiseaux':['cigaleCable','bisetPlomb','coqAlarme','crisseuse'],'garrigue':['radscorpionGarrigue','manteRestanques','processionnaire','chevreFalaises'],'littoral':['bernardCiterne','meduseBatterie','rascasseRouge','oursinGrenade'],'vegetaux':['laurierRouge','lavandeNarcotique','vigneSanguine','figuiereVorace'],'goules':['piquetMort','giletFume','vacancier','supporterCendre'],'automates':['mairieAdjoint','facteurAuto','cantinier','radarAuto']}.items():
  zone('garlaban')
  for i,s in enumerate(ids):d('b27Spawn',s,[-2.1+i*1.3,0,80.2])
  shot(k,[0,1.65,84.4],0,-.12)
 zone('garlaban');d('v018CaptureAt',[0,1.65,84],0,0)
 d('b27Spawn','percepteur',[2,0,80]);x=qa()[-1];tick(30);check('un agent de service reste neutre',qa()[-1]['peace'] and not qa()[-1]['alerted']);d('b27Talk',x['id']);check('la procédure s’ouvre',shown());click(-1)
 check('l’attaque rompt la neutralité',d('b27Damage',x['id'],5)['peace'] is False)
 zone('garlaban');d('v018CaptureAt',[0,1.65,84],0,0);d('b27Spawn','nympheForeuse',[0,0,81]);check('la nymphe attend sous terre',qa()[-1]['hidden']);tick(3);check('elle surgit à l’approche',not qa()[-1]['hidden'])
 zone('garlaban');d('v018CaptureAt',[0,1.65,84],0,0);caps=S('player.caps');d('b27Spawn','bisetPlomb',[0,0,82.6]);x=qa()[-1]
 for _ in range(30):
  tick(10)
  if S('b27.stolen.'+x['id']):break
 stolen=S('b27.stolen.'+x['id']);check('le biset vole des capsules',stolen and S('player.caps')<caps,stolen);kept=S('player.caps');d('b27Damage',x['id'],999);check('sa mort les restitue',S('player.caps')==kept+stolen['n'])

 # --- 28–29 : toutes les pièces, tous les recrutements, tous les dossiers
 for q in Q:d('b29Open',q)
 for c in P:d('b28Step',c,'ask')
 for z in sorted({e['zone'] for q in Q.values() for e in q['evidence']}|{c['need']['zone'] for c in P.values()}):
  zone(z)
  for e in d('b29Info')['evidence']:
   q,k=e['id'].rsplit(':',1);d('b29Find',q,int(k));click(0)
  for e in d('b28Info')['needs']:d('b28Find',e['id'].split(':')[1]);click(0)
 check('toutes les pièces de quête se trouvent',all(len(S('b29.quests.'+q+'.found'))==len(Q[q]['evidence']) for q in Q))
 check('tous les compagnons ont leur pièce',all(S('b28.people.'+c+'.stage')=='ready' for c in P))
 d('b26Give',{'food':20,'cloth':20,'water':20,'circuitry':12,'antibiotics':3,'leather':4,'clay':10})
 for z in sorted({q['zone'] for q in Q.values()}|{c['home'] for c in P.values()}):
  zone(z)
  for q in [q for q in Q if Q[q]['zone']==z]:
   i=next(i for i,o in enumerate(Q[q]['solutions']) if not o.get('stat'));check('quête '+q+' : tranchée',d('b29Decide',q,i) and not d('b29Decide',q,1-i));check('quête '+q+' : installation posée',d('b29Info')['props'][q]['done'])
  for c in [c for c in P if P[c]['home']==z]:
   d('b28Talk',c);click(0);check('compagnon '+c+' : recruté',S('b28.people.'+c+'.stage')=='joined' and S('flags.'+c+'Recruited') is True);click(0);check('compagnon '+c+' : actif',S('player.activeCompanion')==c)
 zone('marseille');pr=d('b29Info')['props']['3615-survie']['pos'];shot('installation-3615',[pr[0],1.65+pr[1],pr[2]+3.2],0,-.12)
 zone('huveaune');pr=d('b29Info')['props']['boulangerie-lendemain']['pos'];shot('installation-boulangerie',[pr[0],1.65+pr[1],pr[2]+3.6],0,-.12)
 zone('gemenos');check('une installation survit au rechargement de zone',d('b29Info')['props']['tour-ruines']['done'])

 # --- 30 : jeux, terminal, santons, mistral, scooter
 for z in ['saintloup','ciotatport','lapenne','marseille','savonnerie','fontdemai','syndicat','aubagne','cassis','canebiere','gemenos','mugel','ceramiques']:
  zone(z);info=d('b30Info')
  for h in info['hosts']:
   d('b30Talk',h);check('hôte '+h+' : répond',shown() and len(line())>20)
   if h in models['G']:
    for _ in range(3):click(0)
    check('jeu '+h+' : trois manches et un verdict','/3.' in line(),line())
   elif h=='belote':
    n=0
    while ' à ' not in line() and n<8:click(0);n+=1
    check('belote : cinq plis joués',S('b30.played.belote') is not None)
   while shown():click(-1)
 zone('mugel');check('pétanque : les cinq modes se jouent',all(d('b30Throw',m,0,g)<=16 for m,g in [('classique',78),('magnetique',78),('siege',92),('explosive',63),('civique',78)]));check('le mode civique ouvre un droit d’eau',S('b30.right')==3)
 zone('marseille');d('b30Use','b30-minitel');check('le 3615 est gratuit après la quête','GRATUITE' in line());click(3);check('RATION délivre un cube par jour','CUBE 72' in line());click(-1)
 zone('ceramiques');d('b30Talk','santons');click(0);check('un santon se grave avec trois témoins','Code M-' in line(),line());click(-1);check('le santon est conservé',len(S('b30.santons'))==1)
 zone('garlaban');d('b30Weather','mistral');check('le mistral souffle',d('b30Info')['wind']==[4.2,0,6]);c=S('ammo.cells') or 0;d('b30Use','b30-turbine');click(0);check('la turbine charge plus par mistral',S('ammo.cells')==c+10)
 d('v018CaptureAt',[0,1.65,84],0,-.05);tick(8);drift=[]
 for t in ('clear','mistral'):
  d('b30Weather',t);d('v018CaptureAt',[0,1.65,84],0,.05);d('v020Equip','b26Boule13');p.keyboard.press('r');tick(90);d('v018CaptureAt',[0,1.65,84],0,.05);d('b26Fire');tick(70);drift.append(d('b26Info')['last']['pos'][0])
 check('le vent dévie la boule',drift[1]>drift[0]+.2,drift)
 d('b30Weather','clear');zone('marseille');v=next(i for i in d('b30Info')['items'] if i['id']=='b30-v:scooter')['pos'];shot('scooter-et-quai',[v[0]+1.6,1.65,v[2]+3],-.45,-.18);d('b30Mount',True);check('le scooter roule',d('b30Info')['ride']==1);shot('guidon',[v[0],1.65,v[2]+2],0,-.3);check('tirer fait descendre',d('b26Fire') is False and d('b30Info')['ride']==0)
 radio=d('b30Info')['radio'];check('Radio Mistral lit l’état réel',' — ' in radio and len(radio)>60)

 # --- sauvegarde complète puis relecture par la migration réelle
 keys=['b26','b27','b28','b29','b30'];before={k:S(k) for k in keys};check('sauvegarde acceptée',d('b30SaveReload'));after={k:S(k) for k in keys};check('les cinq registres survivent à la relecture',before==after,[k for k in keys if before[k]!=after[k]])
 for sub in ['bestiaire','viepublique','materiel']:
  t=d('b30Panel',sub);check('panneau '+sub+' : rempli',len(t)>400)
 p.wait_for_timeout(200);p.screenshot(timeout=45_000,path=str(out/'pip-materiel.png'),timeout=30000);captures.append('pip-materiel.png')
 check('aucune erreur JavaScript',not errors,errors[:2]);version=b.version;b.close()
(out/'bible-smoke.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'errors':errors,'captures':captures,'html_sha256':sha,'browser':'Chromium '+version,'complete':True,'scope':'Modules 26–30 : navigateur réel, positions scriptées, stockage isolé, rendu logiciel ; pas un test humain.'},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'passed':len(checks),'errors':errors,'captures':captures}))
