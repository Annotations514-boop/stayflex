"""Misst am fertigen 3D-Körper je Haltung Knie- und Ellbogenbeugung (Grad) und die Höhe der Füße über dem Boden (cm).
Gibt Zeilen aus, in denen der Text etwas verspricht, das die Figur nicht zeigt:
  „gestreckt / lang / aufrecht“  -> Gelenk mehr als 12 Grad gebeugt
  „Fuß in der Luft / hebt ab / Bein heben“ -> bewegter Fuß weniger als 3 cm über dem Boden

Aufruf:  python3 tools/masse.py [modell] [alle]
"""
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model = sys.argv[1] if len(sys.argv) > 1 else 'mann'; alle = 'alle' in sys.argv
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8794', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.6)
LEG = re.compile(r'(Bein|Beine)[^.]*\b(gestreckt|lang)\b|gestreckte[sn]? Bein|Strecke ein Bein|aufrecht stehst')
ARM = re.compile(r'Arme?[^.]*\b(gestreckt|lang)\b|gestreckten Arme')
AIR = re.compile(r'in der Luft|hebt[^.]*ab\b|vom Boden|Hebe (ein|das) (gestreckte )?(Bein|Knie)|Hebe einen Fuß|Bein[^.]*\bheb')
bad = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        pg = b.new_page(); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
        pg.goto(f'http://127.0.0.1:8794/tools/film.html?modell={model}'); pg.wait_for_function('!!window.film', timeout=120000)
        for i in pg.evaluate('window.film.ids'):
            rows = pg.evaluate('(i) => window.film.masse(i)', i); prev = rows[0]
            for r in rows:
                t = r['text']; notes = []
                moved = [S for S in 'LR' if abs(r['fuss' + S] - prev['fuss' + S]) > 0.8 or abs(r['knie' + S] - prev['knie' + S]) > 4]
                if LEG.search(t):
                    legs = ['L', 'R'] if 'aufrecht stehst' in t or len(moved) != 1 else moved
                    k = min(r['knie' + S] for S in legs) if len(moved) != 1 and 'aufrecht' not in t else max(r['knie' + S] for S in legs)
                    if k > 12: notes.append(f'Knie {k}° gebeugt')
                if ARM.search(t) and 'Ellbogen' not in t and max(r['ellbL'], r['ellbR']) > 14: notes.append(f"Ellbogen {max(r['ellbL'], r['ellbR'])}° gebeugt")
                if AIR.search(t) and max(r['fussL'], r['fussR']) < 3: notes.append(f"kein Fuß in der Luft ({r['fussL']} / {r['fussR']} cm)")
                if notes or alle: print(f"{'!!' if notes else '  '} {i:26} {r['name']:9} Knie {r['knieL']:3}/{r['knieR']:3} Ellb {r['ellbL']:3}/{r['ellbR']:3} Fuß {r['fussL']:5}/{r['fussR']:5} cm | {'; '.join(notes)} | {t[:90]}")
                bad += bool(notes); prev = r
        b.close()
finally:
    srv.terminate()
print('Auffällig:', bad)
