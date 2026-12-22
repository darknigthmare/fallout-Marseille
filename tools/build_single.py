"""Build the audited legacy core + ordered v0.18 modules into the offline game."""
from pathlib import Path
import argparse
import hashlib
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true", help="Fail without writing when the shipped game or worker cache is stale")
args = parser.parse_args()
root=Path(__file__).resolve().parents[1]
src=root/'src'
js=(src/'core-v017.js').read_text(encoding='utf-8')
js=js.replace("VERSION = '0.17.0'", "VERSION = '0.50.0'").replace("VERSION='0.17.0'", "VERSION='0.50.0'")
js=js.replace("const LEGACY_SAVE_KEYS = [", "const LEGACY_SAVE_KEYS = ['fallout_mistral_save_v049','fallout_mistral_save_v048','fallout_mistral_save_v047','fallout_mistral_save_v046','fallout_mistral_save_v045','fallout_mistral_save_v044','fallout_mistral_save_v043','fallout_mistral_save_v042','fallout_mistral_save_v041','fallout_mistral_save_v040','fallout_mistral_save_v038','fallout_mistral_save_v037','fallout_mistral_save_v036','fallout_mistral_save_v035','fallout_mistral_save_v030','fallout_mistral_save_v029','fallout_mistral_save_v028','fallout_mistral_save_v027','fallout_mistral_save_v026','fallout_mistral_save_v025','fallout_mistral_save_v024','fallout_mistral_save_v023','fallout_mistral_save_v022','fallout_mistral_save_v021','fallout_mistral_save_v020','fallout_mistral_save_v019','fallout_mistral_save_v018',",1)
# Preserve options selected in the immediately preceding releases as well.
js=js.replace("const LEGACY_SETTINGS_KEYS = [", "const LEGACY_SETTINGS_KEYS = ['fallout_mistral_settings_v049','fallout_mistral_settings_v048','fallout_mistral_settings_v047','fallout_mistral_settings_v046','fallout_mistral_settings_v045','fallout_mistral_settings_v044','fallout_mistral_settings_v043','fallout_mistral_settings_v042','fallout_mistral_settings_v041','fallout_mistral_settings_v040','fallout_mistral_settings_v038','fallout_mistral_settings_v037','fallout_mistral_settings_v036','fallout_mistral_settings_v035','fallout_mistral_settings_v030','fallout_mistral_settings_v029','fallout_mistral_settings_v028','fallout_mistral_settings_v027','fallout_mistral_settings_v026','fallout_mistral_settings_v025','fallout_mistral_settings_v024','fallout_mistral_settings_v023','fallout_mistral_settings_v022','fallout_mistral_settings_v021','fallout_mistral_settings_v020','fallout_mistral_settings_v018',",1)
js=re.sub(r"const SAVE_KEY\s*=\s*'[^']+'", "const SAVE_KEY = 'fallout_mistral_save_v050'",js,count=1)
js=re.sub(r"const SETTINGS_KEY\s*=\s*'[^']+'", "const SETTINGS_KEY = 'fallout_mistral_settings_v050'",js,count=1)
# A delayed historical transition may not overwrite a newer forced load.
js=js.replace("if(zoneTransitioning)return;if(!isZoneUnlocked(id)","if(zoneTransitioning&&!opts.force)return;if(!isZoneUnlocked(id)",1)
js=js.replace("const perform=()=>{\n    world=buildWorld(id)","const perform=()=>{\n    if(transitionToken!==V018.transitionEpoch)return;world=buildWorld(id)",1)
js=js.replace("return}zoneTransitioning=true;const shelterLoad", "return}const transitionToken=V018.transitionEpoch=(V018.transitionEpoch||0)+1;zoneTransitioning=true;const shelterLoad",1)
# Startup completion must never replace a scene already entered.
js=js.replace("$('bootScreen').classList.remove('active');showMenu()", "$('bootScreen').classList.remove('active');if(!gameStarted)showMenu()")
# Shader distance must use exterior metre units, not the old miniaturised scale.
js=js.replace('uniform vec3 uCamera;', 'uniform vec3 uCamera; uniform float uFogNear; uniform float uFogFar;')
js=js.replace('smoothstep(65.0,220.0,d)', 'smoothstep(uFogNear,uFogFar,d)')
patches='\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'patches').glob('*.js'))) + '\n' + '\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v020').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v021').glob('*.js')))
patches=patches.replace("'fallout_mistral_sandbox_v018'", "'fallout_mistral_sandbox_v050'")
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v022').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v023').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v025').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v026').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v027').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v028').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v029').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v030').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v035').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v036').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v037').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v038').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v039').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v040').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v041').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v042').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v046').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v047').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v048').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v049').glob('*.js')))
patches+='\n'+'\n'.join(p.read_text(encoding='utf-8') for p in sorted((src/'v050').glob('*.js')))
# Perception hook in the historical AI. Preserve the rest of its attack/search logic.
old='if(d<detect&&hasSight){e.alerted=true;'
assert js.count(old)==1, 'Perception hook missing or ambiguous'
js=js.replace(old,'if(v029Observe(e,dt,d,hasSight,detect)){e.alerted=true;')
needle='\ninit();\n})();'
if needle not in js:raise RuntimeError('Entrée du programme introuvable')
js=js.replace(needle,'\n'+patches+'\ninit();\nv018AfterInit();\nv020AfterInit();\nv021AfterInit();\nv022AfterInit();\nv023AfterInit();\nv025AfterInit();\nv026AfterInit();\nv027AfterInit();\nv028AfterInit();\nv029AfterInit();\nv030AfterInit();\nv035AfterInit();\nv036AfterInit();\nv037AfterInit();\nv038AfterInit();\nv039AfterInit();\nv040AfterInit();\nv041AfterInit();\nv042AfterInit();\nv046AfterInit();\nv047AfterInit();\nv048AfterInit();\nv049AfterInit();\nv050AfterInit();\nif(typeof v050GeographyAfterInit===\'function\')v050GeographyAfterInit();\nif(typeof v050WastelandAfterInit===\'function\')v050WastelandAfterInit();\nif(typeof v050ControllerAfterInit===\'function\')v050ControllerAfterInit();\n})();')
js=js.replace("\nif(typeof v050WastelandAfterInit", "\nif(typeof v050SurfacesAfterInit==='function')v050SurfacesAfterInit();\nif(typeof v050RoofAfterInit==='function')v050RoofAfterInit();\nif(typeof v050SourceStatusAfterInit==='function')v050SourceStatusAfterInit();\nif(typeof v050WastelandAfterInit")
js=js.replace("\nif(typeof v050ControllerAfterInit==='function')v050ControllerAfterInit();", "\nif(typeof v050ControllerAfterInit==='function')v050ControllerAfterInit();\nif(typeof v051CityAfterInit==='function')v051CityAfterInit();\nif(typeof v051WaterAfterInit==='function')v051WaterAfterInit();\nif(typeof v050FacadesAfterInit==='function')v050FacadesAfterInit();\nif(typeof v050CityInteriorAfterInit==='function')v050CityInteriorAfterInit();\nif(typeof v052ArchitectureAfterInit==='function')v052ArchitectureAfterInit();\nif(typeof v051CityPanelAfterInit==='function')v051CityPanelAfterInit();\nif(typeof v053LoreAfterInit==='function')v053LoreAfterInit();\nif(typeof v053PowerArmorAfterInit==='function')v053PowerArmorAfterInit();\nif(typeof v053IconicAfterInit==='function')v053IconicAfterInit();\nif(typeof v053BestiaryAfterInit==='function')v053BestiaryAfterInit();\nif(typeof v054PreciseTerrainAfterInit==='function')v054PreciseTerrainAfterInit();\nif(typeof v054ChemsAfterInit==='function')v054ChemsAfterInit();\nif(typeof v055OrdnanceAfterInit==='function')v055OrdnanceAfterInit();")
js=js.replace("\nif(typeof v050CityInteriorAfterInit==='function')", "\nif(typeof v056LandmarksAfterInit==='function')v056LandmarksAfterInit();\nif(typeof v050CityInteriorAfterInit==='function')")
js=js.replace("\nif(typeof v055OrdnanceAfterInit==='function')v055OrdnanceAfterInit();", "\nif(typeof v055OrdnanceAfterInit==='function')v055OrdnanceAfterInit();\nif(typeof v056FirstPersonAfterInit==='function')v056FirstPersonAfterInit();\nif(typeof v056MinesAfterInit==='function')v056MinesAfterInit();\nif(typeof v056HudAfterInit==='function')v056HudAfterInit();\nif(typeof v057VendingAfterInit==='function')v057VendingAfterInit();")
js=js.replace("\nif(typeof v057VendingAfterInit==='function')v057VendingAfterInit();", "\nif(typeof v057VendingAfterInit==='function')v057VendingAfterInit();\nif(typeof v058HolotapesAfterInit==='function')v058HolotapesAfterInit();")
js=js.replace('const far=world?.geoMacro?8000:400','const far=world?.geoMacro?850:400').replace('world?.geoMacro?1200:65','world?.geoMacro?430:65').replace('world?.geoMacro?6500:280','world?.geoMacro?720:280')
js=js.replace("\nif(typeof v058HolotapesAfterInit==='function')v058HolotapesAfterInit();", "\nif(typeof v058HolotapesAfterInit==='function')v058HolotapesAfterInit();\nif(typeof v059AtmosphereAfterInit==='function')v059AtmosphereAfterInit();")
html=(src/'index.html').read_text(encoding='utf-8')
html=html.replace('v0.20','v0.21').replace('LES RELAIS DU QUOTIDIEN','LES ABSENTS DE LA RELÈVE')
html=html.replace('v0.17','v0.20').replace('v0.18','v0.20').replace('LE TERRITOIRE CADASTRAL','LES RELAIS DU QUOTIDIEN').replace('LES FONDATIONS VÉRIFIABLES','LES RELAIS DU QUOTIDIEN').replace(',maximum-scale=1,user-scalable=no','')
html=html.replace('v0.21','v0.22').replace('LES ABSENTS DE LA RELÈVE','UNE PLACE AU RETOUR')
html=html.replace('v0.22','v0.23').replace('UNE PLACE AU RETOUR','LE DROIT DE CHOISIR')
html=html.replace('v0.23','v0.24').replace('LE DROIT DE CHOISIR','VERROUILLAGE DU CORPS')
css=(src/'styles.css').read_text(encoding='utf-8')+'\n'+(src/'v020/style.css').read_text(encoding='utf-8')+'\n'+(src/'v021/style.css').read_text(encoding='utf-8')+'\n'+(src/'v022/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v023/style.css').read_text(encoding='utf-8')+'\n'+(src/'v025/style.css').read_text(encoding='utf-8')
html=html.replace('v0.24','v0.25').replace('VERROUILLAGE DU CORPS','LA CIBLE DANS LE MONDE')
css+='\n'+(src/'v026/style.css').read_text(encoding='utf-8')
html=html.replace('v0.25','v0.26').replace('LA CIBLE DANS LE MONDE','LES RÉSERVES OUBLIÉES')
css+='\n'+(src/'v027/style.css').read_text(encoding='utf-8')
html=html.replace('v0.26','v0.27').replace('LES RÉSERVES OUBLIÉES','LE TERMINAL AU POIGNET')
css+='\n'+(src/'v028/style.css').read_text(encoding='utf-8')
html=html.replace('v0.27','v0.28').replace('LE TERMINAL AU POIGNET','TENIR DEBOUT')
css+='\n'+(src/'v029/style.css').read_text(encoding='utf-8')
html=html.replace('v0.28','v0.29').replace('TENIR DEBOUT','LES PORTES ONT DES OREILLES')
css+='\n'+(src/'v030/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v035/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v036/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v037/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v038/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v039/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v040/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v041/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v042/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v046/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v047/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v048/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v049/style.css').read_text(encoding='utf-8')
css+='\n'+(src/'v050/style.css').read_text(encoding='utf-8')
html=html.replace('v0.29','v0.30').replace('LES PORTES ONT DES OREILLES','SOUS LA CUIRASSE')
html=html.replace('v0.30','v0.35').replace('SOUS LA CUIRASSE','RELÈVE COMPLÈTE')
html=html.replace('v0.35','v0.36').replace('RELÈVE COMPLÈTE','TERRITOIRE RÉEL')
html=html.replace('v0.36','v0.37').replace('TERRITOIRE RÉEL','TERRITOIRE PERSISTANT')
html=html.replace('v0.37','v0.38').replace('TERRITOIRE PERSISTANT','CADASTRE COMPLET')
html=html.replace('v0.38','v0.39').replace('CADASTRE COMPLET','RELIEF OFFICIEL')
html=html.replace('v0.39','v0.40').replace('RELIEF OFFICIEL','CORRIDORS CONTINUS')
html=html.replace('v0.40','v0.41').replace('CORRIDORS CONTINUS','TERRITOIRE LOCAL')
html=html.replace('v0.41','v0.42').replace('TERRITOIRE LOCAL','COUCHE FALLOUT')
html=re.sub(r'\s*<link rel="stylesheet" href="styles\.css"\s*/?>',lambda m:'\n<style>\n'+css+'\n</style>',html)
html=html.replace('<script src="game.js"></script>','<script>\n'+js.replace('</script>','<\\/script>')+'\n</script>')
html=re.sub(r'<title>.*?</title>', '<title>Fallout : Mistral — v0.50 · Les routes retrouvées</title>', html)
# The playable files and offline cache must describe the same source revision.
# A content-derived cache name also updates already-installed cache-first shells.
worker_path = root / 'sw.js'
worker = worker_path.read_text(encoding='utf-8')
build_id = hashlib.sha256(html.encode('utf-8')).hexdigest()[:16]
worker, replaced = re.subn(r"(?m)^const CACHE='fallout-mistral-[^']+';$",
                           "const CACHE='fallout-mistral-v050-" + build_id + "';", worker, count=1)
if replaced != 1:
    raise RuntimeError('Service worker cache declaration missing or ambiguous')
out = root / 'JOUER_FALLOUT_MISTRAL_v0.50.html'
artifacts = [(src / 'game.js', js), (out, html), (root / 'index.html', html), (worker_path, worker)]
if args.check:
    stale = [str(path.relative_to(root)) for path, content in artifacts
             if not path.is_file() or path.read_bytes() != content.encode('utf-8')]
    if stale:
        print('Stale build artifacts: ' + ', '.join(stale))
        print('Run python3 tools/build_single.py and commit the regenerated files.')
        raise SystemExit(1)
    print('Build artifacts and service worker cache match the current sources.')
else:
    for path, content in artifacts:
        path.write_bytes(content.encode('utf-8'))
    print(out, out.stat().st_size, 'cache=' + build_id)

