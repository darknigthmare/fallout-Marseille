#!/usr/bin/env python3
"""Smoke navigateur : les sept réseaux de la guerre des infrastructures, de l'accueil au bilan.

Page de production, actions scriptées : ni partie humaine, ni mesure GPU.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

NETS = {'eau': ('huveaune', 0), 'sante': ('longchamp', 1), 'transport': ('saintcharles', 2), 'energie': ('lapenne', 2),
        'communication': ('garlaban', 0), 'approvisionnement': ('ciotatport', 1), 'identite': ('panier', 2)}
PICK = ['Confier le réseau : ', 'Confier le réseau : ', 'Imposer une règle commune']


def main():
    checks, errors, html = [], [], (ROOT / 'index.html').read_text()

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:700]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                   if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
        page.goto('http://mistral.test/index.html?skipboot')
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v100Info', timeout=60000)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);}")
        debug = lambda name, *a: page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(a)])
        info = lambda: debug('v100Info')
        click = lambda text, k=0: page.evaluate("([t,k])=>{const b=[...document.querySelectorAll('#dialogueChoices button')].filter(b=>b.textContent.includes(t)&&!b.disabled)[k];b?.click();return !!b;}", [text, k])
        kill = lambda: page.evaluate("()=>{for(const e of __MISTRAL_DEBUG.v100Info().foes)if(e.alive)__MISTRAL_DEBUG.b27Damage(e.id,99999);}")
        stand = lambda x, z: page.evaluate("([x,z])=>{const p=__MISTRAL_DEBUG.getState().player;p.hp=p.maxHp;return __MISTRAL_DEBUG.v018CaptureAt([x,__MISTRAL_DEBUG.v100Info().pos[1]+1.7,z],0,0);}", [x, z])
        for net, (zone, choice) in NETS.items():
            debug('v018LoadInstance', zone)
            i = info()
            check(f'{net} : installation posée avec ses deux prétendants', i['net'] == net and len(i['npcs']) == 2 and i['stage'] == 'new', i)
            debug('v100Talk', net + ':0')
            click('Je remets la machine')
            click('Partir')
            seen = []
            for _ in range(3):
                i = info()
                seen.append(i['op'])
                if i['op'] == 'parts':
                    check(f'{net} : trois pièces posées', i['parts'] == 3, i)
                    for k in range(3):
                        debug('v100Use', f'part:{net}:{k}')
                    debug('v100Use', 'node:' + net)
                elif i['op'] == 'dials':
                    for a in range(27):
                        for wheel, n in enumerate((a % 3, a // 3 % 3, a // 9)):
                            for _t in range(n):
                                if info()['op'] == 'dials' and len(seen) == info()['ledger']['nets'][net]['step'] + 1:
                                    debug('v100Use', f'dial:{net}:{wheel}')
                        if info()['ledger']['nets'][net]['step'] >= len(seen):
                            break
                elif i['op'] == 'hunt':
                    check(f'{net} : adversaires présents', any(e['alive'] for e in i['foes']), i['foes'])
                    kill()
                elif i['op'] == 'hold':
                    stand(i['pos'][0], i['pos'][2] + 3)
                    debug('v100Use', 'node:' + net)
                    click('Lancer la machine')
                    debug('v100Tick', 3)
                    first = info()
                    if net == 'eau':
                        stand(i['pos'][0], i['pos'][2] + 30)
                        debug('v100Tick', 60)
                        check('s’éloigner suspend l’essai', info()['hold'] and info()['hold']['t'] < 5, info()['hold'])
                        stand(i['pos'][0], i['pos'][2] + 3)
                    debug('v100Tick', 24)
                    second = info()
                    check(f'{net} : deux vagues', first['hold'] and first['hold']['wave'] == 0 and second['hold']['wave'] == 1 and len(second['foes']) > len(first['foes']), [first['hold'], second['hold']])
                    debug('v100Tick', 30)
                    check(f'{net} : l’essai ne se termine pas avec des assaillants', info()['stage'] == 'open')
                    kill()
                    debug('v100Tick', .1)
            i = info()
            check(f'{net} : trois interventions, réseau en marche', i['stage'] == 'choice' and len(set(seen)) == 3, [seen, i['ledger']['nets'][net]])
            if choice == 2:
                debug('v100Use', 'node:' + net)
                click(PICK[2])
                check(f'{net} : règle commune refusée sans avoir écouté', info()['stage'] == 'choice')
                click('Réfléchir')
                for side in '01':
                    debug('v100Talk', f'{net}:{side}')
                    click('que céderiez-vous')
                    click('Partir')
            debug('v100Use', 'node:' + net)
            click(PICK[choice], choice if choice < 2 else 0)
            check(f'{net} : attribution enregistrée', info()['ledger']['nets'][net]['choice'] == choice, info()['ledger']['nets'][net])
            click('Regarder')
            day = debug('v100Use', 'node:' + net) and info()['ledger']['nets'][net]['day']
            check(f'{net} : part du jour retirée une seule fois', day is not None and day >= 0, day)
            debug('v100Use', 'node:' + net)
            click('Partir')
        before = info()['ledger']
        check('les sept réseaux sont attribués', all(n['choice'] is not None for n in before['nets'].values()))
        debug('b30SaveReload')
        check('campagne relue à l’identique après rechargement', info()['ledger'] == before)
        debug('v018LoadInstance', 'huveaune')
        check('au retour, aucun assaillant ne revient', not any(e['alive'] for e in info()['foes']), info()['foes'])
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
