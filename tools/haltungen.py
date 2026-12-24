"""Kontrollbogen: jede Haltung, die eine Übung ansteuert, als Bild mit dem Text des Schritts darunter.
So lässt sich prüfen, ob das Bild zeigt, was die Anleitung sagt (zum Beispiel ein wirklich gestrecktes Bein).

Aufruf:  python3 tools/haltungen.py <Zielordner> [modell] [ids,kommagetrennt]
"""
import base64, io, os, subprocess, sys, time, textwrap
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1]; model = sys.argv[2] if len(sys.argv) > 2 else 'mann'
os.makedirs(out, exist_ok=True)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
bold = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8795', '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.6)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        pg = b.new_page(); pg.on('pageerror', lambda e: print('ERR', str(e)[:300]))
        pg.goto(f'http://127.0.0.1:8795/tools/film.html?modell={model}'); pg.wait_for_function('!!window.film', timeout=120000)
        ids = sys.argv[3].split(',') if len(sys.argv) > 3 else pg.evaluate('window.film.ids')
        COLS, CW, CH, PER = 6, 250, 262, 5
        cells = []   # (Übung oder None, Bild)
        for i in ids:
            first = True
            for c in pg.evaluate('(i) => window.film.posen(i)', i)[:6]:
                im = Image.open(io.BytesIO(base64.b64decode(c['img'].split(',', 1)[1]))).convert('RGB')
                im.thumbnail((CW - 6, 190))
                cell = Image.new('RGB', (CW, CH), 'white'); cell.paste(im, ((CW - im.width) // 2, 18))
                d = ImageDraw.Draw(cell)
                if first: d.text((3, 1), i, font=bold, fill=(116, 59, 80)); d.line((0, 0, 0, CH), fill=(116, 59, 80), width=2)
                d.text((3, 210), c['name'], font=bold, fill='black')
                for n, line in enumerate(textwrap.wrap(c['text'], 38)[:2]): d.text((3, 227 + n * 15), line, font=font, fill=(40, 40, 40))
                cells.append(cell); first = False
        per = COLS * PER
        for n in range(0, len(cells), per):
            part = cells[n:n + per]; sheet = Image.new('RGB', (CW * COLS, CH * ((len(part) + COLS - 1) // COLS)), 'white')
            for k, c in enumerate(part): sheet.paste(c, ((k % COLS) * CW, (k // COLS) * CH))
            name = os.path.join(out, f'{model}-{n // per + 1:02d}.jpg'); sheet.save(name, quality=78); print(name)
        b.close()
finally:
    srv.terminate()
