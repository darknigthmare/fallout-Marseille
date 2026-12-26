#!/usr/bin/env python3
"""Smoke navigateur : emblèmes du port, placement, usages et sauvegarde.

Page de production, actions scriptées : ni partie humaine, ni mesure GPU.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

ZONES = 'panier cinema laciotat marseille ciotatport aubagne canebiere cassis gemenos huveaune aubagnegare garlaban drydock longchamp'.split()


def main():
    checks, errors, html = [], [], (ROOT / 'index.html').read_text()

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                   if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
        page.goto('http://mistral.test/index.html?skipboot')
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v081Info', timeout=60000)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);d.b26Give({caps:200,fuelCell:2,circuitry:2});}")
        debug = lambda name, *a: page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(a)])
        have = lambda: debug('getState')

        def use(key, text):
            """Ouvre l'emblème puis choisit la réplique affichée au joueur."""
            debug('v081Use', key)
            return page.evaluate("t=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&b.textContent.includes(t));b?.click();return !!b;}", text)

        close = lambda: page.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.includes('S’éloigner'))?.click()")
        placed = []
        for zone in ZONES:
            debug('v018LoadInstance', zone)
            placed += [h['id'] for h in debug('v081Info')['here']]
        check('les dix-huit emblèmes sont posés', len(placed) == 18, placed)

        debug('v018LoadInstance', 'huveaune')
        cells = have()['ammo'].get('cells', 0)
        check('station : charge du jour', use('station:huveaune', 'charge du jour') and have()['ammo']['cells'] == cells + 2)
        use('station:huveaune', 'charge du jour')
        check('station : une seule charge par jour', have()['ammo']['cells'] == cells + 2, have()['ammo'])
        close()
        caps = have()['player']['caps']
        ok = use('station:huveaune', 'Acheter une Cigalade')
        check('station : Cigalade achetée', ok and have()['player']['caps'] == caps - 18 and have()['inventory'].get('cigalade') == 1)
        close()
        check('Cigalade bue une fois', debug('v081Drink') is True and debug('v081Drink') is False and have()['inventory']['cigalade'] == 0)

        debug('v018LoadInstance', 'drydock')
        check('portique : phare éteint au départ', debug('v081Info')['lamp'] is False)
        check('portique : phare réparé et visible', use('portique:drydock', 'Réalimenter') and debug('v081Info')['lamp'] is True)
        debug('v018LoadInstance', 'garlaban')
        parts = have()['inventory'].get('circuitry', 0)
        check('Gabian : pièces prises une fois', use('gabian:garlaban', 'Prélever') and have()['inventory']['circuitry'] == parts + 3)
        use('gabian:garlaban', 'Prélever')
        check('Gabian : rien à reprendre ensuite', have()['inventory']['circuitry'] == parts + 3, have()['inventory'])
        close()
        for zone in ('marseille', 'laciotat', 'aubagne', 'longchamp', 'cassis'):
            debug('v018LoadInstance', zone)
            debug('v081Use', 'sardinette:' + zone)
            close()
        check('Sardinettes : récompense unique', have()['inventory']['cigalade'] == 3 and debug('v081Info')['ledger']['reward'] is True, have()['inventory'])
        before = debug('v081Info')['ledger']
        debug('b30SaveReload')
        check('sauvegarde relue à l’identique', debug('v081Info')['ledger'] == before)
        debug('v018LoadInstance', 'drydock')
        check('phare encore allumé après rechargement', debug('v081Info')['lamp'] is True)
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
