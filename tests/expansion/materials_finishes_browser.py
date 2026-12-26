#!/usr/bin/env python3
"""Smoke navigateur : matières, eau en miroir, finitions, vente et sauvegarde.

Page de production, rendu logiciel, actions scriptées : ni partie humaine, ni mesure GPU.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

PIXELS = """()=>{const d=__MISTRAL_DEBUG;d.v046Render();const c=document.getElementById('gameCanvas'),g=c.getContext('webgl2'),w=c.width,h=c.height,a=new Uint8Array(w*h*4);
 g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);let sum=0,sq=0,n=0;for(let i=0;i<a.length;i+=4*7){const y=(a[i]+a[i+1]+a[i+2])/3;sum+=y;sq+=y*y;n++;}return{mean:sum/n,dev:Math.sqrt(sq/n-(sum/n)**2),gl:g.getError()};}"""


def main():
    checks, errors = [], []

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        html = (ROOT / 'index.html').read_text()
        context = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block')
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                   if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))

        def debug(name, *values):
            return page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(values)])

        def boot(query):
            page.goto('http://mistral.test/index.html?skipboot' + query)
            page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v077Info', timeout=60000)
            debug('startStory')
            page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.v047Control({auto:false});d.setRenderPaused(true);}")

        boot('&render=nextgen')
        for zone, at in (('marseille', [10, 3, -66]), ('garlaban', [0, 1.6, 60]), ('vault', [0, 1.6, 8])):
            debug('v018LoadInstance', zone)
            for quality, tier in (('high', 0), ('high', 1), ('medium', 0)):
                debug('v059Quality', quality, tier)
                debug('v018CaptureAt', at, 0, -.05)
                r, info = page.evaluate(PIXELS), debug('v059Info')
                check(f'{zone} {quality}/{tier} : image nette, sans erreur', info['active'] and not info['error']
                      and r['gl'] == 0 and 3 < r['mean'] < 235 and r['dev'] > 6, [r, info['error']])
        debug('v059Quality', 'high', 0)
        items = page.evaluate("()=>__MISTRAL_DEBUG.merchant('drydock').stock")
        check('marchand : finition et arme alternative en vente', items.get('finDamas') == 1 and items.get('mireilleGauss') == 1, items)
        before = debug('getState')
        weapon = before['player']['weaponId']
        check('finition non acquise refusée', debug('v077Wear', 'finDamas') is False)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.b26Give({galejeur:1});}")
        debug('v020Equip', 'galejeur')
        debug('v020Tick', 1.0, True)
        check('arme alternative : finition d’origine', debug('v077Info')['worn'] == 'finRinceaux', debug('v077Info'))
        check('aspect d’usine sélectionnable', debug('v077Wear', 'none') and debug('v077Info')['worn'] is None)
        for _ in range(40):
            page.evaluate('()=>{for(let i=0;i<4;i++)__MISTRAL_DEBUG.v046Render();}')
            if debug('v064Info')['ready']:
                break
        info = debug('v064Info')
        check('modèle de l’arme alternative', info['weapon']['id'] == 'galejeur' and info['weapon']['kind'] == 'revolver' and not info['error'], info)
        check('réglage conservé dans l’état sauvegardé', debug('getState')['v077Finishes']['worn'].get('galejeur') == 'none')
        check('finition d’origine rétablie sans l’avoir achetée', debug('v077Wear', 'origine') and debug('v077Info')['worn'] == 'finRinceaux', debug('v077Info'))
        check('arme de départ inchangée', weapon in debug('getState')['equipment']['ownedWeapons'])
        boot('&render=legacy')
        debug('v018LoadInstance', 'marseille')
        page.evaluate('()=>__MISTRAL_DEBUG.v046Render()')
        check('repli WebGL1 : le jeu tourne sans les nouvelles matières', not debug('v059Info')['active'] and not debug('v059Info')['error'])
        browser.close()
    check('aucune exception', not errors, errors[:3])
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
