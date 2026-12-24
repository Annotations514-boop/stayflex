"""Sucht in jedem Bewegungsdurchgang nach Armen und Händen, die durch ein anderes Körperteil, den Boden, die Wand oder den Hocker greifen.
Gemessen wird am fertigen 3D-Körper, alle 0,1 Sekunden. Die Körperform stammt aus dem Netz des Modells (tools/film.html, durch()).

Aufruf:  python3 tools/durch.py [modell] [ab=cm] [ids ...]     ab: ab welcher Tiefe gemeldet wird (Vorgabe 2.5)
"""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
model = args.pop(0) if args and args[0] in ('mann', 'frau') else 'mann'
ab = 2.5
ids = []
for a in args:
    if a.startswith('ab='): ab = float(a[3:])
    else: ids.append(a)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8793', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.6)
out = {}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        pg = b.new_page(); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
        pg.goto(f'http://127.0.0.1:8793/tools/film.html?modell={model}'); pg.wait_for_function('!!window.film', timeout=120000)
        for i in (ids or pg.evaluate('window.film.ids')):
            hits = [h for h in pg.evaluate('(i) => window.film.durch(i)', i) if h['depth'] >= (20 if 'weicht aus' in h['key'] else ab)]
            out[i] = hits
            for h in hits: print(f"{i:26} {h['depth']:5} {'° ' if 'weicht aus' in h['key'] else 'cm'}  {h['key']:42} bei {h['t']:5} s ({h['part']}) auf dem Weg nach „{h['to']}“")
        b.close()
finally:
    srv.terminate()
json.dump(out, open(f'/tmp/durch-{model}.json', 'w'), ensure_ascii=False)
print('Übungen mit Meldung:', sum(1 for v in out.values() if v), 'von', len(out))
