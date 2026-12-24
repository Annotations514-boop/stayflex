"""Kontaktbogen der 3D-Haltungen als Bild. Aufruf: python3 tools/bogen3d.py ziel.jpg "ex=a,b&cam=seite" [breite] [hoehe]"""
import sys, subprocess, time, os
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out, query = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '')
w, h = int(sys.argv[3]) if len(sys.argv) > 3 else 1200, int(sys.argv[4]) if len(sys.argv) > 4 else 900
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8791', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.6)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:300]))
        pg.on('pageerror', lambda e: errs.append('uncaught: ' + str(e)[:400]))
        pg.goto(f'http://127.0.0.1:8791/tools/posen3d.html?{query}')
        try:
            pg.wait_for_function('window.__fertig === true', timeout=60000)
        except Exception as e:
            print('nicht fertig:', str(e)[:200])
        pg.screenshot(path=out, full_page=True, type='jpeg', quality=82)
        print(pg.title(), errs[:5])
        b.close()
finally:
    srv.terminate()
