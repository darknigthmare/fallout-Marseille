#!/usr/bin/env python3
"""Smoke navigateur : la Ceinture jouée deux fois, avec et sans la poignée rouge.
Le train avance par pas de simulation ; aucun avis sur le rythme ni sur l'équilibrage."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright


def main():
    checks, errors, html = [], [], (ROOT / 'index.html').read_text()

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:700]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

        def game():
            page = browser.new_context(viewport={'width': 320, 'height': 180}, service_workers='block').new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                       if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
            page.goto('http://mistral.test/index.html?skipboot')
            page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v103Info', timeout=60000)
            page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);d.setInventory({scrap:6,circuitry:2});d.v018LoadInstance('aubagnegare');}")
            return page

        def tools(page):
            info = lambda: page.evaluate('()=>__MISTRAL_DEBUG.v103Info()')
            tick = lambda n: page.evaluate('n=>__MISTRAL_DEBUG.v103Tick(.1,n)', n)

            def choose(label):
                page.evaluate("t=>{const b=[...document.querySelectorAll('#dialogueChoices button')].find(b=>b.textContent.includes(t));if(!b)throw Error('option absente : '+t+' / '+[...document.querySelectorAll('#dialogueChoices button')].map(b=>b.textContent).join(' | '));b.click();}", label)

            def use(name):
                page.evaluate("id=>{const i=__MISTRAL_DEBUG.v103Info();if(!i.items.includes(id))throw Error(id+' absent : '+i.items);__MISTRAL_DEBUG.v103Use(id);}", name)

            def repair():
                for k, label in enumerate(('Dégager la voie', 'Remettre l’aiguille')):
                    use(f'v103:work:{k}')
                    choose(label)
                    choose('Descendre')
                tick(1)
                use('v103:train')
                choose('Réveiller l’autorail')
                choose('Descendre')

            def travel(target, brake=False):
                tick(1)
                use('v103:train')
                for _ in range(80):
                    tick(5)
                    i = info()
                    if brake and i['ride'] and i['ride']['can']:
                        page.evaluate('()=>__MISTRAL_DEBUG.v103E()')
                    if i['mode'] != 'PLAYING' or i['zone'] == target:
                        break
                    page.wait_for_timeout(10)
                return info()

            def land(target):
                page.wait_for_function('z=>{const i=__MISTRAL_DEBUG.v103Info();return i.zone===z&&i.mode==="PLAYING";}', arg=target, timeout=60000)
                tick(200)
                return info()
            return info, tick, choose, use, repair, travel, land

        # Première partie : on tire la poignée rouge.
        page = game()
        info, tick, choose, use, repair, travel, land = tools(page)
        i = info()
        check('gare : voie barrée, aiguille et rame à réparer', i['junk'] and i['items'][:2] == ['v103:work:0', 'v103:work:1'], i)
        check('trois personnes marchent sur la voie', sum(1 for n in i['npcs'] if 'amar' in n[0] and n[3] < -80) == 3, i['npcs'])
        walk = lambda *a: page.evaluate('a=>__MISTRAL_DEBUG.v103Walk(...a)', list(a))
        low, high, slab = walk(4, 6, 0, -.2, 100), walk(4, -5, .2, 0, 60, 5), walk(-13, 20, -.2, 0, 15)
        check('on passe sous la passerelle, et toujours dessus', low[2] < -12 and low[1] < 2 and high[1] > 6 and high[0] > 10, [low, high])
        check('on marche sur le quai, pas dedans', abs(slab[1] - 1.95) < .01 and all(n[2] >= .29 for n in i['npcs'] if 'amar' not in n[0]), slab)
        repair()
        i = info()
        check('travaux faits, l’obstacle a disparu', i['ledger']['works'] == [0, 1, 2] and not i['junk'], i)
        i = travel('quai_zero', brake=True)
        check('poignée tirée : le train s’arrête avant les voyageurs', i['mode'] == 'DIALOGUE' and i['ride']['v'] == 0 and 36 - i['ride']['d'] - 7.5 > -88, i['ride'])
        page.evaluate("()=>__MISTRAL_DEBUG.b30SaveReload()")
        i = info()
        check('sauvegarde prise à bord : on se retrouve sur le quai, rencontre à refaire', i['pos'][0] < -14 and i['ledger']['fate'] is None, i)
        page.evaluate("()=>__MISTRAL_DEBUG.v018LoadInstance('aubagnegare')")
        i = travel('quai_zero', brake=True)
        check('nouveau départ possible après relecture', i['mode'] == 'DIALOGUE' and i['ride'], i)
        choose('Montez')
        check('les voyageurs ont quitté la voie', not [n for n in info()['npcs'] if 'amar' in n[0]], info()['npcs'])
        for _ in range(60):
            tick(5)
            if info()['zone'] == 'quai_zero':
                break
            page.wait_for_timeout(10)
        i = land('quai_zero')
        check('arrivée au Quai Zéro, descendu sur le quai', i['ledger']['run'] and i['ride'] is None and i['pos'][0] < 3.2 and i['train']['stop'], i)
        check('les voyageurs embarqués sont au Quai Zéro', sum(1 for n in i['npcs'] if 'amar' in n[0]) == 3, i['npcs'])
        page.evaluate('()=>__MISTRAL_DEBUG.v103Talk(0)')
        locked = page.evaluate("()=>[...document.querySelectorAll('#dialogueChoices button')].find(b=>b.textContent.includes('poignée rouge'))?.classList.contains('locked')")
        check('règlement commun fermé avant d’avoir écouté', locked is True, locked)
        choose('que céderiez-vous')
        page.evaluate('()=>__MISTRAL_DEBUG.v103Talk(1)')
        choose('que céderiez-vous')
        choose('poignée rouge')
        choose('Regarder')
        i = info()
        check('règlement commun : bancs et voyageurs sur le quai', i['law'] == 'commun' and sum(1 for n in i['npcs'] if 'v103:quai-' in n[0]) == 3, i)
        tick(10)
        stopped = info()['train']['stop']
        tick(460)
        check('il attend quarante-cinq secondes, puis part sans vous', stopped and not info()['train']['stop'], info()['train'])
        page.evaluate("()=>{__MISTRAL_DEBUG.b30SaveReload();__MISTRAL_DEBUG.v018LoadInstance('quai_zero');}")
        i = info()
        check('sauvegarde relue : règlement et quai conservés', i['ledger']['law'] == 2 and i['law'] == 'commun', i['ledger'])
        tick(130)
        check('un train entre en gare et s’arrête', info()['train']['stop'], info()['train'])
        travel('aubagnegare')
        i = land('aubagnegare')
        check('retour à Aubagne, sur le quai', i['ride'] is None and i['pos'][0] < -14 and i['ledger']['at'] == 'aubagnegare', i)
        page.close()

        # Seconde partie : l'horaire passe d'abord.
        page = game()
        info, tick, choose, use, repair, travel, land = tools(page)
        repair()
        i = travel('quai_zero')
        check('sans la poignée : personne n’est touché, trois personnes au bord de la voie', i['ledger']['fate'] == 'passe', i['ledger'])
        i = land('quai_zero')
        check('elles ne sont pas au Quai Zéro', not [n for n in i['npcs'] if 'amar' in n[0]], i['npcs'])
        page.evaluate('()=>__MISTRAL_DEBUG.v103Talk(0)')
        choose('L’horaire d’abord')
        choose('Regarder')
        tick(160)
        i = info()
        check('horaire strict : parti au bout de quatorze secondes, quai sans voyageurs', not i['train']['stop'] and not [n for n in i['npcs'] if 'v103:quai-' in n[0]], i)
        page.evaluate("()=>__MISTRAL_DEBUG.v018LoadInstance('aubagnegare')")
        check('elles attendent sur le quai d’Aubagne', sum(1 for n in info()['npcs'] if 'amar' in n[0] and n[1] < -14 and n[3] > 20) == 3, info()['npcs'])
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    raise SystemExit(main())
