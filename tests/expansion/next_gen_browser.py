#!/usr/bin/env python3
"""Smoke navigateur du rendu WebGL2 sur la page de production.

Sans argument : Aubagne, Abri 113, repli, qualités, sauvegarde (aucune carte requise).
--url http://127.0.0.1:8765/index.html (serve_game.py + pack IGN) : ajoute un
aller-retour dans Marseille. Positions scriptées, rendu logiciel : ni partie
humaine, ni mesure de performance GPU.
"""
from pathlib import Path
import argparse
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

FRAME = """() => { __MISTRAL_DEBUG.v046Render();
  const c=document.getElementById('gameCanvas'),gl=c.getContext('webgl2')||c.getContext('webgl');
  const p=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,p);
  const grid=[];let min=255,max=0;
  for(let y=0;y<18;y++)for(let x=0;x<32;x++){const i=((y+.5)*c.height/18|0)*c.width*4+((x+.5)*c.width/32|0)*4;
    const l=(p[i]+p[i+1]+p[i+2])/3;grid.push(l);min=Math.min(min,l);max=Math.max(max,l);}
  return {glError:gl.getError(),grid,min,max,...__MISTRAL_DEBUG.v059Info(),r:__MISTRAL_DEBUG.v018RenderInfo()}; }"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    checks, errors = [], []

    def check(name, ok, detail=None):
        checks.append({'name': name, 'ok': bool(ok), 'detail': detail})
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        context = browser.new_context(viewport={'width': 640, 'height': 360}, service_workers='block')
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        base = args.url or 'http://mistral.test/index.html'
        if not args.url:
            html = (ROOT / 'index.html').read_text()
            page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                       if r.request.url.startswith(base) else r.fulfill(status=404, body=''))

        def debug(name, *values):
            return page.evaluate('([n,a])=>__MISTRAL_DEBUG[n](...a)', [name, list(values)])

        def frame(n=1):
            for _ in range(n):
                out = page.evaluate(FRAME)
            return out

        def boot(query):
            page.goto(base + '?skipboot' + query)
            page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v059Info')
            page.wait_for_timeout(800)
            debug('startFree')
            debug('setRenderPaused', True)
            page.wait_for_timeout(1200)
            debug('v022Freeze', True)

        def healthy(name, f):
            check(name, f['active'] and not f['error'] and f['glError'] == 0 and f['max'] - f['min'] > 12,
                  {k: v for k, v in f.items() if k != 'grid'})

        def city_ready():
            page.wait_for_function('()=>{const i=__MISTRAL_DEBUG.v046Info();return !i.busy&&i.tiles}', timeout=70000)

        if args.url:
            boot('&render=nextgen')
            debug('v017LoadMacro', 'geo_marseille')
            page.wait_for_timeout(2500)
            city_ready()
            debug('v046Load', 43.2951, 5.3740)
            city_ready()
            debug('v046SetTime', 9, 100)
            debug('v059Weather', 'clear')
            debug('v059Quality', 'medium')
            x, _, z = debug('v046Project', 'geo_marseille', 43.2951, 5.3740)
            y = (debug('v046Height', 43.2951, 5.3740) or {}).get('height') or 0

            def at(dx):
                debug('v046CameraAt', [x + dx, y + 14, z], 1.4, .06)
                return frame()
            first = at(0)
            healthy('Marseille : pipeline actif sans erreur', first)
            path = [150, 300, 450]
            out = [at(d) for d in path]
            back = [at(d) for d in reversed(path[:-1])] + [at(0)]
            again = [at(d) for d in path]
            home = at(0)
            builds = [f['r']['batchBuilds'] for f in [first] + out + back + again + [home]]
            # Quartiers et sols restent sur le GPU ; seules des façades proches, dont le
            # cache CPU est plafonné à 8 Mo, peuvent être refaites.
            visit, revisit = builds[len(path) * 2], builds[-1] - builds[len(path) * 2]
            check('second aller-retour : moins de 15 % des lots refaits', revisit < visit * .15, builds)
            diff = sum(abs(a - b) for a, b in zip(back[-1]['grid'], home['grid'])) / len(home['grid'])
            check('retour au départ : même image', diff < 6, diff)

            def osm_ready():
                return page.evaluate('''async()=>{const D=__MISTRAL_DEBUG;for(let i=0;i<900;i++){D.v060OsmTick();const o=D.v060OsmInfo();
                  if(o.present&&!o.queue&&o.cells.length&&o.tiles.every(t=>t[1]||t[2]))break;await new Promise(r=>setTimeout(r,20));}
                  const o=D.v060OsmInfo();o.ids.sort();return o;}''')

            def visit(lat, lon):
                debug('v046Load', lat, lon)
                page.wait_for_timeout(200)
                city_ready()
                return osm_ready()
            port = visit(43.2951, 5.3740)
            healthy('eau et sol OSM : aucun repli', frame())
            water = debug('v060WaterInfo')
            check('Vieux-Port : masque d’eau, berges et sol peints', water['mask'] and water['shores'] > 0 and water['paints'] > 0, water)
            sea = debug('v061Sea')
            check('mer : FFT GPU conforme à la somme directe', sea and sea['peak'] > .02 and sea['worst'] < .01, sea)
            check('OSM : objets et provenance présents', len(port['ids']) > 100 and 'OpenStreetMap' in port['source']['attribution'] and not port['errors'], port['errors'])
            check('OSM : identités uniques', len(set(port['ids'])) == len(port['ids']))
            east = visit(43.2811, 5.3939)
            check('OSM : autre quartier chargé', east['ids'] != port['ids'] and not east['errors'])
            returned = visit(43.2951, 5.3740)
            check('OSM : aller-retour, mêmes identités', returned['ids'] == port['ids'], [len(port['ids']), len(returned['ids'])])
            debug('v060OsmClear')
            for _ in range(3):
                page.evaluate('async()=>{__MISTRAL_DEBUG.v060OsmTick();await new Promise(r=>setTimeout(r,40));__MISTRAL_DEBUG.v060OsmTick()}')
                debug('v060OsmClear')
            check('OSM : annulation, couche vide', not debug('v060OsmInfo')['ids'])
            reloaded = osm_ready()
            check('OSM : rechargement après annulation identique', reloaded['ids'] == port['ids'] and not reloaded['errors'], reloaded['errors'])
            page.route('**/data/osm/**', lambda r: r.fulfill(status=404, body=''))
            debug('v060OsmClear')
            page.wait_for_timeout(300)
            healthy('atlas OSM absent : territoire toujours rendu', frame(2))
            check('atlas OSM absent : couche vide sans erreur', not debug('v060OsmInfo')['ids'] and not debug('v060OsmInfo')['errors'])
            page.unroute('**/data/osm/**')
            page.route('**/data/osm/tile-*', lambda r: r.fulfill(status=200, body='{}'))
            debug('v060OsmClear')
            broken = osm_ready()
            check('tuile OSM altérée : refusée et signalée', not broken['ids'] and broken['errors'], broken['errors'])
        else:
            boot('')
            legacy = frame()
            check('GPU logiciel : ancien rendu conservé', legacy['software'] and not legacy['active'] and legacy['glError'] == 0)
            check('ancien rendu non vide', legacy['max'] - legacy['min'] > 12)
            check('activation à chaud', debug('v059Force', True))
            debug('loadZone', 'aubagne')
            page.wait_for_timeout(1800)
            for quality, weather, hour in [('high', 'clear', 12), ('medium', 'rain', 15), ('low', 'radstorm', 21), ('medium', 'cloudy', 2)]:
                debug('v059Quality', quality)
                debug('v046SetTime', hour, 100)
                debug('v059Weather', weather)
                healthy(f'Aubagne {quality} {weather} {hour} h', frame(2))
            def built():
                return page.evaluate('''async()=>{for(let i=0;i<120;i++){__MISTRAL_DEBUG.v046Render();const m=__MISTRAL_DEBUG.v061Info();
                  if(i>2&&m&&m.built&&!m.queued)return m;await new Promise(r=>setTimeout(r,100));}return __MISTRAL_DEBUG.v061Info();}''')
            models = built()
            check('modèles sculptés : fabriqués et dessinés', models and models['built'] and models['drawn'] and not models['queued'] and not models.get('error'), models)
            debug('v059Quality', 'high')
            healthy('Aubagne : couvert végétal', frame(2))
            cover = debug('v063CoverInfo')
            check('couvert : touffes dessinées, portée bornée', cover['blades'] > 100 and cover['reach'] <= 34, cover)
            debug('v059Quality', 'medium')
            page.set_viewport_size({'width': 480, 'height': 300})
            page.wait_for_timeout(300)
            healthy('redimensionnement', frame(2))
            debug('loadZone', 'vault')
            page.wait_for_timeout(1500)
            healthy('intérieur Abri 113', frame(2))
            debug('v059Force', False)
            f = frame()
            check('repli à chaud vers l’ancien rendu', not f['active'] and f['glError'] == 0 and f['max'] - f['min'] > 12)
            debug('loadZone', 'aubagne')
            page.wait_for_timeout(1500)
            debug('v059Weather', 'rain')
            debug('save')
            debug('v059Weather', 'clear')
            # startFree écrit dans le bac à sable ; load lit la campagne.
            page.evaluate("()=>localStorage.setItem('fallout_mistral_save_v017',localStorage.getItem('fallout_mistral_sandbox_v050'))")
            check('sauvegarde chargée', debug('load'))
            page.wait_for_timeout(800)
            debug('v059Force', True)
            loaded = frame()['weather']['type']
            check('sauvegarde puis chargement : météo « rain » restaurée', loaded == 'rain', loaded)
            # Boucle réelle : le jeu avance seul, sans rendu piloté par le test.
            debug('v022Freeze', False)
            debug('setRenderPaused', False)
            page.wait_for_timeout(5000)
            info = debug('v059Info')
            check('boucle de jeu réelle : pipeline toujours actif', info['active'] and not info['error'], info)
        check('aucune erreur de page', not errors, errors)
        browser.close()
    failed = sum(not c['ok'] for c in checks)
    report = {'scope': __doc__, 'passed': len(checks) - failed, 'failed': failed, 'checks': checks}
    if args.output:
        args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'passed': report['passed'], 'failed': failed}))
    return bool(failed)


if __name__ == '__main__':
    sys.exit(main())
