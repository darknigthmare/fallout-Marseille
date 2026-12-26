#!/usr/bin/env python3
"""Smoke navigateur : modèles texturés chargés, absents ou corrompus.

Page de production, rendu logiciel, actions scriptées : ni partie humaine, ni mesure GPU.
"""
from pathlib import Path
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from qa_support import chromium_path
from playwright.sync_api import sync_playwright

INFO = "()=>__MISTRAL_DEBUG.v080Info()"
SHOT = """([at,yaw])=>{const d=__MISTRAL_DEBUG;d.v018CaptureAt(at,yaw,-.05);const c=document.getElementById('gameCanvas'),g=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4);
 d.v046Render();g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);let s=0,q=0,n=0;for(let i=0;i<a.length;i+=28){const y=(a[i]+a[i+1]+a[i+2])/3;s+=y;q+=y*y;n++;}return{mean:s/n,dev:Math.sqrt(q/n-(s/n)**2),gl:g.getError()};}"""


def main():
    checks, html = [], (ROOT / 'index.html').read_text()

    def check(name, ok, detail=None):
        checks.append(bool(ok))
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:600]), flush=True)

    def serve(mode):
        def answer(r):
            path = urlsplit(r.request.url).path
            if path == '/index.html':
                return r.fulfill(body=html, content_type='text/html')
            if path.startswith('/data/models/') and mode != 'absents' and (ROOT / path[1:]).exists():
                raw = (ROOT / path[1:]).read_bytes()
                return r.fulfill(body=raw[:len(raw) // 3] if mode == 'tronqués' else raw)
            return r.fulfill(status=404, body='')
        return answer

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for mode in ('présents', 'absents', 'tronqués'):
            page, errors = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block').new_page(), []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('**/*', serve(mode))
            page.goto('http://mistral.test/index.html?skipboot&render=nextgen')
            page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v080Info', timeout=60000)
            page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);d.v018LoadInstance('aubagne');}")
            at = page.evaluate("()=>__MISTRAL_DEBUG.getState().player.pos")
            for _ in range(60):
                r = page.evaluate(SHOT, [at, 0])
                page.wait_for_timeout(120)
                info = page.evaluate(INFO)
                if not info['pending'] and (info['humans'] or mode != 'présents'):
                    break
            r, info = page.evaluate(SHOT, [at, 0]), page.evaluate(INFO)
            check(f'modèles {mode} : image nette, sans erreur', not errors and not info['error'] and r['gl'] == 0 and r['dev'] > 6 and 3 < r['mean'] < 235, [errors, r, info])
            if mode == 'présents':
                check('objets, matières et personnages affichés', info['loaded'] > 8 and info['drawn'] > 5 and info['scanned'] and info['humans'] > 0 and not info['failed'], info)
            else:
                check(f'modèles {mode} : les pièces d’origine restent dessinées', info['drawn'] == 0 and info['humans'] == 0 and info['failed'] > 0, info)
            page.context.close()
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    sys.exit(main())
