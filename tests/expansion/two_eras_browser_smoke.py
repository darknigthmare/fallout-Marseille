"""Région réelle et deux époques, dans Chromium avec les données installées :
frontière Marseille/Aubagne dans les deux sens, chargements répétés, annulation,
puis souvenir de 2077 (copie de partie, aucune écriture, retour exact).
Rendu logiciel, positions imposées : ce n'est pas un essai humain.
Prérequis : python3 tools/region_atlas.py install (et les paquets de la ville).
"""
from pathlib import Path
import argparse,json,os,shutil,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--html',type=Path,default=root/'index.html');p.add_argument('--output',type=Path,default=root/'verification/two-eras/browser')
p.add_argument('--chromium',default=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'));p.add_argument('--part',choices=['region','eras','all'],default='all');a=p.parse_args()
if not (root/'data/map_pack/region').is_dir() or not (root/'data/map_pack/city').is_dir():sys.exit('Données absentes : lancer python3 tools/region_atlas.py install et installer les paquets de la ville.')
a.output.mkdir(parents=True,exist_ok=True);marker='/* Keep the existing six-plate v0.30 simulation and its finite core ledger.';html=a.html.read_text();assert html.count(marker)==1
html=html.replace(marker,'''globalThis.__E104={run:s=>eval(s),go(lat,lon){settings.quality='low';const w=world?.v046?world:v046World(v046Region(lat,lon));return v046Ensure(lat,lon,w,!world?.v046,{v046Reposition:true});},
 near(lat,lon,R){const p=v015GeoProject(world.id,lat,lon),o={};for(const d of world.staticDraws)if((d.geoLayer==='building'||d.geoLayer==='transportation')&&d.v046Bounds){const b=d.v046Bounds,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;if(Math.hypot(x-p[0],z-p[2])<R){const k=d.v046GeometryId;o[k]=(o[k]||0)+1;}}return o;}};
'''+marker)
checks=[];errors=[]
def check(label,ok):
 assert ok,label
 checks.append(label);print('PASS',label,flush=True)
WEST,EAST,MID=(43.2905,5.5500),(43.2925,5.5700),(43.2915,5.5600)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_context(viewport={'width':640,'height':360},service_workers='block').new_page();page.set_default_timeout(90000)
 page.on('pageerror',lambda e:(errors.append(str(e)),print('JS ERROR',e,flush=True)))
 def serve(r):
  u=r.request.url.split('localhost',1)[-1].split('?')[0];f=root/u.lstrip('/')
  if u=='/index.html':return r.fulfill(body=html,content_type='text/html')
  r.fulfill(body=f.read_bytes()) if u.startswith('/data/') and '..' not in u and f.is_file() else r.fulfill(status=404,body='')
 page.route('**/*',serve);page.goto('http://localhost/index.html?skipboot');page.wait_for_function('!!window.__MISTRAL_DEBUG?.v104Info')
 ev=lambda s:page.evaluate('s=>__E104.run(s)',s);go=lambda q:page.evaluate('q=>__E104.go(...q)',list(q));near=lambda:page.evaluate('q=>__E104.near(...q)',[*MID,260])
 page.evaluate('()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);}')
 if a.part!='eras':
  check('territoire ouest chargé',go(WEST) is True);west=near();check('territoire est chargé',go(EAST) is True);east=near()
  check('la frontière montre les mêmes identités dans les deux sens (%d)'%len(west),len(west)>50 and west==east);check('aucun doublon de part et d’autre',set(west.values())=={1})
  for _ in range(2):go(WEST);go(EAST)
  check('chargements répétés stables',near()==east)
  r=page.evaluate("async q=>{const first=__E104.go(...q[0]).catch(e=>String(e));const second=await __E104.go(...q[1]);return[await first,second];}",[[43.2140,5.5380],list(EAST)])
  check('un chargement annulé ne publie rien : '+str(r),r[1] is True and r[0] is not True and near()==east and ev("mode==='PLAYING'&&!V046.busy&&!V046.error"))
 if a.part!='region':
  go((43.29598,5.571187)) # avenue assez large pour stationner
  ev("globalThis.S0=state;globalThis.W0=world;state.player.hp=41;state.player.yaw=.7;__MISTRAL_DEBUG.v104Tick(0);0")
  wrecks={k[0]:k for k in ev('__MISTRAL_DEBUG.v104Info()')['parked']};check('épaves au présent (%d)'%len(wrecks),len(wrecks)>5)
  page.evaluate("()=>{__E104.run(\"v027Open('map','epoques');0\");}");page.locator('[data-p27="v104:go"]').click();page.wait_for_function('__MISTRAL_DEBUG.v104Info().past&&!__MISTRAL_DEBUG.v104Info().busy')
  raw=ev('localStorage.getItem(SAVE_KEY)');check('la partie est sauvegardée avant d’entrer',raw and 'v104Memory' not in raw)
  ev("for(let i=0;i<200;i++)updateEnemies(.1);updateSelectedInteractable();0");i=ev('__MISTRAL_DEBUG.v104Info()')
  check('mêmes places qu’au présent, toutes occupées',all(any(k==w for k in i['parked']) for w in wrecks.values()) and len(i['parked'])>len(wrecks));check('circulation et passants (%d, %d)'%(len(i['traffic']),len(i['walkers'])),len(i['traffic'])>2 and len(i['walkers'])>5)
  check('ni adversaire, ni butin, ni danger',ev('world.enemies.length+world.loot.length+world.hazards.length+world.interactables.length')==0)
  check('rien ne blesse, rien ne tire',ev("(hurtPlayer(500,'essai'),v020Emit()===false&&state.player.hp===state.player.maxHp)"))
  check('aucune écriture depuis le souvenir',ev("(state.player.caps=99999,saveGame(true)===false&&v035Autosave('timer')===false&&localStorage.getItem(SAVE_KEY))")==raw)
  check('les anciens intérieurs restent fermés',ev("loadZone('aubagne')") is False and ev('world!==W0&&!!world.v046'))
  n=ev('__MISTRAL_DEBUG.v104Info().walkers[0][0]');check('un passant répond',ev("(talkToNPC(world.npcs.find(n=>n.v104).id),mode==='DIALOGUE')"));ev('closeDialogue();0');page.wait_for_timeout(200)
  page.evaluate("()=>{__E104.run(\"v027Open('map','epoques');0\");}");page.locator('[data-p27="v104:back"]').click();page.wait_for_function("!__MISTRAL_DEBUG.v104Info().past&&__E104.run(\"mode==='PLAYING'&&!V046.busy\")")
  check('la vraie partie revient telle quelle',ev("state===S0&&world===W0&&state.player.hp===41&&state.player.caps!==99999&&!state.v104Memory&&Math.abs(state.player.yaw-.7)<1e-6"));ev("__MISTRAL_DEBUG.v104Tick(.1);0")
  i=ev('__MISTRAL_DEBUG.v104Info()');check('épaves identiques au retour, plus de circulation',{k[0]:k for k in i['parked']}==wrecks and not i['traffic'] and not i['walkers'] and ev('world.npcs.every(n=>!n.v104)'))
  check('la sauvegarde refonctionne',ev('saveGame(true)') is True)
  page.evaluate('()=>__MISTRAL_DEBUG.v104Enter()');ev('state=migrateState(JSON.parse(localStorage.getItem(SAVE_KEY)));__MISTRAL_DEBUG.v104Tick(0);0');check('charger une partie clôt le souvenir',ev('__MISTRAL_DEBUG.v104Info().past===false&&V104_LOOK.wear===1&&saveGame(false)===true'))
 check('aucune erreur JavaScript',not errors);b.close()
(a.output/('BROWSER_SMOKE_'+a.part+'.json')).write_text(json.dumps({'checks':checks,'errors':errors,'renderer':'SwiftShader','human':False},ensure_ascii=False,indent=1)+'\n')
