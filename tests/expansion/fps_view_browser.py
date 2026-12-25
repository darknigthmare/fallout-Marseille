#!/usr/bin/env python3
"""Smoke navigateur de la vue subjective WebGL2 : bras, armes, effets et règles inchangées.

Page de production, actions scriptées, rendu logiciel : ni partie humaine, ni mesure GPU.
"""
from pathlib import Path
import argparse
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

NEW = ['frelonPanier', 'rascasse', 'semaphore', 'cigaleElectrique', 'escourtin', 'sourdine', 'trancheThon', 'griffesDocker']
FIRE = """() => { const d=__MISTRAL_DEBUG,real=Math.random;let n=0;Math.random=()=>{n++;return .5;};
  const before=d.getState().player;let ok;try{ok=d.b26Fire();}finally{Math.random=real;}const after=d.getState().player;
  return {ok,rolls:n,used:before.ammoClip-after.ammoClip}; }"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    checks, errors, rules = [], [], {}

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        html = (ROOT / 'index.html').read_text()
        for query, nextgen in (('&render=nextgen', True), ('&render=legacy', False)):
            context = browser.new_context(viewport={'width': 400, 'height': 225}, service_workers='block')
            page = context.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                       if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
            page.goto('http://mistral.test/index.html?skipboot' + query)
            page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v064Info', timeout=60000)

            def debug(name, *values):
                return page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(values)])

            def frame(n=1):
                page.evaluate('n=>{for(let i=0;i<n;i++){__MISTRAL_DEBUG.v056FirstPersonRender();__MISTRAL_DEBUG.v046Render();}}', n)
                return debug('v064Info')

            debug('startStory')
            page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.v047Control({auto:false});d.setRenderPaused(true);d.v018LoadInstance('garlaban');}")
            items = {w: 1 for w in NEW} | {k: 60 for k in ('ammo10', 'shells', 'ammo308', 'cells', 'grenade40', 'quarryBolt')}
            debug('v021MuteEnemies')  # une cible arrivée au contact fausserait la comparaison des tirages
            debug('b26Give', items)
            if nextgen:
                for _ in range(40):
                    info = frame(4)
                    if info['ready']:
                        break
                check('bras sculptés prêts dans la vue', info['ready'], info)
            else:
                check('repli WebGL1 : ancienne vue conservée', not frame()['ready'], debug('v064Info'))
            for weapon in NEW:
                debug('v020Equip', weapon)
                debug('v020Tick', 1.0, True)
                info = frame(2)
                page.keyboard.press('KeyR')
                page.evaluate('()=>{for(let i=0;i<45;i++)__MISTRAL_DEBUG.v020Tick(.1,true)}')
                fired = page.evaluate(FIRE)
                rules.setdefault(weapon, []).append((fired['ok'], fired['rolls'], fired['used']))
                after = frame(1)  # une seule image : même lente, elle doit montrer la flamme et la fumée
                if nextgen:
                    melee = weapon in ('trancheThon', 'griffesDocker')
                    check(weapon + ' : modèle et effets', info['weapon'] and info['weapon']['id'] == weapon
                          and (melee or after['particles'] > 3) and not after['error'], [info, after, fired])
            if nextgen:
                gl = page.evaluate("()=>document.getElementById('gameCanvas').getContext('webgl2').getError()")
                check('aucune erreur WebGL', gl == 0, gl)
                p = debug('getState')['player']['pos']
                debug('v064Boom', [p[0], p[1] - 1, p[2] - 6], 1)
                check('explosion et lumière', debug('v064Info')['particles'] > 60 and debug('v064Info')['lights'] > 0, debug('v064Info'))
                debug('v020Equip', 'semaphore')
                debug('v020Tick', 1.0, True)
                frame(2)
                page.keyboard.down('KeyX')
                for _ in range(30):
                    info = frame(2)
                    if info['scoped']:
                        break
                check('lunette : grossissement et réticule', info['scoped'] and info['zoom'] > 2.5
                      and page.locator('#v064Scope').is_visible(), info)
                if args.output:
                    args.output.mkdir(parents=True, exist_ok=True)
                    page.screenshot(path=args.output / 'lunette.png')
                page.keyboard.up('KeyX')
                stock = page.evaluate("()=>{const s=JSON.parse(JSON.stringify(__MISTRAL_DEBUG.getState()));return s.v064Arsenal}")
                check('registre de stock présent dans la sauvegarde', stock and stock['schema'] == 1, stock)
            context.close()
        browser.close()
    diff = {w: r for w, r in rules.items() if r[0] != r[1] or not r[0][0]}
    check('tirages et munitions identiques avec ou sans effets', not diff, diff)
    check('aucune exception', not errors, errors[:3])
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
