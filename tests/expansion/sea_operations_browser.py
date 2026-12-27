#!/usr/bin/env python3
"""Smoke navigateur : les quatre sorties en mer, barrées au clavier par un pilote automatique.
La météo est imposée : beau temps, puis mistral pendant l’escorte. Une météo tirée au sort changerait le trajet.
Coque et carburant sont remis à neuf entre deux trajets : ce test ne juge pas l'équilibrage.
Les ennemis du large sont écartés à partir de la remorque : leurs attaques, tirées au sort, arrêtent le bateau."""
from pathlib import Path
import math
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

# Un pas de barre : touche avant (et Maj), correction du cap, 0,1 s de simulation réelle.
HELM = """([to,near,limit,fast,follow])=>{const d=__MISTRAL_DEBUG,go=(c,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true}));
let path=null,n=0,top=0,i=d.v102Info();const op=i.op,stop=()=>['KeyW','ShiftLeft','KeyA','KeyD','KeyS'].forEach(c=>go(c,false));
for(;n<limit;n++){i=d.v102Info();if(i.op!==op)break;const goal=follow?i.target:to,p=i.pos;if(!goal)break;if(Math.hypot(goal[0]-p[0],goal[2]-p[2])<near&&!follow)break;if(!path||follow&&n%10===0){path=d.v102Route(goal)||[goal];path.push(goal);path.shift();}
while(path.length>1&&Math.hypot(path[0][0]-p[0],path[0][2]-p[2])<4)path.shift();const q=path[0]||goal,a=Math.atan2(q[0]-p[0],-(q[2]-p[2]))-i.yaw,e=Math.atan2(Math.sin(a),Math.cos(a));go('KeyW',Math.abs(e)<1.2||i.vehicle.speed<.6);go('ShiftLeft',!!fast&&Math.abs(e)<.5);go('KeyA',e<-.08);go('KeyD',e>.08);d.setVehicle({hull:100,fuel:100});d.v102Boat(.1);top=Math.max(top,d.v102Info().vehicle.speed);}
stop();return{n,top,info:d.v102Info()};}"""
WAIT = "([n,stop])=>{const d=__MISTRAL_DEBUG,op=d.v102Info().op;let k=0;for(;k<n;k++){d.setVehicle({hull:100,fuel:100});if(stop)d.setVehicle({speed:0});d.v102Boat(.1);const i=d.v102Info();if(i.op!==op)break;}return{k,info:d.v102Info()};}"


def main():
    checks, errors, html = [], [], (ROOT / 'index.html').read_text()

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_context(viewport={'width': 320, 'height': 180}, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                   if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
        page.goto('http://mistral.test/index.html?skipboot')
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v102Info', timeout=60000)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);d.v018LoadInstance('mer');}")
        info = lambda: page.evaluate('()=>__MISTRAL_DEBUG.v102Info()')
        helm = lambda to, near=6, limit=1500, fast=True, follow=False: page.evaluate(HELM, [to, near, limit, fast, follow])
        text = lambda: page.evaluate("()=>document.getElementById('dialogueLine')?.textContent||''")

        def choose(label):
            page.evaluate("t=>{const b=[...document.querySelectorAll('#dialogueChoices button')].find(b=>b.textContent.includes(t));if(!b)throw Error('option absente : '+t+' / '+[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent).join(' | '));b.click();}", label)

        def departure(op):
            page.evaluate('()=>__MISTRAL_DEBUG.v102Relay()')
            choose('Prendre la sortie')
            choose('Reprendre la barre')
            check(f'{op} : sortie prise au relais', info()['op'] == op, info()['op'])

        weather = lambda kind: page.evaluate('k=>__MISTRAL_DEBUG.b30Weather(k)', kind)
        weather('clear')
        first = info()
        scene = first['scene']
        check('relais, route, mines et colis posés dans l’eau libre', scene and len(scene['mines']) == 3 and len(scene['drops']) == 3)
        check('les bouées ne forment plus une forêt', 10 < first['buoys'] < 80, first['buoys'])
        check('au départ, seule la vedette est à quai', first['fleet'] == {'sail': [], 'moored': ['vedette'], 'chaland': False}, first['fleet'])

        departure('remorque')
        slow = helm(scene['adrift'], 7, 120, fast=False)
        run = helm(scene['adrift'], 7)
        check('pleins gaz : nettement plus vite que la croisière', run['top'] > 5 and slow['top'] < 2.5, [slow['top'], run['top']])
        # Une morsure stoppe la vedette et détend le bout : la suite se mesure sans ennemis.
        page.evaluate('()=>__MISTRAL_DEBUG.v021MuteEnemies()')
        page.evaluate('()=>__MISTRAL_DEBUG.v102Use()')
        snap = helm(scene['relay'], 14, 120)
        check('à pleins gaz, la remorque casse', not snap['info']['run']['rope'], snap['info']['run'])
        helm(snap['info']['run']['boat'], 7)
        page.evaluate('()=>__MISTRAL_DEBUG.v102Use()')
        towed = helm(scene['relay'], 1, 1600, fast=False)
        check('à allure modérée, le pointu arrive au relais', towed['info']['ledger']['done'] == 1, towed)
        choose('Reprendre la barre')

        departure('colis')
        for k in range(3):
            to = info()['target']
            helm(to, 4.4)
            got = page.evaluate(WAIT, [12, True])['info']['ledger']
            check(f'colis {k + 1} hissé', got['done'] == 2 or len(got['got']) == k + 1, got)
        choose('Reprendre la barre')

        departure('chaland')
        weather('mistral')
        helm(scene['lane'][0], 8)
        page.evaluate('()=>__MISTRAL_DEBUG.v102Use()')
        for k, mine in enumerate(scene['mines']):
            helm(mine, 7)
            got = page.evaluate(WAIT, [45, True])['info']
            check(f'mine {k + 1} désamorcée à l’arrêt', len(got['ledger']['got']) == k + 1, got['ledger'])
            if k == 0:
                page.evaluate("()=>{const s=JSON.parse(__MISTRAL_DEBUG.b30SaveReload()?'1':'0');if(!s)throw Error('sauvegarde');__MISTRAL_DEBUG.v018LoadInstance('mer');}")
                weather('mistral')
                again = info()
                check('sauvegarde relue : la mine reste désamorcée', again['ledger']['got'] == [0] and again['op'] == 'chaland', again['ledger'])
                helm(mine, 7)
            page.evaluate(WAIT, [140, True])
        last = info()
        if last['op'] == 'chaland':
            helm(scene['lane'][-1], 16)
            last = page.evaluate(WAIT, [500, True])['info']
        check('le chaland arrive sous la balise', last['ledger']['done'] == 3, last)
        choose('Reprendre la barre')

        check('l’escorte s’est faite par mistral', page.evaluate('()=>!!__MISTRAL_DEBUG.b30Info().wind'))
        weather('clear')
        departure('peage')
        chase = helm(None, 0, 2400, follow=True)
        check('le péage flottant est rattrapé et arrêté', chase['info']['ledger']['done'] == 4, chase)
        choose('Changez de métier')
        check('le percepteur est recruté', info()['ledger']['fate'] == 'recrue')
        choose('Reprendre la barre')

        page.evaluate('()=>__MISTRAL_DEBUG.v102Relay()')
        locked = page.evaluate("()=>[...document.querySelectorAll('#dialogueChoices button')].find(b=>b.textContent.includes('pavillon commun'))?.classList.contains('locked')")
        check('pavillon commun fermé avant d’avoir écouté', locked is True, locked)
        for who in ('Achille', 'Colombe'):
            choose(who)
            choose('que céderiez-vous')
            choose('Revenir au relais')
        choose('pavillon commun')
        check('le texte annonce la patrouille commune', 'patrouillent ensemble' in text(), text())
        choose('Regarder le pavillon')
        end = page.evaluate(WAIT, [1, True])['info']
        check('les trois bateaux naviguent vraiment', sorted(end['fleet']['sail']) == ['peage', 'pointu', 'vedette'] and end['fleet']['chaland'], end['fleet'])
        boats = "()=>{__MISTRAL_DEBUG.v102Draw();return __MISTRAL_DEBUG.v102Info().scene.boats;}"
        before = page.evaluate(boats)
        page.evaluate(WAIT, [30, True])
        after = page.evaluate(boats)
        check('et ils avancent', all(math.dist(before[k], after[k]) > 1 for k in ('peage', 'pointu', 'vedette')), [before, after])
        page.evaluate('()=>__MISTRAL_DEBUG.v102Relay()')
        page.evaluate('()=>__MISTRAL_DEBUG.setVehicle({hull:20,fuel:10})')
        choose('Plein et réparation')
        v = info()['vehicle']
        check('plein et coque du jour', v['fuel'] == v['maxFuel'] and v['hull'] == v['maxHull'], v)
        page.evaluate('()=>__MISTRAL_DEBUG.b30SaveReload()')
        check('sauvegarde relue : pavillon conservé', info()['ledger']['flag'] == 2, info()['ledger'])
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    raise SystemExit(main())
