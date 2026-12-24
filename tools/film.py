"""Rendert die Bewegungsfilme: videos/<modell>/<übung>.mp4 und das Standbild posters/<modell>/<übung>-start.webp.
Schreibt außerdem docs/filme.json (Länge, Größe und gemessene Bildänderung je Übung) für die Qualitätsprüfung.

Aufruf:  python3 tools/film.py [mann|frau] [übung,übung,...]
"""
import base64, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model = sys.argv[1] if len(sys.argv) > 1 else 'mann'
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
port = 8797 if model == 'mann' else 8798
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.6)
os.makedirs(os.path.join(root, 'videos', model), exist_ok=True)
log_path = os.path.join(root, 'docs', f'filme-{model}.json')
log = json.load(open(log_path)) if os.path.exists(log_path) and only else {}
t0 = time.time()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        pg = b.new_page()
        pg.on('pageerror', lambda e: print('Fehler:', str(e)[:300], flush=True))
        pg.goto(f'http://127.0.0.1:{port}/tools/film.html?modell={model}')
        pg.wait_for_function('!!window.film', timeout=120000)
        for ex in pg.evaluate('window.film.ids'):
            if only and ex not in only: continue
            info = pg.evaluate('(id) => window.film.open(id)', ex)
            out = os.path.join(root, 'videos', model, ex + '.mp4')
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(info['fps']), '-c:v', 'mjpeg', '-i', '-',
                                   '-c:v', 'libx264', '-preset', 'medium', '-crf', '28', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-g', str(info['fps'] * 2), '-an', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
            n = 0
            while n < info['frames']:
                m = min(info['frames'], n + 8)
                for url in pg.evaluate('([a, b]) => window.film.frames(a, b)', [n, m]):
                    ff.stdin.write(base64.b64decode(url.split(',', 1)[1]))
                n = m
            ff.stdin.close(); ff.wait()
            for which in ('start', 'ende'):
                still = pg.evaluate('(w) => window.film.still(w)', which)
                if still: open(os.path.join(root, 'posters', model, f'{ex}-{which}.webp'), 'wb').write(base64.b64decode(still.split(',', 1)[1]))
            log[ex] = {'seconds': info['seconds'], 'frames': info['frames'], 'fps': info['fps'], 'kb': round(os.path.getsize(out) / 1024), 'motion': round(pg.evaluate('window.film.motion()') * 100, 2)}
            print(f"{model} {ex}: {info['seconds']} s, {log[ex]['kb']} KB, Bildänderung {log[ex]['motion']} %  ({time.time() - t0:.0f} s)", flush=True)
            json.dump(log, open(log_path, 'w'), indent=1, ensure_ascii=False)
        b.close()
finally:
    srv.terminate()
