"""Fasst docs/filme-mann.json und docs/filme-frau.json zu js/data/films.js zusammen (für die Qualitätsprüfung)."""
import json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = {}
for model in ('mann', 'frau'):
    log = json.load(open(os.path.join(root, 'docs', f'filme-{model}.json'), encoding='utf-8'))
    out[model] = {k: {'seconds': v['seconds'], 'motion': v['motion'], 'kb': v['kb']} for k, v in sorted(log.items())
                  if os.path.exists(os.path.join(root, 'videos', model, k + '.mp4'))}
head = ("// Erzeugt von tools/filme-liste.py aus den Protokollen von tools/film.py. Nicht von Hand ändern.\n"
        "// Je Figur und Übung: Länge des Films in Sekunden, gemessene Bildänderung in Prozent, Größe in KB.\n")
open(os.path.join(root, 'js', 'data', 'films.js'), 'w', encoding='utf-8').write(head + 'export const FILMS = ' + json.dumps(out, indent=1, ensure_ascii=False) + ';\n')
print({m: len(v) for m, v in out.items()}, 'Summe KB:', sum(f['kb'] for v in out.values() for f in v.values()))
