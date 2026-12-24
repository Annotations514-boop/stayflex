"""Erzeugt die Vorschaubilder (posters/<modell>/<übung>.webp) und js/data/bodypoints.js aus dem 3D-Modell.
Aufruf: python3 tools/poster.py      (nach jeder Änderung an Haltungen, Modellen, Licht oder Kameras)"""
import base64, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8793', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.6)
points, total = {}, 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        for model in ('mann', 'frau'):
            pg = b.new_page()
            pg.on('pageerror', lambda e: print('Fehler:', str(e)[:300]))
            pg.goto(f'http://127.0.0.1:8793/tools/poster.html?modell={model}')
            pg.wait_for_function('!!window.__ergebnis', timeout=120000)
            res = pg.evaluate('window.__ergebnis')
            os.makedirs(os.path.join(root, 'posters', model), exist_ok=True)
            for name, url in res['posters'].items():
                data = base64.b64decode(url.split(',', 1)[1])
                total += len(data)
                open(os.path.join(root, 'posters', model, name + '.webp'), 'wb').write(data)
            points[model] = res['points']
            print(model, len(res['posters']), 'Bilder')
            pg.close()
        b.close()
finally:
    srv.terminate()
with open(os.path.join(root, 'js', 'data', 'bodypoints.js'), 'w', encoding='utf-8') as f:
    f.write('// Lage der Knochen in den Körperbildern (posters/<modell>/koerper-vorn.webp und -hinten.webp), als Anteil von Breite und Höhe.\n')
    f.write('// Erzeugt von tools/poster.py. Nicht von Hand ändern.\n\nexport const BODY_POINTS = ' + json.dumps(points, separators=(',', ':')) + ';\n')
print('zusammen', round(total / 1024), 'KB')
