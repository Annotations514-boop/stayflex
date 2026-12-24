"""Stellt die Dateien zusammen, die ausgeliefert werden (ohne Tests, Werkzeuge, Dokumentation).
Die einzelnen Standbilder der Kraftübungen bleiben draußen: Die App nutzt dafür die Sammelbilder aus tools/kacheln.py.

Aufruf:  python3 tools/ausliefern.py <Zielordner>
"""
import hashlib, json, os, shutil, subprocess, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.abspath(sys.argv[1])
if os.path.exists(out):
    sys.exit(f'{out} gibt es schon. Bitte einen neuen Ordner angeben.')
kraft = set(json.loads(subprocess.run(['node', '--input-type=module', '-e',
    "const k = await import('./js/data/kraft.js'); console.log(JSON.stringify(k.KRAFT.map((e) => e.id)))"], cwd=root, capture_output=True, text=True, check=True).stdout))
n = size = 0
codes = {}
for d in ['css', 'fonts', 'js', 'models', 'posters', 'vendor', 'videos']:
    for dp, _, files in os.walk(os.path.join(root, d)):
        for f in files:
            base = f.rsplit('.', 1)[0]
            # Kraftübungen: weder Einzel-Standbilder noch Kartenbilder ausliefern, die App nutzt die Sammelbilder.
            if f.startswith('.') or (d == 'posters' and (base in kraft or (base.rsplit('-', 1)[-1] in ('start', 'ende') and base.rsplit('-', 1)[0] in kraft))):
                continue
            src = os.path.join(dp, f); rel = os.path.relpath(src, root).replace(os.sep, '/')
            if rel == 'js/data/assets.js': continue                      # wird unten mit den Kurzcodes neu geschrieben
            if d in ('posters', 'videos'):
                # Kurzcode des Inhalts in den Dateinamen: Eine geänderte Datei bekommt einen neuen Namen und wird sicher neu geladen.
                code = hashlib.sha256(open(src, 'rb').read()).hexdigest()[:8]; codes[rel] = code
                stem, ext = rel.rsplit('.', 1); rel = f'{stem}.{code}.{ext}'
            dst = os.path.join(out, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst); n += 1; size += os.path.getsize(src)
shutil.copy2(os.path.join(root, 'index.html'), out); n += 1
src = open(os.path.join(root, 'js/data/assets.js'), encoding='utf-8').read()
assert 'export const ASSETS = {};' in src
open(os.path.join(out, 'js/data/assets.js'), 'w', encoding='utf-8').write(src.replace('export const ASSETS = {};', 'export const ASSETS = ' + json.dumps(codes, sort_keys=True, separators=(',', ':')) + ';')); n += 1
print(n, 'Dateien,', round(size / 1e6, 1), 'MB')
