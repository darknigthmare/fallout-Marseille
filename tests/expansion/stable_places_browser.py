#!/usr/bin/env python3
"""Smoke navigateur : un lieu reconstruit garde ses passants et son décor, et le hasard du jeu reste libre."""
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
        print(('OK ' if ok else 'FAIL ') + name + ('' if ok else ' ' + str(detail)[:400]), flush=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chromium_path(), headless=True,
                                     args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_context(viewport={'width': 320, 'height': 180}, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                   if 'mistral.test/index.html' in r.request.url else r.fulfill(status=404, body=''))
        seen = []
        for visit in range(2):  # deux ouvertures de la page : la stabilité ne tient pas à la mémoire
            page.goto('http://mistral.test/index.html?skipboot')
            page.wait_for_function('()=>window.__MISTRAL_DEBUG?.v101Build', timeout=60000)
            page.evaluate("()=>{const d=__MISTRAL_DEBUG;d.startStory();d.v047Control({auto:false});d.setRenderPaused(true);}")
            seen.append({z: page.evaluate('z=>__MISTRAL_DEBUG.v101Build(z)', z) for z in ('aubagne', 'mugel', 'ileverte', 'panier', 'garlaban')})
        for zone, first in seen[0].items():
            again = page.evaluate('z=>__MISTRAL_DEBUG.v101Build(z)', zone)
            check(f'{zone} : mêmes passants', first['people'] == seen[1][zone]['people'] == again['people'])
            check(f'{zone} : même décor', first['draws'] == seen[1][zone]['draws'] == again['draws'])
        a, b = page.evaluate("()=>[0,1].map(()=>{__MISTRAL_DEBUG.v101Build('aubagne');return Math.random();})")
        check('le hasard du jeu n’est pas figé après une construction', a != b, [a, b])
        check('aucune erreur de page', not errors, errors)
        browser.close()
    print(f'{sum(checks)}/{len(checks)}')
    return 0 if all(checks) else 1


if __name__ == '__main__':
    raise SystemExit(main())
