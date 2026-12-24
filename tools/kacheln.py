"""Fasst die Standbilder der Kraftübungen (Ausgangs- und Endposition) je Figur und Unterkategorie zu einem Bild zusammen.
Schreibt posters/<figur>/kraft-<unterkategorie>.webp und js/data/tiles.js (wo welche Kachel liegt).
Grund: Die Plattform, auf der die App liegt, nimmt nur eine begrenzte Zahl von Dateien an.

Aufruf (nach tools/film.py):  python3 tools/kacheln.py
"""
import json, os, subprocess
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fams = json.loads(subprocess.run(['node', '--input-type=module', '-e',
    "const k = await import('./js/data/kraft.js'); console.log(JSON.stringify(k.KRAFT.map((e) => [e.id, e.category])))"], cwd=root, capture_output=True, text=True, check=True).stdout)
SCALE, MAXW = 0.65, 2100
tiles, sheets = {}, {}
for model in ('mann', 'frau'):
    by_sub = {}
    for ex, sub in fams:
        for part in ('start', 'ende'):
            by_sub.setdefault(sub, []).append((f'{ex}-{part}', os.path.join(root, 'posters', model, f'{ex}-{part}.webp')))
    for sub, items in by_sub.items():
        ims = [(name, Image.open(path).convert('RGBA')) for name, path in items]
        ims = [(name, im.resize((round(im.width * SCALE), round(im.height * SCALE)), Image.LANCZOS)) for name, im in ims]
        x = y = rowh = 0; place = []
        for name, im in ims:
            if x + im.width > MAXW: x, y, rowh = 0, y + rowh, 0
            place.append((name, im, x, y)); x += im.width; rowh = max(rowh, im.height)
        W, H = max(px + im.width for _, im, px, _ in place), y + rowh
        sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for name, im, px, py in place:
            sheet.paste(im, (px, py)); tiles[name] = [sub, px, py, im.width, im.height]
        out = os.path.join(root, 'posters', model, f'kraft-{sub}.webp')
        sheet.save(out, 'WEBP', quality=84, method=5)
        sheets[sub] = [W, H]
        print(model, sub, len(place), 'Kacheln', (W, H), os.path.getsize(out) // 1024, 'KB')
head = "// Erzeugt von tools/kacheln.py. Nicht von Hand ändern.\n// Standbilder der Kraftübungen liegen je Figur und Unterkategorie in einem Bild: posters/<figur>/kraft-<unterkategorie>.webp.\n// SHEETS: Größe des Bildes. TILES: Kachel -> [Unterkategorie, x, y, Breite, Höhe].\n"
open(os.path.join(root, 'js', 'data', 'tiles.js'), 'w', encoding='utf-8').write(head + 'export const SHEETS = ' + json.dumps(sheets) + ';\nexport const TILES = ' + json.dumps(tiles, separators=(',', ':')) + ';\n')
