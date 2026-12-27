#!/usr/bin/env python3
"""Smoke navigateur : véhicules, conduite, stationnement, sauvegarde.

Page de production, actions scriptées : ni partie humaine, ni mesure GPU.
"""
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
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                   if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
        page.goto('http://mistral.test/index.html?skipboot')
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v088Info', timeout=60000)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);d.b26Give({cells:60});}")
        debug = lambda name, *a: page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(a)])
        info = lambda: debug('v088Info')
        gap = lambda a, b: ((a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2) ** .5
        for zone, name in (('aubagne', 'dauphine'), ('laciotat', 'phocea')):
            debug('v018LoadInstance', zone)
            car = lambda: next(c for c in info()['cars'] if c['id'] == name)
            start = car()
            check(name + ' : garée et solide', start['solid'] is True, start)
            cells = info()['cells']
            debug('v088Mount', name)
            check(name + ' : au volant, caméra extérieure', info()['ride'] == name and info()['camera'] == 'third', info())
            best = 0
            for wheel in (0, 1, -1, 0):
                debug('v088Drive', 1, wheel, 1.5)
                debug('v088Drive', -1, wheel, 1)
                best = max(best, gap(car()['pos'], start['pos']))
            check(name + ' : la voie est libre, elle se déplace', best > 8, best)
            # Un seul relevé : la voiture roule encore entre deux appels.
            now = info()
            check(name + ' : le conducteur suit la voiture', gap(now['player'], next(c for c in now['cars'] if c['id'] == name)['pos']) < .1, now)
            debug('v088Drive', 1, 0, 12)
            check(name + ' : elle consomme des cellules', info()['cells'] < cells, (cells, info()['cells']))
            left = debug('v088Leave')
            now = info()
            check(name + ' : descendre rend la caméra et pose la voiture', left and now['ride'] is None and now['camera'] == 'first' and car()['solid'], now)
            check(name + ' : on descend à côté, pas dedans', .9 < gap(now['player'], car()['pos']) < 3.4, now)
            check(name + ' : l’interaction a suivi', gap(car()['item'], car()['pos']) < 1.6, car())
            debug('v088Mount', name)
            saved = page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.b30SaveReload();return d.v088Info();}")
            check(name + ' : une sauvegarde au volant se recharge à pied, à la première personne', saved['ride'] is None and saved['camera'] == 'first', saved)
        check('La Ciotat : rien ni personne dans le bassin', info()['wet'] == [], info()['wet'])
        debug('v018LoadInstance', 'marseille')
        for zone, spot in (('laciotat', [-72, 1.65, 52]), ('laciotat', [90, 1.65, 0]), ('marseille', [0, 1.65, -90])):
            debug('v018LoadInstance', zone)
            stuck = page.evaluate('''p=>{const d=__MISTRAL_DEBUG;return d.v088Reopen(p);}''', spot)
            check(f'{zone} : une ancienne position bloquée {spot[0]},{spot[2]} se rouvre dans un endroit libre', stuck['before'] and not stuck['after'], stuck)
        debug('v018LoadInstance', 'marseille')
        check('Marseille : rien ni personne dans le bassin', info()['wet'] == [], info()['wet'])
        debug('b30Mount', True)
        check('scooter : première personne conservée', info()['ride'] == 'scooter' and info()['camera'] == 'first', info())
        debug('v018LoadInstance', 'aubagne')
        page.evaluate("()=>__MISTRAL_DEBUG.v088Drive(0,0,.1)")
        check('changer de zone fait descendre', info()['ride'] is None, info())
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
