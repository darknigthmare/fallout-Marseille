#!/usr/bin/env python3
"""Smoke navigateur : Cabasse, adoption, suite, charge et sauvegarde.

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
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v084Info', timeout=60000)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);d.b26Give({food:2,cloth:1});}")
        debug = lambda name, *a: page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(a)])
        have = lambda: debug('getState')

        def pick(text):
            debug('v084Talk')
            ok = page.evaluate("t=>{const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&b.textContent.includes(t));b?.click();return !!b;}", text)
            return ok

        close = lambda: page.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.includes('S’éloigner'))?.click()")
        info = lambda: debug('v084Info')
        far = lambda p: sum((p[i] - have()['player']['pos'][i]) ** 2 for i in (0, 2)) ** .5

        debug('v018LoadInstance', 'garlaban')
        check('absente ailleurs tant qu’elle n’est pas adoptée', info()['pos'] is None)
        debug('v018LoadInstance', 'gemenos')
        start = info()
        check('attachée à Gémenos', start['pos'] is not None and not start['state']['owned'], start)
        food = have()['inventory']['food']
        check('adoptée contre vivres et bandage', pick('nourrir') and info()['state'] == {'schema': 1, 'owned': True, 'follow': True}, info())
        check('coût payé une fois', have()['inventory']['food'] == food - 2, have()['inventory'])
        check('+30 kg quand elle suit', info()['capacity'] == start['capacity'] + 30, info())
        close()
        for zone in ('garlaban', 'panier'):
            debug('v018LoadInstance', zone)
            debug('v084Step', 1 / 30, 300)
            here = info()
            check('présente à vos côtés : ' + zone, here['pos'] is not None and far(here['pos']) < 9, here)
        before = info()['state']
        debug('b30SaveReload')
        check('sauvegarde relue à l’identique', info()['state'] == before and info()['capacity'] == start['capacity'] + 30, info())
        debug('v018LoadInstance', 'panier')
        check('renvoyée : charge normale, plus là', pick('Rentre') and info()['pos'] is None and info()['capacity'] == start['capacity'], info())
        close()
        debug('v018LoadInstance', 'gemenos')
        check('elle attend à Gémenos', info()['pos'] is not None and pick('On repart') and info()['state']['follow'] is True, info())
        close()
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
