#!/usr/bin/env python3
"""Smoke navigateur : entrer dans chaque siège, écouter, trancher, revenir, recharger.

Page de production, actions scriptées : ni partie humaine, ni mesure GPU.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

SEATS = {'siege_virages': ('canebiere', 'nord sud petite', 'Sceller', 'fontaine'), 'siege_musee': ('panier', 'reserve atelier visiteur', 'Garder la Réserve', 'copies'),
         'siege_friche': ('longchamp', 'image caisse figurant', 'Projeter le vrai', 'debat'), 'siege_enseignes': ('huveaune', 'stock zero securite', 'Un socle', 'bancs'),
         'siege_maquis': ('garlaban', 'garde soin presse', 'Rendre les caisses', 'retour'), 'siege_cohorte': ('aubagne', 'homme ancien recrue', 'Une fois', 'tablee'),
         'siege_voeu': ('latreille', 'veilleur fille meca', 'Coucher', 'lits'), 'siege_felibres': ('fontdemai', 'maitre enfant conteuse', 'Ouvrir le dixième', 'cahier'),
         'siege_brigade': ('gemenos', 'chauffeur mere prisonnier', 'Le fourgon', 'ambulance'), 'siege_lys': ('chateauif', 'cuisine page comtesse', 'Condamner', 'table_cour')}


def unreachable(plan, step=.2, r=.34):
    """Remplissage au sol depuis l'arrivée : qui ne peut-on pas approcher à moins de 1,6 m ?"""
    x0, x1, z0, z1 = plan['bounds']
    free = lambda i, j: (x := x0 + i * step) <= x1 and i >= 0 and j >= 0 and (z := z0 + j * step) <= z1 and not any(
        a - r < x < b + r and c - r < z < d + r for a, b, c, d in plan['solids'])
    start = (round((plan['from'][0] - x0) / step), round((plan['from'][2] - z0) / step))
    seen, todo = {start}, [start]
    while todo:
        i, j = todo.pop()
        for n in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if n not in seen and free(*n):
                seen.add(n)
                todo.append(n)
    return [k for k, p in plan['to'] if not any((x0 + i * step - p[0]) ** 2 + (z0 + j * step - p[2]) ** 2 < 2.56 for i, j in seen)]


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
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v082Info', timeout=60000)
        page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);}")
        debug = lambda name, *a: page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(a)])
        info = lambda: debug('v082Info')
        click = lambda text: page.evaluate("t=>{const b=[...document.querySelectorAll('#dialogueChoices button')].find(b=>b.textContent.includes(t));b?.click();return !!b;}", text)
        for seat, (zone, people, choice, built) in SEATS.items():
            debug('v018LoadInstance', zone)
            debug('v082Use', 'v082:door:' + seat)
            check(f'{seat} : entrée par la porte, quatre personnes présentes', info()['zone'] == seat and len(info()['npcs']) == 4, info())
            debug('v082Talk', f'v082:{seat}:chef')
            click(choice)
            check(f'{seat} : décision refusée avant d’avoir écouté', info()['ledger']['seats'][seat]['choice'] is None)
            for person in people.split():
                debug('v082Talk', f'v082:{seat}:{person}')
                click('Je le dirai')
            debug('v082Talk', f'v082:{seat}:chef')
            check(f'{seat} : conséquence construite dans la salle', click(choice) and info()['built'] == built, info())
            click('Regarder')
            lost = unreachable(debug('v082Plan'))
            check(f'{seat} : tout le monde et la sortie atteignables à pied', not lost, lost)
            check(f'{seat} : arrivée et personnages hors du mobilier', not info()['stuck'], info()['stuck'])
            debug('v082Use', 'v082:out')
            pos = debug('getState')['player']['pos']
            check(f'{seat} : sortie dans le lieu de départ', info()['zone'] == zone and all(isinstance(v, (int, float)) for v in pos), [info()['zone'], pos])
        before = info()['ledger']
        debug('v082Use', 'v082:door:siege_lys')
        debug('b30SaveReload')
        check('sauvegarde faite dans un siège relue à l’identique', info()['ledger'] == before and debug('getState')['player']['zone'] == 'siege_lys', debug('getState')['player']['zone'])
        page.reload()
        page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v082Info', timeout=60000)
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
