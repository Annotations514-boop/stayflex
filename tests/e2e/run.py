"""Browser-Tests für Stay Flex 1.3 (Chrome; Live-3D über Software-Rendering, wo es geprüft wird).

Aufruf:  python3 tests/e2e/run.py [ordner-für-bilder]
         NUR=bibliothek,plan python3 tests/e2e/run.py     nur Tests, deren Name eines der Wörter enthält
         OHNE=jede_ python3 tests/e2e/run.py             ohne die langen Einzelprüfungen jeder Übung
"""
import json, os, re, subprocess, sys, time, traceback
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# WURZEL=<Ordner>: statt des Quellordners einen anderen Stand prüfen, zum Beispiel den aus tools/ausliefern.py.
SERVE = os.environ.get('WURZEL') or ROOT
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8795
URL = f'http://127.0.0.1:{PORT}/index.html'
NOW = '2026-12-21T09:30:00'   # ein Montag
TODAY = '2026-12-21'
CHROME = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']

VOICE_STUB = """
window.__gesagt = [];
window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
  getVoices: () => [{ lang: 'de-DE', name: 'Test', localService: true, default: true }],
  speak: (u) => { window.__gesagt.push(u.text); setTimeout(() => u.onend && u.onend(), 20); },
  cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, speaking: false, pending: false } });
"""

def ohne_code(u):
    """Ausgelieferte Filme und Bilder tragen einen Kurzcode im Namen (x.3fa9c1d2.mp4). Für Vergleiche wird er entfernt."""
    return re.sub(r'\.[0-9a-f]{8}\.(mp4|webp)', r'.\1', u)


def base(**extra):
    s = {'v': 2, 'onboarded': True, 'profile': {'name': 'Kim', 'model': 'mann'}, 'checkins': [], 'sessions': [], 'favorites': [], 'paused': {}, 'settings': {'minutes': 5}}
    s.update(extra)
    return s

def kraft(pg):
    """Reiter Übungen, Teil Kraft."""
    pg.evaluate("window.__mova.ui.exKind = 'kraft'"); go(pg, 'kraft')

CHECKIN = [{'date': TODAY, 'pain': 1, 'moods': ['gut'], 'areas': []}]

class Ctx:
    def __init__(self, browser, name):
        self.browser, self.name, self.errors = browser, name, []
    def open(self, state=None, size=(390, 844), key='mova.v1', init='', reduced=False, touch=True):
        ctx = self.browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, reduced_motion='reduce' if reduced else 'no-preference')
        pg = ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and self.errors.append(m.text[:300]))
        pg.on('pageerror', lambda e: self.errors.append('uncaught: ' + str(e)[:400]))
        script = f"window.__movaNow = '{NOW}';" + VOICE_STUB + init
        if state is not None:
            script += f"if (!sessionStorage.getItem('gesetzt')) {{ sessionStorage.setItem('gesetzt', '1'); localStorage.setItem('{key}', JSON.stringify({json.dumps(state)})); }}"
        pg.add_init_script(script)
        pg.goto(URL)
        pg.wait_for_selector('#app main:not(.lade)')
        self.pg = pg
        return pg
    def shot(self, tag):
        if SHOTS:
            self.pg.screenshot(path=os.path.join(SHOTS, f'{self.name}-{tag}.jpg'), type='jpeg', quality=78)

def app(pg, expr):
    return pg.evaluate(f"(() => {{ const app = window.__mova; return {expr}; }})()")

def go(pg, name, params=None):
    pg.evaluate("([n, p]) => window.__mova.go(n, p || {})", [name, params])
    pg.wait_for_timeout(150)

def ready(pg, sel='.figur', timeout=30000):
    """Wartet, bis der Film der Bewegung geladen ist und gezeigt werden kann."""
    pg.wait_for_selector(f"{sel}[data-quelle='film']", timeout=timeout)
    pg.wait_for_function("(sel) => { const v = document.querySelector(sel + ' video'); return !!v && v.readyState >= 2 && v.videoWidth > 0; }", arg=sel, timeout=timeout)
    pg.wait_for_timeout(500)   # das Einblenden des Films dauert 0,3 Sekunden

def live(pg, sel='.figur', timeout=40000):
    """Wartet, bis die Figur live in 3D gezeichnet wird."""
    pg.wait_for_selector(f"{sel}[data-quelle='3d']", timeout=timeout)
    pg.wait_for_timeout(300)

GRAB = """(sel) => { const f = document.querySelector(sel); if (!f) return null;
      const src = f.dataset.quelle === '3d' ? f.querySelector('canvas') : f.querySelector('video');
      const w = 108, h = 124, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.fillStyle = 'rgb(232,227,218)'; x.fillRect(0, 0, w, h); try { x.drawImage(src, 0, 0, w, h); } catch (e) { return null; }
      return x.getImageData(0, 0, w, h).data; }"""

def ink(pg, sel):
    """Anteil des Bildes (Film oder Live-3D), der sich vom Hintergrund abhebt: Dort ist die Figur."""
    return pg.evaluate("(sel) => { const d = (" + GRAB + ")(sel); if (!d) return 0; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 232) + Math.abs(d[i + 1] - 227) + Math.abs(d[i + 2] - 218) > 60) n++; return n / (d.length / 4); }", sel)

def picture(pg, sel):
    """Prüfsumme des gerade gezeigten Bildes der Figur."""
    return pg.evaluate("(sel) => { const d = (" + GRAB + ")(sel); if (!d) return -1; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + (d[i] >> 3)) >>> 0; return h; }", sel)

def film(pg, sel='.uebung > .player'):
    """Zustand des Films: Zeit, läuft er, wird er gezeigt, Länge."""
    return pg.evaluate("""(sel) => { const f = document.querySelector(sel + ' .figur'), v = f && f.querySelector('video'); if (!v) return null;
      return { t: v.currentTime, paused: v.paused, d: v.duration, rate: v.playbackRate, w: v.videoWidth, quelle: f.dataset.quelle, zeigt: f.dataset.zeigt, sichtbar: getComputedStyle(v).opacity === '1' }; }""", sel)

def poster_ok(pg, sel):
    """Das Vorschaubild ist geladen und sichtbar."""
    pg.wait_for_function("(sel) => { const i = document.querySelector(sel); return !!i && i.complete && i.naturalWidth > 0; }", arg=sel, timeout=15000)
    return pg.evaluate("(sel) => { const i = document.querySelector(sel); return getComputedStyle(i).opacity !== '0' && i.getBoundingClientRect().width > 20; }", sel)

def saved(pg):
    return json.loads(pg.evaluate("localStorage.getItem('mova.v1')"))

def overflow(pg):
    # Der Übergang beim Bildschirmwechsel verschiebt den Inhalt kurz zur Seite: erst messen, wenn er zu Ende ist.
    pg.wait_for_function("!document.querySelector('main > *') || getComputedStyle(document.querySelector('main > *')).animationName === 'none' || document.querySelector('main > *').getAnimations().every((a) => a.playState === 'finished')", timeout=3000)
    return pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1 || document.querySelector('main').scrollWidth > document.querySelector('main').clientWidth + 1")

def in_view(pg, sel):
    """Ganz im sichtbaren Bereich und nicht von etwas anderem (z. B. der Navigation) verdeckt."""
    return pg.evaluate("""(sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect();
      if (!(r.top >= 0 && r.bottom <= window.innerHeight + 1 && r.width > 0)) return false;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && (hit === e || e.contains(hit)); }""", sel)

def start_training(pg):
    pg.click('#uebung-start')
    pg.wait_for_function("window.__mova.ui.stage && window.__mova.ui.stage.mode === 'training'")

def finish_exercise(pg):
    """Springt kurz vor das Ende der laufenden Übung und wartet, bis sie durch ist."""
    idx = app(pg, 'app.ui.session ? app.ui.session.index : -1')
    pg.evaluate("window.__mova.ui.stage.seek(window.__mova.ui.stage.total - 0.3); if (!window.__mova.ui.stage.playing) window.__mova.ui.stage.play();")
    pg.wait_for_function("(i) => { const s = window.__mova.ui.session; return !s || s.phase !== 'uebung' || s.index !== i; }", arg=idx, timeout=15000)

def swipe(pg, dx):
    pg.evaluate("""(dx) => { const el = document.querySelector('main'); const x0 = dx > 0 ? 60 : 320, y = 420;
      const t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
      el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(x0)], changedTouches: [t(x0)], bubbles: true }));
      el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(x0 + dx)], bubbles: true })); }""", dx)
    pg.wait_for_timeout(200)

TESTS = []
def test(fn):
    TESTS.append(fn)
    return fn

# ---------------------------------------------------------------------------

@test
def einstieg_name_figur_dashboard(c):
    pg = c.open()
    assert pg.is_visible('#onb-weiter')
    ready(pg, '.einstieg .figur')
    assert ink(pg, '.einstieg .figur') > 0.03, 'die Figur im Einstieg ist leer'
    pg.fill('#onb-name', 'Alex')
    pg.click('#onb-figur-1')
    pg.wait_for_function("window.__mova.state.profile.model === 'frau'")
    assert pg.input_value('#onb-name') == 'Alex', 'der Name geht beim Wechsel der Figur verloren'
    pg.click('#onb-weiter')
    pg.wait_for_selector('#bereiche')
    assert 'Alex' in pg.text_content('h1')
    assert in_view(pg, '#bereich-nacken'), 'die Übungen sind auf der Startseite nicht sofort sichtbar'
    assert poster_ok(pg, '#bereich-nacken img.poster')
    s = saved(pg)
    assert s['onboarded'] and s['profile'] == {'name': 'Alex', 'model': 'frau'}
    c.shot('dashboard')

@test
def film_der_bewegung_laeuft_von_selbst(c):
    pg = c.open(base(checkins=CHECKIN))
    seen = []
    pg.on('request', lambda r: seen.append(r.url.split('/', 3)[3]))
    assert not pg.query_selector('.spalte.start video') and not pg.query_selector('svg .glied'), 'auf der Startseite läuft ein Film oder es gibt noch eine Strichfigur'
    go(pg, 'bibliothek'); pg.click('#ueb-arme-vor-heben')
    ready(pg, '.uebung > .player .figur')
    f0 = film(pg); t0 = app(pg, 'app.ui.stage.time'); p0 = picture(pg, '.uebung > .player .figur')
    assert f0['quelle'] == 'film' and f0['zeigt'] == 'film' and f0['sichtbar'] and not f0['paused'] and abs(f0['d'] - 10) < 0.2, f0
    pg.wait_for_timeout(2600)
    f1 = film(pg); t1 = app(pg, 'app.ui.stage.time'); p1 = picture(pg, '.uebung > .player .figur')
    assert t1 > t0 + 1.5 and (f1['t'] - f0['t']) % 10 > 1.5, 'der Film läuft nicht'
    assert p0 != p1, 'das Bild der Figur ändert sich nicht'
    assert pg.is_hidden('#p-hinweis'), 'ein laufender Film darf nicht als Vorschaubild gekennzeichnet sein'
    # Film und Ansage laufen zusammen: Die Zeit im Film entspricht der Uhr des Players.
    drift = abs(((film(pg)['t'] - app(pg, 'app.ui.stage.time')) + 5) % 10 - 5)
    assert drift < 0.6, f'Film und Ansage laufen auseinander: {drift}'
    labels, captions, steps = set(), set(), set()
    for _ in range(26):
        labels.add(pg.text_content('#p-phase')); captions.add(pg.text_content('#schritt').strip())
        steps.add(pg.evaluate("document.querySelector('#ablauf li.aktuell')?.textContent || ''")); pg.wait_for_timeout(450)
    assert {'Bewegung', 'Endposition', 'Zurück'} <= labels, labels
    assert len(captions) >= 2 and all(len(t) > 10 for t in captions), captions
    assert {'1Heben', '2Senken'} <= steps, steps
    total = app(pg, 'app.ui.stage.total')
    pg.evaluate("window.__mova.ui.stage.seek(window.__mova.ui.stage.total - 0.25)")
    pg.wait_for_timeout(900)
    assert app(pg, 'app.ui.stage.time') < total - 0.3 and app(pg, 'app.ui.stage.mode') == 'vorschau', 'die Vorschau läuft nicht als Schleife'
    assert not any('vendor/' in u or 'models/' in u or 'studio.js' in u for u in seen), 'für den Film wird 3D geladen'
    c.shot('vorschau')

@test
def uebergang_ins_training_ohne_neuaufbau(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'bibliothek'); pg.click('#ueb-knie-strecken-sitz')
    ready(pg, '.uebung > .player .figur')
    pg.evaluate("window.__film = document.querySelector('.uebung > .player video')")
    pg.wait_for_timeout(1500)
    start_training(pg)
    assert pg.evaluate("window.__film === document.querySelector('.uebung > .player video') && window.__film.isConnected"), 'das Bild wurde neu aufgebaut'
    assert pg.get_attribute('.uebung', 'data-zustand') == 'training'
    pg.wait_for_timeout(1300)
    # Einstieg: Die Ausgangsposition steht als Standbild, mit Beschreibung.
    f = film(pg)
    assert f['zeigt'] == 'bild' and f['paused'] and pg.text_content('#p-phase') == 'Ausgangsposition', f
    assert pg.text_content('#timer') != '1:00' and len(pg.text_content('#schritt').strip()) > 20, 'Timer oder Ansage laufen nicht'
    assert in_view(pg, '#uebung-pause') and in_view(pg, '#uebung-naechste') and in_view(pg, '#timer') and in_view(pg, '#schritt'), 'die Steuerung passt nicht auf einen Bildschirm'
    assert 'Danach' in pg.text_content('#als-naechstes')
    # In der Bewegung läuft der Film, im Takt der Uhr.
    intro = app(pg, 'app.ui.stage.info().seg.t1')
    pg.evaluate("(t) => window.__mova.ui.stage.seek(t)", intro + 2.0); pg.wait_for_timeout(1500)
    f = film(pg); t = app(pg, 'app.ui.stage.time')
    assert f['zeigt'] == 'film' and f['sichtbar'] and not f['paused'], f
    assert abs(((f['t'] - (t - intro)) + 8) % 16 - 8) < 0.6, (f, t, intro)
    assert 'Wiederholung 1 von 3' in pg.text_content('#wdh'), pg.text_content('#wdh')
    pg.click('#uebung-pause'); t = app(pg, 'app.ui.stage.time'); pg.wait_for_timeout(700)
    assert abs(app(pg, 'app.ui.stage.time') - t) < 0.05 and film(pg)['paused'], 'Pause hält nicht an'
    pg.click('#uebung-pause'); pg.wait_for_timeout(700)
    assert app(pg, 'app.ui.stage.time') > t + 0.3 and not film(pg)['paused']
    # Übung wiederholen: beginnt von vorn.
    pg.click('#uebung-wiederholen'); pg.wait_for_timeout(400)
    assert app(pg, 'app.ui.stage.time') < 1.2 and app(pg, 'app.ui.stage.playing') and pg.text_content('#p-phase') == 'Ausgangsposition'
    pg.click('#uebung-abbrechen'); assert pg.is_visible('.dialog')
    pg.click('#dialog-0'); pg.wait_for_timeout(300)
    assert app(pg, 'app.ui.stage.playing'), 'nach „Weitermachen“ läuft es nicht weiter'
    c.shot('training')

@test
def buehne_zeitlupe_blickwinkel_vollbild(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'bibliothek'); pg.click('#ueb-schultern-kreisen')
    ready(pg, '.uebung > .player .figur')
    pg.click('#p-play'); assert not app(pg, 'app.ui.stage.playing')
    pg.wait_for_timeout(300); assert film(pg)['paused']
    pg.click('#p-play'); assert app(pg, 'app.ui.stage.playing')
    # Tempo: ein Tipp schaltet weiter, normal -> doppelt -> halb -> drei Viertel -> normal.
    assert pg.text_content('#p-tempo') == '1×'
    pg.click('#p-tempo')
    assert pg.text_content('#p-tempo') == '2×' and 'schneller' in pg.get_attribute('#p-tempo', 'aria-label')
    t = app(pg, 'app.ui.stage.time'); pg.wait_for_timeout(1500); d = app(pg, 'app.ui.stage.time') - t
    assert 2.3 < d < 3.8, f'doppeltes Tempo stimmt nicht: {d}'
    assert film(pg)['rate'] == 2, 'der Film läuft nicht doppelt so schnell'
    pg.click('#p-tempo')
    assert '0,5' in pg.text_content('#p-tempo')
    t = app(pg, 'app.ui.stage.time'); pg.wait_for_timeout(2000); d = app(pg, 'app.ui.stage.time') - t
    assert 0.6 < d < 1.45, f'Zeitlupe stimmt nicht: {d}'
    assert film(pg)['rate'] == 0.5, 'der Film läuft nicht in Zeitlupe'
    pg.click('#p-tempo'); assert '0,75' in pg.text_content('#p-tempo')
    pg.click('#p-tempo'); assert pg.text_content('#p-tempo') == '1×' and app(pg, 'app.state.settings.speed') == 1
    # Anderer Blickwinkel: Erst jetzt wird das 3D-Modell geladen, die Bewegung wird dann live gezeichnet.
    assert pg.evaluate("performance.getEntriesByType('resource').filter((r) => r.name.includes('vendor/') || r.name.includes('models/')).length") == 0, '3D wird geladen, bevor jemand den Blickwinkel wechselt'
    cams, pics = [pg.get_attribute('#p-ansicht', 'data-kamera')], []
    pg.click('#p-play')
    pg.click('#p-ansicht'); live(pg, '.uebung > .player .figur')
    cams.append(pg.get_attribute('#p-ansicht', 'data-kamera')); pics.append(picture(pg, '.uebung > .player .figur'))
    assert ink(pg, '.uebung > .player .figur') > 0.03, 'die Figur wird in 3D nicht gezeichnet'
    for _ in range(4):
        pg.click('#p-ansicht'); pg.wait_for_timeout(1100)
        cams.append(pg.get_attribute('#p-ansicht', 'data-kamera')); pics.append(picture(pg, '.uebung > .player .figur'))
    assert len(set(cams)) >= 5, cams
    assert len(set(pics)) >= 5, 'der Blickwinkel wechselt, das Bild aber nicht'
    pg.click('#p-play'); p0 = picture(pg, '.uebung > .player .figur'); pg.wait_for_timeout(1500)
    assert picture(pg, '.uebung > .player .figur') != p0, 'in 3D bewegt sich die Figur nicht'
    pg.click('#p-vollbild')
    box = pg.evaluate("(() => { const r = document.querySelector('.uebung > .player').getBoundingClientRect(); return [r.width, r.height]; })()")
    assert 'vollbild' in pg.get_attribute('.uebung', 'class') and box[0] >= 388 and box[1] > 600, box
    c.shot('vollbild')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    assert 'vollbild' not in pg.get_attribute('.uebung', 'class')
    pg.click('#p-neustart'); pg.wait_for_timeout(300)
    assert app(pg, 'app.ui.stage.time') < 1.5

@test
def ganze_einheit_mit_checkin_und_rueckmeldung(c):
    pg = c.open(base())
    pg.click('#start')
    pg.wait_for_selector('#ci-speichern')
    assert pg.is_disabled('#ci-speichern')
    pg.click('#ci-pain-2'); pg.click('#ci-mood-0'); pg.click('#ci-speichern')
    pg.wait_for_selector('#uebung-start')
    n = app(pg, 'app.ui.session.plan.items.length')
    assert n >= 3 and pg.query_selector_all('#einheit-fortschritt span').__len__() == n
    start_training(pg); finish_exercise(pg)
    pg.wait_for_selector('#uebung-warten:not([hidden])')
    assert 'Startet in' in pg.text_content('#uebung-start')
    pg.wait_for_function("window.__mova.ui.stage && window.__mova.ui.stage.mode === 'training'", timeout=9000)
    for _ in range(n - 1):
        if app(pg, 'app.ui.session.phase') != 'uebung': break
        if app(pg, 'app.ui.stage.mode') != 'training': pg.click('#uebung-start')
        finish_exercise(pg); pg.wait_for_timeout(200)
    pg.wait_for_selector('#nach-fertig')
    assert pg.is_disabled('#nach-fertig')
    pg.click('#nach-pain-1'); pg.click('#nach-aenderung-0'); pg.click('#nach-bew-3'); pg.click('#nach-fertig')
    pg.wait_for_selector('#abschluss-start')
    # Lob nach der Einheit: ein Wort aus der Liste, Zeichen mit Funken, kein Druck.
    lob = pg.inner_text('#abschluss-lob'); assert lob in ['Gut gemacht!', 'Klasse!', 'Stark!', 'Super gemacht!', 'Sehr gut!', 'Toll gemacht!', 'Prima!', 'Bravo!'], lob
    assert len(pg.query_selector_all('.abschluss .lob-funke')) == 8 and pg.is_visible('.abschluss .lob-haken') and pg.is_visible('#abschluss-satz')
    assert not any(w in pg.inner_text('.abschluss').lower() for w in ['serie', 'punkte', 'rekord', 'tage in folge'])
    c.shot('abschluss')
    pg.click('#abschluss-start'); pg.wait_for_selector('#woche-zahlen')
    s = saved(pg)['sessions'][-1]
    assert s['completed'] and s['tolerated'] and len(s['items']) == n and s['post']['mobility'] == 4 and s['pre']['pain'] == 2, s
    assert '1 Einheit' in pg.text_content('#woche-zahlen')

@test
def naechste_und_vorherige_uebung(c):
    pg = c.open(base(checkins=CHECKIN))
    pg.click('#start'); pg.wait_for_selector('#uebung-start')
    first = app(pg, 'app.ui.session.plan.items[0].id')
    start_training(pg); pg.wait_for_timeout(600)
    pg.click('#uebung-naechste')
    pg.wait_for_function("window.__mova.ui.session.index === 1 && window.__mova.ui.stage && window.__mova.ui.stage.mode === 'training'")
    assert '2 von' in pg.text_content('#uebung-zaehler')
    pg.click('#uebung-vorige')
    pg.wait_for_function("window.__mova.ui.session.index === 0 && window.__mova.ui.stage && window.__mova.ui.stage.mode === 'training'")
    assert app(pg, 'app.ui.session.plan.items[0].id') == first
    pg.wait_for_timeout(1500); t = app(pg, 'app.ui.stage.time')
    pg.click('#uebung-vorige'); pg.wait_for_timeout(300)
    assert app(pg, 'app.ui.stage.time') < t, 'bei der ersten Übung beginnt „Vorherige“ nicht von vorn'

@test
def alternativen_und_tausch(c):
    pg = c.open(base(checkins=CHECKIN))
    pg.click('#start'); pg.wait_for_selector('#uebung-start')
    before = app(pg, 'app.ui.session.plan.items.map((i) => i.id)')
    pg.click('#andere-uebung'); pg.wait_for_selector('#alternativen .karte')
    alt = pg.get_attribute('#alternativen .karte', 'id').replace('alt-', '')
    assert alt not in before, 'eine Alternative ist schon Teil der Einheit'
    old, new = app(pg, f"app.ex('{before[0]}')"), app(pg, f"app.ex('{alt}')")
    assert new['intensity'] <= old['intensity'] or new['category'] in ('atmung', 'entspannung')
    pg.click(f'#alt-{alt}'); pg.wait_for_timeout(400)
    after = app(pg, 'app.ui.session.plan.items.map((i) => i.id)')
    assert after[0] == alt and after[1:] == before[1:], (before, after)
    assert new['name'] in pg.text_content('#uebung-name')
    c.shot('getauscht')
    # einzelne Übung: die Alternative wird geöffnet
    go(pg, 'bibliothek'); pg.click('#ueb-nacken-neigen'); pg.click('#reiter-alternativen'); pg.wait_for_selector('#alternativen .karte')
    ids = pg.evaluate("[...document.querySelectorAll('#alternativen .karte')].map((k) => k.id.slice(4))")
    assert 1 <= len(ids) <= 3 and all(app(pg, f"app.ex('{i}').category") == 'nacken' or 'nacken' in app(pg, f"app.ex('{i}').areas") for i in ids[:1]), ids
    pg.click(f'#alt-{ids[0]}'); pg.wait_for_timeout(300)
    assert app(pg, 'app.ui.session.plan.items[0].id') == ids[0] and app(pg, 'app.ui.session.single')

@test
def tut_nicht_gut_pausiert_die_uebung(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'bibliothek'); pg.click('#ueb-knie-heben-sitz'); start_training(pg); pg.wait_for_timeout(400)
    pg.click('#uebung-abbrechen'); pg.click("text=Sie tut mir nicht gut")
    pg.wait_for_selector('#abschluss-start'); pg.click('#abschluss-start')
    s = saved(pg)
    assert 'knie-heben-sitz' in s['paused'] and s['sessions'][-1]['tolerated'] is False
    go(pg, 'bibliothek')
    assert 'Pausiert' in pg.text_content('#ueb-knie-heben-sitz')
    for i in range(12):
        ids = app(pg, f"(() => {{ window.__movaNow = '2026-12-{22 + i % 8}T10:00:00'; return 0; }})()")
    plans = pg.evaluate("""async () => { const { composeSession } = await import('./js/core/composer.js'); const a = window.__mova; const out = [];
      for (let d = 1; d <= 20; d++) { const s = composeSession({ exercises: a.exercises(), state: a.state, checkin: null, date: '2027-01-' + String(d).padStart(2, '0'), slot: 'tag', minutes: 10 }); out.push(...(s.items || s.optional?.items || []).map((i) => i.id)); } return out; }""")
    assert 'knie-heben-sitz' not in plans
    pg.click('#ueb-knie-heben-sitz'); pg.click('#wieder-frei'); pg.click('#dialog-1'); pg.wait_for_selector('#uebung-start')
    assert 'knie-heben-sitz' not in saved(pg)['paused']

@test
def bibliothek_suche_filter_wissen(c):
    pg = c.open(base(checkins=CHECKIN, favorites=['kopf-drehen']))
    go(pg, 'bibliothek')
    assert len(pg.query_selector_all('#kacheln .karte')) == 30 and '30 Übungen' in pg.text_content('#treffer')
    assert not pg.query_selector('#ueb-koerperreise-sitz'), 'eine Übung ohne Bewegungsablauf steht in der Bibliothek'
    cats = pg.evaluate("[...document.querySelectorAll('.kategorien .chip')].map((c) => c.textContent)")
    assert cats == ['Alle', 'Atmung', 'Entspannung', 'Nacken', 'Schultern', 'Arme', 'Rücken', 'Hüfte', 'Beine', 'Ganzkörper', 'Mobilität'], cats
    pg.click('#suche'); pg.keyboard.type('nack', delay=40)
    n = len(pg.query_selector_all('#kacheln .karte'))
    assert 3 <= n < 12 and pg.evaluate("document.activeElement.id") == 'suche' and pg.input_value('#suche') == 'nack', n
    pg.fill('#suche', 'gibtesnicht'); assert 'keine Übung' in pg.text_content('#kacheln')
    pg.fill('#suche', ''); pg.click('#kat-mobilitaet')
    mob = pg.evaluate("[...document.querySelectorAll('#kacheln .karte')].map((k) => k.id.slice(4))")
    assert 'oberkoerper-drehen-sitz' in mob and 'schultern-kreisen' in mob and 'atem-liegen' not in mob
    pg.click('#kat-alle'); pg.click('#filter-auf'); pg.click('#f-pos-3')
    assert len(pg.query_selector_all('#kacheln .karte')) == 3
    pg.click('#f-pos-0'); pg.click('#f-level-2'); assert all(app(pg, f"app.ex('{k}').intensity") == 2 for k in pg.evaluate("[...document.querySelectorAll('#kacheln .karte')].map((k) => k.id.slice(4))"))
    pg.click('#f-level-0'); pg.click('#f-fav'); assert pg.evaluate("[...document.querySelectorAll('#kacheln .karte')].map((k) => k.id)") == ['ueb-kopf-drehen']
    pg.click('#f-fav'); pg.wait_for_timeout(400)
    assert poster_ok(pg, '#ueb-atem-ruhe-sitz img.poster') and not pg.query_selector('#kacheln canvas'), 'Karten zeigen Vorschaubilder, kein 3D'
    c.shot('bibliothek')
    pg.click('#ueb-arme-vor-heben'); pg.wait_for_selector('#anleitung')
    assert pg.text_content('#uebung-name') == 'Arme nach vorn heben, unter Schulterhöhe'
    parts = pg.evaluate("[...document.querySelectorAll('#anleitung > section[id]')].map((e) => [e.id, e.querySelector('h3').textContent, e.textContent.length])")
    assert [x[0] for x in parts] == ['anl-wofuer', 'anl-start', 'anl-ablauf', 'anl-achten', 'anl-dauer', 'anl-atmung', 'anl-abschluss'], parts
    assert [x[1] for x in parts] == ['Wofür die Übung gedacht ist', 'Ausgangsposition', 'Bewegungsablauf', 'Worauf du achten musst', 'Dauer und Wiederholungen', 'Atmung', 'Abschluss'] and all(x[2] > 40 for x in parts), parts
    assert pg.evaluate("[...document.querySelectorAll('#anl-start dt')].map((e) => e.textContent)") == ['Haltung', 'Füße', 'Beine', 'Hände und Arme', 'Rücken und Kopf']
    pg.evaluate("document.querySelector('#anl-ablauf').scrollIntoView()")
    assert poster_ok(pg, '#anl-ablauf .haltung:nth-child(1) img') and poster_ok(pg, '#anl-ablauf .haltung:nth-child(2) img') and len(pg.query_selector_all('#anl-ablauf ol li')) >= 3
    dauer = pg.text_content('#anl-dauer')
    assert '5-mal' in dauer and '10 Sekunden' in dauer and '1:02 Minuten' in dauer, dauer
    assert 'unter Schulterhöhe' in pg.text_content('#anl-achten') and 'Senke die Arme' in pg.text_content('#anl-abschluss')
    pg.evaluate("document.querySelector('.fehlerbild').scrollIntoView()")
    assert poster_ok(pg, '.fehlerbild img') and 'Voraussetzung' in pg.text_content('#anleitung')
    meta = pg.text_content('#uebung-meta')
    assert all(w in meta for w in ['1:02 Min', 'Sanft aktiv', 'Im Sitzen']), meta
    pg.click('#favorit'); assert 'arme-vor-heben' in saved(pg)['favorites']
    pg.click('#reiter-wissen'); pg.wait_for_selector('#koerperwissen .punkt'); assert poster_ok(pg, '#koerperwissen .koerper img')
    assert len(pg.query_selector_all('#koerperwissen .koerper')) == 2 and len(pg.query_selector_all('#koerperwissen .punkt')) >= 4
    assert 'Schultermuskeln' in pg.text_content('#koerperwissen') and 'Schultergelenk' in pg.text_content('#koerperwissen')
    c.shot('koerperwissen')

@test
def koerperkarte_markieren_schonen_vergleichen(c):
    old = [{'date': '2026-12-15', 'region': 'ruecken-unten', 'intensity': 7, 'kind': 'dumpf'}, {'date': '2026-12-15', 'region': 'leiste-l', 'intensity': 2, 'kind': 'ziehend'}]
    pg = c.open(base(checkins=CHECKIN, bodymap=old))
    go(pg, 'koerperkarte'); pg.wait_for_selector('#kk-leiste-l'); assert poster_ok(pg, '.koerper img') and not pg.query_selector('.koerper canvas')
    pos = pg.evaluate("['leiste-l', 'leiste-r', 'kopf', 'fuss-l'].map((r) => { const b = document.getElementById('kk-' + r).getBoundingClientRect(), k = document.querySelector('.koerper').getBoundingClientRect(); return [(b.x + b.width / 2 - k.x) / k.width, (b.y + b.height / 2 - k.y) / k.height]; })")
    assert pos[0][0] > 0.5 > pos[1][0], 'links und rechts sind vertauscht (von vorn liegt die linke Körperseite im Bild rechts)'
    assert pos[2][1] < 0.2 and pos[3][1] > 0.85 and 0.4 < pos[0][1] < 0.6, pos
    pg.click('#kk-leiste-l'); pg.wait_for_selector('#kk-speichern')
    assert pg.is_disabled('#kk-speichern') and 'Leiste links' in pg.text_content('#dialog-titel')
    pg.click('#kk-staerke-6'); pg.click('#kk-art-0'); pg.click('#kk-speichern')
    pg.wait_for_selector('#kk-liste')
    assert '6 von 10 · Ziehend' in pg.text_content('#kk-liste')
    assert {'date': TODAY, 'region': 'leiste-l', 'intensity': 6, 'kind': 'ziehend'} in saved(pg)['bodymap']
    pg.wait_for_selector('#kk-leiste-l.mittel'); c.shot('vorn')
    pg.click('#kk-seite-1'); pg.wait_for_selector('#kk-ruecken-unten', timeout=30000)
    bp = pg.evaluate("['schulterblatt-l', 'schulterblatt-r'].map((r) => document.getElementById('kk-' + r).getBoundingClientRect().x)")
    assert bp[0] < bp[1], 'von hinten liegt die linke Körperseite im Bild links'
    pg.click('#kk-ruecken-unten'); pg.click('#kk-staerke-3'); pg.click('#kk-art-3'); pg.click('#kk-speichern'); pg.wait_for_timeout(300)
    cmp = pg.text_content('#kk-vergleich')
    assert 'Unterer Rücken' in cmp and '7 → 3 (weniger)' in cmp and '2 → 6 (mehr)' in cmp, cmp
    assert pg.query_selector('#kk-verlauf .funke'); c.shot('hinten')
    gate = app(pg, 'app.gate()')
    assert gate['blockedAreas'] == ['huefte'] and gate['gentleAreas'] == ['ruecken'] and gate['mode'] == 'sanft', gate
    pg.click('#kk-zeile-ruecken-unten'); pg.click('#kk-entfernen'); pg.wait_for_timeout(200)
    assert not any(e['region'] == 'ruecken-unten' and e['date'] == TODAY for e in saved(pg)['bodymap'])
    go(pg, 'checkin'); pg.wait_for_selector('#kk-liste'); assert pg.query_selector('#kk-seite-0') and 'von 10' in pg.text_content('#kk-liste')
    go(pg, 'heute'); pg.wait_for_selector('#start')
    items = pg.evaluate("""async () => { const { todaysPlan } = await import('./js/ui/launch.js'); return todaysPlan(window.__mova).plan.items.map((i) => window.__mova.ex(i.id).areas); }""")
    assert items and all('huefte' not in a for a in items), items
    pg.click('#warum'); assert 'Körperkarte' in pg.text_content('.dialog')

@test
def einschraenkungen_gelten_immer(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'ich'); pg.click('#ich-grenzen')
    pg.click('#grenze-stehen', force=True); pg.click('#grenze-liegen', force=True); pg.click('#grenze-arme-0'); pg.click('#grenze-bereich-0')
    l = saved(pg)['limits']
    assert l['noStanding'] and l['noLying'] and l['arms'] == 'keine' and l['avoidAreas'] == ['nacken'], l
    assert 'nicht angeboten' in pg.text_content('.hinweis-info') and 'ausgeblendet' in pg.text_content('.hinweis-info')
    plans = pg.evaluate("""async () => { const { composeSession } = await import('./js/core/composer.js'); const a = window.__mova; const out = [];
      for (const programId of [null, 'morgen', 'buero', 'sitzen', 'feierabend', 'abend', 'entspannung']) for (let d = 1; d <= 8; d++) {
        const s = composeSession({ exercises: a.exercises(), state: a.state, checkin: null, date: '2027-02-0' + d, slot: 'tag', minutes: 10, programId }); out.push(...(s.items || []).map((i) => i.id)); } return [...new Set(out)]; }""")
    assert plans, 'mit Einschränkungen entsteht keine Einheit mehr'
    for i in plans:
        ex = app(pg, f"app.ex('{i}')")
        assert ex['position'] == 'sitzen' and ex['armElevation'] == 'keine' and 'nacken' not in ex['areas'], i
    # Was nicht zu den Einschränkungen passt, wird nirgends angeboten: nicht in der Bibliothek, nicht auf der Startseite, nicht als Alternative.
    go(pg, 'bibliothek')
    shown = pg.evaluate("[...document.querySelectorAll('#kacheln .karte')].map((k) => k.id.slice(4))")
    assert shown and 'wadenheben-stand' not in shown and 'arme-vor-heben' not in shown and 'knie-fallen-liegen' not in shown and 'kopf-drehen' not in shown and 'atem-ruhe-sitz' in shown, shown
    for k in shown:
        ex = app(pg, f"app.ex('{k}')")
        assert ex['position'] == 'sitzen' and ex['armElevation'] == 'keine' and 'nacken' not in ex['areas'], k
    assert 'ausgeblendet' in pg.text_content('#ausgeblendet') and str(30 - len(shown)) in pg.text_content('#ausgeblendet')
    assert not pg.query_selector('#f-fit')
    go(pg, 'heute'); pg.wait_for_selector('#start')
    offered = set(app(pg, 'app.exercises().map(e => e.id)'))
    for k in app(pg, 'app.ui.route && [...document.querySelectorAll("#bereiche img.poster")].length') and pg.evaluate("async () => { const { todaysPlan } = await import('./js/ui/launch.js'); return todaysPlan(window.__mova).plan.items.map((i) => i.id); }"):
        assert k in offered, f'{k} steht trotz Einschränkung in der Einheit des Tages'
    # Über einen alten Favoriten oder den Verlauf erreichbar: Die Seite erklärt, warum die Übung nicht angeboten wird, und lässt sie nicht starten.
    pg.evaluate("import('./js/ui/launch.js').then((m) => m.openExercise(window.__mova, window.__mova.ex('wadenheben-stand')))")
    pg.wait_for_selector('#andere-uebung')
    assert 'Passt nicht zu deinen Einschränkungen' in pg.text_content('.uebung-vorschau') and not pg.query_selector('#uebung-start') and pg.query_selector('#zu-grenzen')
    pg.click('#reiter-alternativen'); pg.wait_for_timeout(300)
    for k in pg.evaluate("[...document.querySelectorAll('#alternativen .karte')].map((k) => k.id.slice(4))"):
        assert app(pg, f"app.ex('{k}').position") == 'sitzen', k

@test
def plan_woche_programme_routinen(c):
    pg = c.open(base(checkins=CHECKIN, weekPlan={'0': {'mode': 'programm', 'id': 'buero', 'minutes': 2}}))
    # Kein fester Wochenplan mehr: Ein früher gespeicherter Plan bestimmt die Einheit des Tages nicht.
    pg.wait_for_selector('#start'); assert 'Wochenplan' not in pg.text_content('#einheit-art') and pg.text_content('#einheit-titel') != 'Kurze Pause'
    pg.click('#nav-menue'); pg.wait_for_selector('#menue')
    assert [e.text_content() for e in pg.query_selector_all('#menue strong')] == ['Verlauf', 'Profil', 'Favoriten', 'Programme und Routinen', 'Einstellungen']
    pg.click('#menue-programme'); pg.wait_for_selector('#plan-programme')
    assert not pg.query_selector('#wochenplan') and not pg.query_selector('#plan-eigene') and not pg.is_visible('.leiste')
    pg.click('#zurueck'); pg.wait_for_selector('#menue'); pg.click('#menue-verlauf'); pg.wait_for_selector('#zahl-einheiten'); assert pg.inner_text('h1') == 'Verlauf'
    assert pg.inner_text('#zurueck').strip() == 'Zurück'
    pg.click('#zurueck'); pg.wait_for_selector('#menue'); pg.click('#menue-ich'); pg.wait_for_selector('#ich-name'); assert pg.inner_text('h1') == 'Profil'
    assert not pg.query_selector('#ich-favoriten') and not pg.query_selector('#ich-einstellungen') and not pg.query_selector('#ich-routinen'), 'Einträge stehen doppelt in Menü und Profil'
    pg.click('#zurueck'); pg.wait_for_selector('#menue'); assert not overflow(pg); c.shot('menue')
    # eigene Routine
    go(pg, 'plan'); pg.click('#routine-neu')
    pg.click('#routine-speichern'); assert 'Namen' in pg.text_content('.toast')
    pg.fill('#routine-name', 'Meine Runde'); pg.click('#routine-plus'); pg.wait_for_selector('#r-add-kopf-nicken')
    pg.click('#r-add-kopf-nicken'); pg.click('#r-add-atem-ruhe-sitz'); pg.click('#r-add-schultern-kreisen')
    assert pg.input_value('#routine-name') == 'Meine Runde'
    pg.click('#r-hoch-2'); pg.click('#r-weg-1')
    pg.click('#routine-speichern'); pg.wait_for_selector('#routinen-liste')
    r = saved(pg)['routines'][0]
    assert r['name'] == 'Meine Runde' and r['items'] == ['kopf-nicken', 'atem-ruhe-sitz'], r
    c.shot('plan')
    pg.click(f"#routine-start-{r['id']}"); pg.wait_for_selector('#uebung-start')
    assert app(pg, 'app.ui.session.plan.items.map((i) => i.id)') == r['items'] and app(pg, 'app.ui.session.plan.program.title') == 'Meine Runde'
    pg.click('#einheit-schliessen')
    go(pg, 'plan'); pg.click(f"#routine-edit-{r['id']}"); pg.click('#routine-loeschen'); pg.click('#dialog-1'); pg.wait_for_timeout(300)
    s = saved(pg); assert s['routines'] == []


@test
def wissen_fragen_und_muskeln(c):
    pg = c.open(base(checkins=CHECKIN))
    pg.click('#nav-wissen'); pg.wait_for_selector('#wissen-fragen')
    assert pg.inner_text('h1') == 'Wissen' and len(pg.query_selector_all('#wissen-fragen .frage')) == 7
    assert not pg.query_selector('.frage-text')
    pg.click('#frage-wie-oft'); assert '150 bis 300 Minuten' in pg.inner_text('.frage-text') and pg.get_attribute('#frage-wie-oft', 'aria-expanded') == 'true'
    pg.click('#frage-atmen'); assert len(pg.query_selector_all('.frage-text')) == 1 and 'Luft nicht an' in pg.inner_text('.frage-text')
    pg.click('#frage-atmen'); assert not pg.query_selector('.frage-text')
    text = pg.inner_text('#inhalt').lower()
    for bad in ['heilt', 'arzt', 'ärzt', 'schmerzen sind normal', 'garantiert']:
        assert bad not in text, bad
    assert len(pg.query_selector_all('#wissen-muskeln .frage')) >= 8
    c.shot('wissen')
    # Eine Muskelgruppe öffnet sich an Ort und Stelle: gleiche Seite, Leiste bleibt, kein Zurück-Knopf.
    pg.click('#muskel-nacken'); pg.wait_for_selector('#muskel-uebungen')
    assert pg.inner_text('h1') == 'Wissen' and pg.is_visible('.leiste') and not pg.query_selector('#zurueck') and app(pg, 'app.ui.route.params.muscle') is None
    assert pg.get_attribute('#muskel-nacken', 'aria-expanded') == 'true' and in_view(pg, '#muskel-nacken')
    ids = pg.evaluate("[...document.querySelectorAll('#muskel-uebungen .reihe')].map((e) => e.id.slice(3))")
    offered = set(app(pg, 'app.exercises().map((e) => e.id)'))
    assert ids and set(ids) <= offered, 'es werden Übungen gezeigt, die nicht angeboten werden'
    assert poster_ok(pg, f'#mu-{ids[0]} img.poster') and not overflow(pg)
    c.shot('wissen-muskel')
    other = pg.evaluate("[...document.querySelectorAll('#wissen-muskeln .frage-kopf')].map((e) => e.id).find((i) => i !== 'muskel-nacken')")
    pg.click('#' + other); assert len(pg.query_selector_all('#wissen-muskeln .frage-text')) == 1 and pg.get_attribute('#muskel-nacken', 'aria-expanded') == 'false'
    pg.click('#muskel-nacken'); pg.wait_for_selector('#muskel-uebungen')
    pg.click(f'#mu-{ids[0]}'); pg.wait_for_selector('#uebung-start'); pg.click('#einheit-schliessen'); pg.wait_for_selector('#muskel-uebungen')
    assert pg.get_attribute('#muskel-nacken', 'aria-expanded') == 'true', 'nach der Übung ist die Muskelgruppe wieder zu'

@test
def alltagsprogramme_starten(c):
    pg = c.open(base(checkins=CHECKIN))
    assert not pg.query_selector('#programme'), 'die Alltagsprogramme stehen noch auf der Startseite'
    go(pg, 'plan')
    assert len(pg.query_selector_all('#plan-programme .karte')) == 6
    pg.click('#plan-prog-entspannung'); pg.wait_for_selector('#uebung-start')
    items = app(pg, 'app.ui.session.plan.items.map((i) => app.ex(i.id).category)')
    assert items and all(k in ('atmung', 'entspannung') for k in items) and app(pg, 'app.ui.session.plan.program.title') == 'Kurze Entspannung'
    pg.click('#einheit-schliessen'); pg.wait_for_selector('#plan-programme')
    # ohne Check-in führt ein Programm erst durch den Check-in und startet danach von selbst
    pg2 = c.open(base())
    go(pg2, 'plan'); pg2.click('#plan-prog-sitzen'); pg2.wait_for_selector('#ci-speichern'); pg2.click('#ci-pain-0'); pg2.click('#ci-speichern')
    pg2.wait_for_selector('#uebung-start')
    assert app(pg2, 'app.ui.session.plan.program.title') == 'Nach langem Sitzen'
    # starke Schmerzen: kein Programm, nur die Atempause als Angebot
    pg3 = c.open(base(checkins=[{'date': TODAY, 'pain': 8, 'moods': [], 'areas': []}]))
    pg3.wait_for_selector('#ruhetag'); assert not pg3.query_selector('#start') and pg3.query_selector('#einheit-optional')
    assert in_view(pg3, '#ruhetag'), 'der Hinweis zum Ruhetag steht nicht oben'
    go(pg3, 'plan'); pg3.click('#plan-prog-morgen'); pg3.wait_for_timeout(300)
    assert app(pg3, 'app.ui.route.name') == 'heute' and 'Training aus' in pg3.text_content('.toast')
    c.shot('ruhetag')

@test
def verlauf_woche_monat_diagramme(c):
    ses = [{'id': 'a', 'date': '2026-12-08', 'program': 'Morgenroutine', 'items': [{'id': 'kopf-nicken'}], 'seconds': 300, 'completed': True, 'tolerated': True, 'post': {'mobility': 2}},
           {'id': 'b', 'date': TODAY, 'program': 'Kurze Pause', 'items': [{'id': 'arme-pendeln'}, {'id': 'gibt-es-nicht'}], 'seconds': 120, 'completed': True, 'tolerated': True, 'post': {'mobility': 4}}]
    pg = c.open(base(checkins=CHECKIN + [{'date': '2026-12-18', 'pain': 5, 'moods': [], 'areas': []}], sessions=ses, bodymap=[{'date': TODAY, 'region': 'nacken', 'intensity': 2, 'kind': None}]))
    go(pg, 'verlauf')
    assert [pg.text_content(f'#zahl-{k} strong') for k in ('einheiten', 'minuten', 'tage')] == ['1', '2', '1']
    for i in ('wochen-diagramm', 'dauer-diagramm', 'schmerz-diagramm', 'beweglichkeit-diagramm'):
        assert pg.query_selector(f'#{i}'), i
    assert 'Mo: 2 Min' in pg.get_attribute('#wochen-diagramm', 'aria-label').replace('21.12.', 'Mo') or '2 Min' in pg.get_attribute('#wochen-diagramm', 'aria-label')
    assert 'Kurze Pause' in pg.text_content('#historie') and 'Arme locker pendeln' in pg.text_content('#historie') and 'Nacken' in pg.text_content('.bereich-liste')
    pg.click('#spanne-1'); pg.wait_for_selector('#kalender')
    assert [pg.text_content(f'#zahl-{k} strong') for k in ('einheiten', 'minuten', 'tage')] == ['2', '7', '2']
    assert len(pg.query_selector_all('#kalender .gemacht')) == 2
    pg.click('#kal-zurueck'); assert pg.text_content('#zahl-einheiten strong') == '0'
    assert not overflow(pg); c.shot('verlauf')

@test
def inhalte_verwalten_ohne_code(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'ich'); pg.click('#ich-verwaltung')
    assert len(pg.query_selector_all('#vw-liste .reihe')) == 98
    pg.click('#vw-kopf-nicken'); pg.wait_for_selector('#vw-name')
    pg.fill('#vw-name', 'Nicken, ganz sanft'); pg.fill('#vw-schritte', 'Erster Schritt.\nZweiter Schritt.'); pg.fill('#vw-wdh', '3'); pg.click('#vw-stufe-1')
    assert pg.input_value('#vw-name') == 'Nicken, ganz sanft', 'Eingaben gehen beim Umschalten verloren'
    pg.click('#vw-speichern'); pg.wait_for_selector('#vw-liste')
    assert 'Geändert' in pg.text_content('#vw-kopf-nicken')
    ex = app(pg, "app.ex('kopf-nicken')")
    assert ex['name'] == 'Nicken, ganz sanft' and ex['steps'] == ['Erster Schritt.', 'Zweiter Schritt.'] and ex['intensity'] == 2 and ex['animation']['reps'] == 3 and ex['durationSec'] == 41, ex['durationSec']
    go(pg, 'bibliothek'); assert 'Nicken, ganz sanft' in pg.text_content('#ueb-kopf-nicken')
    pg.click('#ueb-kopf-nicken'); assert '0:41 Min' in pg.text_content('#uebung-meta') and 'Zweiter Schritt.' in pg.text_content('#anleitung')
    # deaktivieren
    go(pg, 'verwaltung'); pg.click('#vw-atem-liegen'); pg.click('#vw-aktiv', force=True); pg.click('#vw-speichern'); pg.wait_for_selector('#vw-liste')
    assert 'Aus' in pg.text_content('#vw-atem-liegen')
    go(pg, 'bibliothek'); assert not pg.query_selector('#ueb-atem-liegen') and '29 Übungen' in pg.text_content('#treffer')
    # zurücksetzen
    go(pg, 'verwaltung'); pg.click('#vw-kopf-nicken'); pg.click('#vw-zuruecksetzen'); pg.wait_for_selector('#vw-liste')
    assert app(pg, "app.ex('kopf-nicken').name") == 'Sanft nicken'
    # eigene Kategorie und eigene Übung
    pg.click('#vw-reiter-2'); pg.fill('#vw-kat-name', 'Für zwischendurch'); pg.click('#vw-kat-anlegen'); pg.wait_for_timeout(200)
    assert 'Für zwischendurch' in pg.text_content('#vw-kategorien')
    pg.click('#vw-reiter-1'); pg.fill('#vw-neu-name', 'Mein Schulterkreis'); pg.select_option('#vw-neu-vorlage', 'schultern-kreisen'); pg.click('#vw-neu-anlegen')
    pg.wait_for_selector('#vw-vorlage'); ready(pg, '.vw-vorschau .figur'); assert ink(pg, '.vw-vorschau .figur') > 0.03
    assert 'vollständig' in pg.text_content('#vw-pruefung') and len(pg.query_selector_all('#vw-pruefung li.ok')) == 8
    pg.select_option('#vw-kategorie', 'eigen-fuer-zwischendurch'); pg.fill('#vw-ziel', 'Kurz lockern.'); pg.click('#vw-speichern'); pg.wait_for_selector('#vw-liste')
    c.shot('verwaltung')
    cu = saved(pg)['content']['custom'][0]
    assert cu['id'] == 'eigen-mein-schulterkreis' and cu['template'] == 'schultern-kreisen' and cu['category'] == 'eigen-fuer-zwischendurch', cu
    go(pg, 'bibliothek'); assert pg.query_selector('#kat-eigen-fuer-zwischendurch')
    pg.click('#ueb-eigen-mein-schulterkreis'); ready(pg, '.uebung > .player .figur'); start_training(pg); pg.wait_for_timeout(800)
    assert app(pg, 'app.ui.stage.time') > 0.3 and 'Eigene Übung' in pg.text_content('.uebung-info')
    go(pg, 'verwaltung'); pg.click('#vw-reiter-0'); pg.click('#vw-eigen-mein-schulterkreis'); pg.click('#vw-loeschen'); pg.click('#dialog-1'); pg.wait_for_selector('#vw-liste')
    assert saved(pg)['content']['custom'] == [] and len(pg.query_selector_all('#vw-liste .reihe')) == 98
    # Die Körperreise zeigt keine Bewegung: In der Verwaltung steht sie als unvollständig, mit dem Punkt, der fehlt.
    assert 'Unvollständig' in pg.text_content('#vw-koerperreise-sitz') and '96 in der App' in pg.text_content('main')   # 98, ohne die Körperreise und ohne die oben ausgeschaltete Übung
    pg.click('#vw-koerperreise-sitz'); pg.wait_for_selector('#vw-pruefung')
    assert pg.evaluate("[...document.querySelectorAll('#vw-pruefung li.fehlt')].map((e) => e.textContent)") == ['FehltBewegung im Film erkennbar']

@test
def audio_coach_stimme_signale_untertitel(c):
    signal = "window.__toene = 0; const AC = window.AudioContext; window.AudioContext = class extends AC { createOscillator() { window.__toene++; return super.createOscillator(); } };"
    pg = c.open(base(checkins=CHECKIN, settings={'minutes': 5, 'voice': True, 'signals': True}), init=signal)
    go(pg, 'bibliothek'); pg.click('#ueb-fuesse-wippen-sitz'); ready(pg, '.uebung > .player .figur')
    pg.wait_for_timeout(1500); assert pg.evaluate('window.__gesagt.length') == 0, 'in der Vorschau wird gesprochen'
    start_training(pg); pg.wait_for_timeout(600)
    said = pg.evaluate('window.__gesagt')
    assert said and said[0] == app(pg, "app.ex('fuesse-wippen-sitz').animation.intro.caption"), said
    pg.evaluate("window.__mova.ui.stage.seek(5.6)"); pg.wait_for_timeout(1400)
    assert len(pg.evaluate('window.__gesagt')) >= 2 and pg.evaluate('window.__toene') >= 1, 'Ansage oder Signalton beim Phasenwechsel fehlt'
    assert pg.text_content('#schritt').strip() and pg.is_visible('#schritt')
    pg.click('#uebung-untertitel'); assert not pg.is_visible('#schritt') and saved(pg)['settings']['captions'] is False
    pg.click('#uebung-untertitel'); assert pg.is_visible('#schritt')
    pg.click('#uebung-stimme'); pg.click('#uebung-signal'); s = saved(pg)['settings']
    assert s['voice'] is False and s['signals'] is False
    n = pg.evaluate('window.__gesagt.length'); t = pg.evaluate('window.__toene')
    pg.evaluate("window.__mova.ui.stage.seek(9.8)"); pg.wait_for_timeout(1200)
    assert pg.evaluate('window.__gesagt.length') == n and pg.evaluate('window.__toene') == t, 'ausgeschaltet wird weiter gesprochen oder gepiept'
    go(pg, 'einstellungen'); assert pg.query_selector('#set-signale') and pg.query_selector('#set-untertitel') and pg.query_selector('#set-stimme')

@test
def einstellungen_daten_uebersicht(c):
    pg = c.open(base(checkins=CHECKIN, favorites=['kopf-nicken']))
    go(pg, 'ich'); pg.click('#ich-figur-1'); pg.wait_for_function("window.__mova.state.profile.model === 'frau'")
    pg.fill('#ich-name', 'Robin'); assert saved(pg)['profile'] == {'name': 'Robin', 'model': 'frau'}
    go(pg, 'menue'); pg.click('#menue-favoriten'); pg.wait_for_selector('#kacheln'); assert pg.evaluate("[...document.querySelectorAll('#kacheln .karte')].map((k) => k.id)") == ['ueb-kopf-nicken']
    assert poster_ok(pg, '#ueb-kopf-nicken img.poster') and '/frau/' in pg.get_attribute('#ueb-kopf-nicken img.poster', 'src')
    pg.click('#ueb-kopf-nicken'); ready(pg, '.uebung > .player .figur'); assert ink(pg, '.uebung > .player .figur') > 0.03, 'die zweite Figur wird nicht gezeigt'
    assert '/frau/' in pg.evaluate("performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.includes('videos/')).pop()")
    go(pg, 'ich')
    c.shot('frau')
    go(pg, 'einstellungen'); pg.click('#set-schrift', force=True); pg.click('#set-kontrast', force=True)
    assert pg.get_attribute('html', 'data-schrift') == 'gross' and pg.get_attribute('html', 'data-kontrast') == 'hoch' and not overflow(pg)
    pg.click('#rem-morgen', force=True); assert saved(pg)['settings']['reminders']['morgen']['on']
    go(pg, 'bericht'); assert len(pg.query_selector_all('.bericht section')) >= 3
    pdf = pg.evaluate("""async () => { const r = await import('./js/core/report.js'); const c = await import('./js/core/catalog.js'); const a = window.__mova;
      const out = r.reportToPdf(r.buildReport(a.state, a.today(), c.exerciseById(a.state))); const bytes = out instanceof Uint8Array ? out : new TextEncoder().encode(String(out)); return [String.fromCharCode(...bytes.slice(0, 5)), bytes.length]; }""")
    assert pdf[0] == '%PDF-' and pdf[1] > 800, pdf
    go(pg, 'einstellungen'); pg.click('#daten-loeschen'); pg.click('#dialog-1'); pg.wait_for_selector('#onb-weiter')
    assert pg.evaluate("localStorage.getItem('mova.v1')") is None

@test
def wischen_zurueck_und_vor(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'uebungen'); go(pg, 'ich'); go(pg, 'grenzen')
    swipe(pg, 200); assert app(pg, 'app.ui.route.name') == 'ich'
    swipe(pg, 200); assert app(pg, 'app.ui.route.name') == 'heute'
    swipe(pg, -200); assert app(pg, 'app.ui.route.name') == 'ich'
    go(pg, 'bibliothek'); pg.click('#ueb-kopf-nicken'); pg.wait_for_selector('#uebung-start')
    start_training(pg); swipe(pg, 200); assert app(pg, 'app.ui.route.name') == 'einheit', 'Wischen verlässt das laufende Training'

@test
def reduzierte_bewegung(c):
    pg = c.open(base(checkins=CHECKIN), reduced=True)
    go(pg, 'bibliothek')
    assert pg.evaluate("getComputedStyle(document.querySelector('main > *')).animationName") == 'none', 'bei reduzierter Bewegung gleitet der Bildschirm trotzdem herein'
    pg.click('#ueb-kopf-drehen'); ready(pg, '.uebung > .player .figur')
    assert not app(pg, 'app.ui.stage.playing') and film(pg)['paused'] and ink(pg, '.uebung > .player .figur') > 0.04, 'bei reduzierter Bewegung läuft etwas von selbst oder das Bild fehlt'
    start_training(pg); pg.wait_for_timeout(800); assert app(pg, 'app.ui.stage.playing') and app(pg, 'app.ui.stage.time') > 0.3
    pg2 = c.open(base(checkins=CHECKIN, settings={'minutes': 5, 'autoPreview': False}))
    go(pg2, 'bibliothek'); pg2.click('#ueb-kopf-drehen'); ready(pg2, '.uebung > .player .figur'); assert not app(pg2, 'app.ui.stage.playing')

NO_WEBGL = "const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); };"

@test
def ohne_webgl_laeuft_der_film(c):
    # Das Gerät kann kein WebGL. Die Bewegung muss trotzdem zu sehen sein: Der Film braucht kein 3D.
    pg = c.open(base(checkins=CHECKIN), init=NO_WEBGL)
    go(pg, 'bibliothek'); pg.click('#ueb-kopf-nicken'); ready(pg, '.uebung > .player .figur'); assert not film(pg)['paused']
    p0 = picture(pg, '.uebung > .player .figur'); pg.wait_for_timeout(1800)
    assert picture(pg, '.uebung > .player .figur') != p0, 'ohne WebGL bewegt sich die Figur nicht'
    # Ein anderer Blickwinkel geht ohne WebGL nicht. Die App sagt das, der Film läuft weiter.
    pg.click('#p-ansicht'); pg.wait_for_selector('.toast')
    assert 'Blickwinkel' in pg.text_content('.toast') and film(pg)['quelle'] == 'film'
    start_training(pg); pg.wait_for_timeout(1200)
    assert app(pg, 'app.ui.stage.time') > 0.5 and pg.text_content('#schritt').strip()
    c.errors[:] = [e for e in c.errors if 'WebGL' not in e]
    go(pg, 'koerperkarte'); pg.wait_for_selector('#kk-leiste-l'); pg.click('#kk-leiste-l'); assert pg.is_visible('#kk-speichern'), 'die Körperkarte braucht 3D'

@test
def ohne_film_wird_live_gezeichnet_sonst_ehrlich_gekennzeichnet(c):
    # Die Filme kommen nicht an: Die Bewegung wird live in 3D gezeichnet.
    ctx = c.browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    pg = ctx.new_page(); c.pg = pg
    pg.on('pageerror', lambda e: c.errors.append('uncaught: ' + str(e)[:300]))
    pg.route('**/videos/**', lambda r: r.abort())
    pg.add_init_script(f"window.__movaNow = '{NOW}'; localStorage.setItem('mova.v1', JSON.stringify({json.dumps(base(checkins=CHECKIN))}));")
    pg.goto(URL); pg.wait_for_selector('#start')
    go(pg, 'bibliothek'); pg.click('#ueb-arme-vor-heben')
    live(pg, '.uebung > .player .figur')
    assert ink(pg, '.uebung > .player .figur') > 0.03 and pg.is_hidden('#p-hinweis')
    p0 = picture(pg, '.uebung > .player .figur'); pg.wait_for_timeout(1800)
    assert picture(pg, '.uebung > .player .figur') != p0, 'ohne Film bewegt sich die Figur nicht'
    ctx.close()
    # Weder Film noch 3D: Es bleibt ein Standbild, und das steht ausdrücklich da. Die Anleitung läuft trotzdem.
    ctx = c.browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    pg = ctx.new_page(); c.pg = pg
    pg.route('**/videos/**', lambda r: r.abort())
    pg.add_init_script(NO_WEBGL + f"window.__movaNow = '{NOW}'; localStorage.setItem('mova.v1', JSON.stringify({json.dumps(base(checkins=CHECKIN))}));")
    pg.goto(URL); pg.wait_for_selector('#start')
    go(pg, 'bibliothek'); pg.click('#ueb-arme-vor-heben')
    pg.wait_for_function("document.querySelector('#p-hinweis') && !document.querySelector('#p-hinweis').hidden && /nicht abspielen/.test(document.querySelector('#p-hinweis').textContent)", timeout=20000)
    assert pg.text_content('#p-hinweis').startswith('Vorschaubild') and poster_ok(pg, '.uebung > .player .figur-poster')
    assert film(pg)['quelle'] == 'bild'
    c.shot('nur-vorschaubild')
    start_training(pg); pg.wait_for_timeout(1200)
    assert app(pg, 'app.ui.stage.time') > 0.5 and pg.text_content('#schritt').strip() and pg.is_visible('#p-hinweis')

@test
def film_darf_nicht_von_selbst_starten(c):
    # Nachgestellt: Das Gerät lässt Filme nicht von selbst laufen (wie ein iPhone im Stromsparmodus).
    block = "HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException('gesperrt', 'NotAllowedError')); };"
    pg = c.open(base(checkins=CHECKIN), init=block)
    go(pg, 'bibliothek'); pg.click('#ueb-arme-vor-heben')
    live(pg, '.uebung > .player .figur')   # die Bewegung wird stattdessen live gezeichnet
    p0 = picture(pg, '.uebung > .player .figur'); pg.wait_for_timeout(1800)
    assert picture(pg, '.uebung > .player .figur') != p0 and pg.is_hidden('#p-hinweis'), 'bei gesperrtem Film bewegt sich nichts'
    pg.context.close()
    # Ohne 3D bleibt nur das Standbild: gekennzeichnet, mit Startknopf im Bild.
    pg = c.open(base(checkins=CHECKIN), init=block + NO_WEBGL)
    go(pg, 'bibliothek'); pg.click('#ueb-arme-vor-heben')
    pg.wait_for_function("document.querySelector('#p-abspielen') && !document.querySelector('#p-abspielen').hidden", timeout=20000)
    assert pg.text_content('#p-hinweis').startswith('Vorschaubild') and pg.is_visible('#p-abspielen') and pg.get_attribute('#p-abspielen', 'aria-label') == 'Bewegung abspielen'
    assert len(pg.text_content('#schritt').strip()) > 10, 'ohne Bewegung fehlt auch die Ansage'
    c.errors[:] = [e for e in c.errors if 'WebGL' not in e]

@test
def groessen_ohne_ueberlauf(c):
    for size in [(360, 640), (390, 844), (430, 932), (768, 1024), (1280, 800)]:
        pg = c.open(base(checkins=CHECKIN, favorites=['kopf-drehen'], routines=[{'id': 'r1', 'name': 'Runde', 'items': ['kopf-nicken']}]), size=size)
        pg.wait_for_selector('#bereiche')
        for name in ['heute', 'koerperdaten', 'bibliothek', 'kraft', 'plan', 'verlauf', 'ich', 'koerperkarte', 'grenzen', 'verwaltung', 'einstellungen']:
            go(pg, name); assert not overflow(pg), f'{name} läuft bei {size} über'
        for area in ['nacken', 'schultern', 'arme', 'ruecken', 'huefte', 'beine']:
            go(pg, 'bereich', {'area': area}); assert not overflow(pg), f'Bereich {area} läuft bei {size} über'
        go(pg, 'eigene'); assert not overflow(pg), f'Eigene Einheit läuft bei {size} über'
        pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr'); assert not overflow(pg) and in_view(pg, '#eigene-pause') and in_view(pg, '#eigene-beenden'), f'Timer bei {size}'
        pg.click('#eigene-abbrechen'); pg.click('#eigene-abbruch-ja'); pg.wait_for_timeout(150)
        go(pg, 'heute'); pg.wait_for_selector('#start')
        assert in_view(pg, '#bereich-nacken'), f'die Übungen sind bei {size} nicht sofort sichtbar'
        c.shot(f'heute-{size[0]}')
        go(pg, 'bibliothek'); pg.click('#ueb-seitneigung-sitz'); ready(pg, '.uebung > .player .figur'); assert not overflow(pg)
        assert in_view(pg, '#uebung-start') or size[1] < 700, f'„Jetzt starten“ bei {size} nicht sichtbar'
        start_training(pg); pg.wait_for_timeout(300); assert not overflow(pg)
        if size[1] >= 800: assert in_view(pg, '#uebung-pause'), f'Pause bei {size} nicht sichtbar'
        c.shot(f'training-{size[0]}')
        pg.context.close()

@test
def altdaten_und_keine_reste(c):
    old = {'v': 1, 'onboarded': True, 'profile': {'name': ''}, 'checkins': CHECKIN, 'sessions': [], 'favorites': ['nacken-neigen'], 'paused': {}, 'clearance': {'x': 1}, 'settings': {'minutes': 3, 'voice': False}}
    pg = c.open(old, key='sachte.v1')
    pg.wait_for_selector('#start')
    s = saved(pg)
    assert s['favorites'] == ['nacken-neigen'] and 'clearance' not in s and s['limits']['arms'] == 'unter-schulter' and s['profile']['model'] == 'mann'
    assert pg.evaluate("localStorage.getItem('sachte.v1')") is None
    for name in ['heute', 'bibliothek', 'plan', 'verlauf', 'ich', 'einstellungen', 'verwaltung']:
        go(pg, name); text = pg.evaluate("document.body.innerText")
        assert 'Sachte' not in text and 'undefined' not in text and 'NaN' not in text, name
    assert pg.evaluate("getComputedStyle(document.body).fontFamily").startswith('"Instrument Sans"')
    assert pg.title() == 'Stay Flex' and not pg.query_selector('#kopf-einstellungen')

@test
def tastatur_und_beschriftungen(c):
    pg = c.open(base(checkins=CHECKIN), touch=False)
    for name in ['heute', 'bibliothek', 'kraft', 'plan', 'verlauf', 'ich', 'koerperkarte', 'koerperdaten', 'grenzen', 'verwaltung']:
        go(pg, name); pg.wait_for_timeout(200)
        bad = pg.evaluate("[...document.querySelectorAll('button, a, input, select, textarea')].filter((e) => !(e.textContent.trim() || e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for='${e.id}']`)) || e.closest('label'))).map((e) => e.outerHTML.slice(0, 80))")
        assert not bad, (name, bad)
        small = pg.evaluate("[...document.querySelectorAll('main button, nav button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 40 || r.height < 40) && !e.classList.contains('link') && !e.classList.contains('punkt'); }).map((e) => e.id || e.className)")
        assert not small, (name, small)
    go(pg, 'heute'); pg.focus('#start'); pg.keyboard.press('Enter'); pg.wait_for_selector('#uebung-start')
    pg.focus('#uebung-start'); pg.keyboard.press('Enter'); pg.wait_for_function("window.__mova.ui.stage.mode === 'training'")
    pg.focus('#uebung-pause'); pg.keyboard.press('Space'); pg.wait_for_timeout(200); assert not app(pg, 'app.ui.stage.playing')
    assert 'macht die Bewegung vor' in pg.get_attribute('.uebung > .player video', 'aria-label') and pg.get_attribute('#schritt', 'aria-live') == 'polite'
    assert pg.get_attribute('#ablauf', 'aria-label') and pg.evaluate("document.querySelector('.uebung > .player video').tabIndex") == -1

@test
def startseite_aufbau_und_kurze_einheiten(c):
    pg = c.open(base(checkins=CHECKIN))
    pg.wait_for_selector('#start')
    order = pg.evaluate("[...document.querySelectorAll('.spalte.start > *')].map((e) => e.id || e.className.split(' ')[0])")
    assert order == ['gruss', 'uebungen', 'tages', 'woche'], order
    heads = pg.evaluate("[...document.querySelectorAll('.spalte.start h2')].map((e) => e.textContent)")
    assert heads[0] == 'Wo möchtest du ansetzen?' and heads[-1] == 'Diese Woche' and len(heads) == 3, heads
    assert not pg.query_selector('#start-eigene') and not pg.query_selector('#start-angaben'), 'die eigene Einheit steht doppelt: sie hat einen eigenen Reiter'
    assert 'Kim' in pg.text_content('.gruss h1') and pg.text_content('#start').strip() == 'Jetzt bewegen'
    names = pg.eval_on_selector_all('#bereiche strong', 'els => els.map(e => e.textContent)')
    assert names == ['Nacken', 'Schultern', 'Arme', 'Rücken', 'Hüfte und Leiste', 'Knie und Beine'], names
    assert in_view(pg, '#bereich-nacken') and in_view(pg, '#bereich-ruecken'), 'die Übungen sind nicht sofort sichtbar'
    cols = pg.evaluate("new Set([...document.querySelectorAll('#bereiche > *')].map((e) => Math.round(e.getBoundingClientRect().left))).size")
    assert cols == 3 and pg.query_selector('#bereiche .reihe') is None, 'die Bereiche stehen nicht als Kacheln nebeneinander'
    assert pg.get_attribute('#nav-heute', 'aria-current') == 'page' and pg.text_content('#nav-heute').strip() == 'Start'
    assert [b.text_content().strip() for b in pg.query_selector_all('.leiste-knopf')] == ['Start', 'Übungen', 'Walkingpad', 'Wissen', 'Menü']
    # Übergang beim Wechsel der Punkte: Der neue Inhalt gleitet aus der Richtung herein, in die man geht; beim bloßen Neuzeichnen nichts.
    anim = lambda: pg.evaluate("[document.querySelector('main').dataset.wechsel || '', getComputedStyle(document.querySelector('main > *')).animationName]")
    pg.click('#nav-eigene'); assert anim() == ['rechts', 'von-rechts'], anim()
    assert pg.inner_text('h1') == 'Walkingpad' and pg.is_visible('.leiste') and not pg.query_selector('#zurueck')
    pg.click('#nav-kraft'); assert anim() == ['links', 'von-links'], anim()
    assert pg.inner_text('h1') == 'Übungen' and pg.get_attribute('#art-mobil', 'aria-pressed') == 'true' and pg.is_visible('#suche') and in_view(pg, '#art-kraft')
    pg.click('#art-kraft'); pg.wait_for_selector('#kraft-programme'); assert anim() == ['', 'none'] and not pg.query_selector('#suche')
    pg.click('#art-mobil'); pg.wait_for_selector('#kacheln'); assert not pg.query_selector('#kraft-programme')
    pg.evaluate("window.__mova.render()"); assert anim() == ['', 'none'], anim()
    pg.click('#nav-heute'); pg.wait_for_selector('#bereiche'); assert anim()[0] == 'links'
    pg.click('#bereich-ruecken'); assert anim() == ['vor', 'von-rechts'], anim()
    pg.click('#zurueck'); assert anim() == ['zurueck', 'von-links'], anim()
    pg.wait_for_timeout(400)
    assert pg.evaluate("getComputedStyle(document.querySelector('main > *')).opacity") == '1' and in_view(pg, '#bereich-nacken')
    # Die fünf Punkte füllen die Leiste gleichmäßig: gleich breit, links und rechts bündig, nichts abgeschnitten.
    bar = pg.evaluate("""(() => { const r = (e) => e.getBoundingClientRect(); const box = r(document.querySelector('.leiste-innen'));
      const b = [...document.querySelectorAll('.leiste-knopf')].map(r);
      return { left: b[0].left - box.left, right: box.right - b[b.length - 1].right, widths: b.map((x) => Math.round(x.width)), box: box.width, page: innerWidth,
        cut: [...document.querySelectorAll('.leiste-knopf')].some((e) => e.scrollWidth > e.clientWidth + 1) }; })()""")
    assert abs(bar['left']) < 1 and abs(bar['right']) < 1 and max(bar['widths']) - min(bar['widths']) <= 1 and not bar['cut'], bar
    assert bar['box'] >= bar['page'] - 1, bar
    assert not pg.query_selector('#programme') and not pg.query_selector('#zuletzt') and not pg.query_selector('.spalte.start video')
    assert pg.evaluate("getComputedStyle(document.querySelector('.gruss h1')).fontFamily").startswith('"Instrument Sans"')
    assert not overflow(pg)
    c.shot('start')
    pg.evaluate("document.querySelector('#tages').scrollIntoView({block: 'center'})"); pg.wait_for_timeout(150)
    c.shot('start-unten')
    for minutes in (2, 10):
        pg.click(f'#kurz-{minutes}'); pg.wait_for_selector('#uebung-start')
        total = app(pg, 'app.ui.session.plan.totalSec')
        assert minutes * 60 - 75 <= total <= minutes * 60 + 20, (minutes, total)
        pg.click('#einheit-schliessen'); pg.wait_for_selector('#start')
    pg.click('#start'); pg.wait_for_selector('#uebung-start'); assert not app(pg, 'app.ui.session.single')
    pg.click('#einheit-schliessen'); pg.click('#befinden'); pg.wait_for_selector('#ci-speichern')

@test
def erst_oberflaeche_dann_film_nie_ungefragt_3d(c):
    # Die 3D-Bibliothek und das Modell kommen nie an. Die App muss trotzdem sofort und vollständig nutzbar sein.
    seen = []
    ctx = c.browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    pg = ctx.new_page(); c.pg = pg
    pg.on('pageerror', lambda e: c.errors.append('uncaught: ' + str(e)[:300]))
    pg.on('request', lambda r: seen.append(r.url.split('/', 3)[3]))
    pg.route('**/vendor/**', lambda r: r.abort()); pg.route('**/models/**', lambda r: r.abort())
    pg.add_init_script(f"window.__movaNow = '{NOW}'; localStorage.setItem('mova.v1', JSON.stringify({json.dumps(base(checkins=CHECKIN))}));")
    pg.goto(URL); pg.wait_for_selector('#start')
    assert poster_ok(pg, '#bereich-nacken img.poster') and in_view(pg, '#bereich-nacken')
    assert not any(u.startswith('videos/') for u in seen), 'die Startseite lädt einen Film'
    pg.click('#start'); pg.wait_for_selector('#uebung-start'); assert poster_ok(pg, '.uebung > .player .figur-poster')
    first = pg.evaluate("window.__mova.ui.session.plan.items[0].id")
    ready(pg, '.uebung > .player .figur')
    order = [ohne_code(u) for u in seen]
    assert order.index(f'posters/mann/{first}-start.webp') < order.index(f'videos/mann/{first}.mp4'), 'der Film wird vor dem Standbild geladen'
    ready(pg, '.uebung > .player .figur')
    nxt = app(pg, 'app.ui.session.plan.items[1].id')
    assert any(ohne_code(u) == f'posters/mann/{nxt}-start.webp' for u in seen), 'das Standbild der nächsten Übung wird nicht vorgeladen'
    assert not any(ohne_code(u) == f'videos/mann/{nxt}.mp4' for u in seen), 'der Film der nächsten Übung lädt, bevor die aktuelle läuft'
    start_training(pg); pg.wait_for_timeout(1500)
    assert pg.text_content('#schritt').strip() and app(pg, 'app.ui.stage.time') > 0.5
    assert any(ohne_code(u) == f'videos/mann/{nxt}.mp4' for u in seen), 'der Film der nächsten Übung wird nicht rechtzeitig vorbereitet'
    assert nxt and app(pg, f"app.ex('{nxt}').name") in pg.text_content('#als-naechstes')
    # Die nächste Übung übernimmt den vorgeladenen Film: kein zweiter Abruf.
    pg.click('#uebung-naechste'); pg.wait_for_function("window.__mova.ui.session.index === 1"); ready(pg, '.uebung > .player .figur')
    assert sum(1 for u in seen if ohne_code(u) == f'videos/mann/{nxt}.mp4') == 1, 'der Film der nächsten Übung wird doppelt geladen'
    go(pg, 'bibliothek'); assert poster_ok(pg, '#ueb-atem-ruhe-sitz img.poster')
    lazy = pg.evaluate("[...document.querySelectorAll('#kacheln img.poster')].filter((i) => i.loading === 'lazy').length")
    assert lazy == 30, 'Bilder außerhalb des Bildschirms sollen erst beim Scrollen laden'
    assert sum(1 for u in seen if u.startswith('posters/')) < 34, 'es werden mehr Bilder geladen als sichtbar sind'
    assert not pg.query_selector('#kacheln video'), 'in der Liste laufen Filme'
    assert not any('vendor/' in u or 'models/' in u or 'studio.js' in u for u in seen), '3D wird geladen, obwohl niemand den Blickwinkel gewechselt hat'

@test
def modell_wird_wiederverwendet(c):
    pg = c.open(base(checkins=CHECKIN))
    loads = []
    pg.on('request', lambda r: 'models/' in r.url and r.url.endswith('.json') and loads.append(r.url.rsplit('/', 1)[1]))
    for ex in ['kopf-drehen', 'kopf-nicken']:
        go(pg, 'bibliothek'); pg.click(f'#ueb-{ex}'); ready(pg, '.uebung > .player .figur')
        pg.click('#p-ansicht'); live(pg, '.uebung > .player .figur')
    go(pg, 'ich'); pg.click('#ich-figur-1')
    go(pg, 'bibliothek'); pg.click('#ueb-kopf-drehen'); ready(pg, '.uebung > .player .figur'); pg.click('#p-ansicht'); live(pg, '.uebung > .player .figur')
    go(pg, 'ich'); pg.click('#ich-figur-0')
    go(pg, 'bibliothek'); pg.click('#ueb-kopf-drehen'); ready(pg, '.uebung > .player .figur'); pg.click('#p-ansicht'); live(pg, '.uebung > .player .figur')
    assert sorted(loads) == ['frau.json', 'mann.json'], f'Modelle werden mehrfach geladen: {loads}'

@test
def jede_uebung_einzeln_auf_dem_handy(c):
    """Qualitätsprüfung jeder Übung auf Handygröße, für beide Figuren: Film läuft, Anleitung vollständig, nichts läuft über."""
    sections = ['anl-wofuer', 'anl-start', 'anl-ablauf', 'anl-achten', 'anl-dauer', 'anl-atmung', 'anl-abschluss']
    report = {}
    for model in ['mann', 'frau']:
        st = base(checkins=CHECKIN); st['profile']['model'] = model
        pg = c.open(st, size=(390, 844))
        ids = app(pg, "app.exercises().filter((e) => e.group !== 'kraft').map((e) => e.id)")
        assert len(ids) == 30, len(ids)
        for ex in ids:
            pg.evaluate("(id) => import('./js/ui/launch.js').then((m) => m.openExercise(window.__mova, window.__mova.ex(id)))", ex)
            pg.wait_for_function("(id) => window.__mova.ui.session && window.__mova.ui.session.plan.items[0].id === id && !!document.querySelector('#uebung-start')", arg=ex)
            ready(pg, '.uebung > .player .figur')
            f0 = film(pg); p0 = picture(pg, '.uebung > .player .figur')
            loop = app(pg, 'app.ui.stage.total')
            assert f0['quelle'] == 'film' and f0['sichtbar'] and not f0['paused'] and abs(f0['d'] - loop) < 0.2, (model, ex, f0, loop)
            assert f'videos/{model}/{ex}.mp4' in ohne_code(' '.join(pg.evaluate("performance.getEntriesByType('resource').map((r) => r.name)"))), (model, ex)
            seen = {p0}
            for _ in range(6):
                pg.wait_for_timeout(350); seen.add(picture(pg, '.uebung > .player .figur'))
            assert len(seen) >= 3, f'{model}/{ex}: im Film ist keine Bewegung zu erkennen'
            assert film(pg)['t'] != f0['t'], f'{model}/{ex}: der Film steht'
            assert ink(pg, '.uebung > .player .figur') > 0.05, f'{model}/{ex}: das Bild ist leer'
            assert pg.is_hidden('#p-hinweis'), f'{model}/{ex}: als Vorschaubild gekennzeichnet'
            got = pg.evaluate("[...document.querySelectorAll('#anleitung > section[id]')].filter((e) => e.textContent.trim().length > 30).map((e) => e.id)")
            assert got == sections, f'{model}/{ex}: Anleitung unvollständig: {got}'
            assert len(pg.query_selector_all('#anl-start dd')) == 5 and len(pg.query_selector_all('#anl-ablauf ol li')) >= 2 and len(pg.query_selector_all('#anl-achten li')) >= 2, (model, ex)
            assert len(pg.text_content('#schritt').strip()) > 10 and pg.text_content('#p-phase').strip(), f'{model}/{ex}: keine Ansage unter dem Film'
            assert len(pg.query_selector_all('#ablauf li')) >= 2 and pg.query_selector('#ablauf li.aktuell'), f'{model}/{ex}: Ablauf fehlt'
            assert poster_ok(pg, '#anl-ablauf .haltung img'), f'{model}/{ex}: Standbild der Ausgangsposition fehlt'
            assert not overflow(pg), f'{model}/{ex}: die Seite läuft über'
            # Das Bild ist groß genug, und nichts liegt über der Figur.
            box = pg.evaluate("(() => { const r = document.querySelector('.uebung > .player .buehne').getBoundingClientRect(); const kids = [...document.querySelectorAll('.uebung > .player .buehne > :not(.figur)')].filter((e) => !e.hidden).length; return [r.width, r.height, kids]; })()")
            assert box[0] >= 300 and box[1] >= 300 and box[2] == 0, f'{model}/{ex}: Bild zu klein oder verdeckt: {box}'
            if model == 'mann':
                start_training(pg); pg.wait_for_timeout(500)
                assert pg.text_content('#p-phase') == 'Ausgangsposition' and len(pg.text_content('#schritt').strip()) > 20 and 'von' in pg.text_content('#wdh') + ' von', (model, ex)
                assert in_view(pg, '#uebung-pause') and in_view(pg, '#timer') and in_view(pg, '#schritt'), f'{ex}: Training passt nicht auf den Bildschirm'
                intro = app(pg, 'app.ui.stage.info().seg.t1')
                pg.evaluate("(t) => window.__mova.ui.stage.seek(t)", intro + 1.0); pg.wait_for_timeout(700)
                f = film(pg); assert f['zeigt'] == 'film' and not f['paused'], f'{ex}: im Training läuft der Film nicht: {f}'
                report[ex] = round(box[1])
            app(pg, 'app.ui.session = null')
        pg.context.close()
    print('      geprüft:', len(report), 'Übungen je Figur; Bildhöhe', min(report.values()), 'bis', max(report.values()), 'px')

@test
def nur_die_fuenf_farben(c):
    palette = {(250, 249, 247), (31, 33, 36), (43, 46, 51), (191, 224, 210), (238, 236, 232), (232, 227, 218)}
    pg = c.open(base(checkins=CHECKIN, favorites=['kopf-drehen'], sessions=[{'id': 'a', 'date': TODAY, 'program': 'Test', 'items': [{'id': 'kopf-nicken'}], 'seconds': 120, 'completed': True, 'tolerated': True, 'post': {'mobility': 3}}],
                     bodymap=[{'date': TODAY, 'region': 'nacken', 'intensity': 2, 'kind': None}, {'date': TODAY, 'region': 'leiste-l', 'intensity': 8, 'kind': None}], routines=[{'id': 'r1', 'name': 'Runde', 'items': ['kopf-nicken']}]))
    probe = """() => { const out = {}; const add = (v, el, what) => { const m = /rgba?\\(([\\d.]+), ?([\\d.]+), ?([\\d.]+)(?:, ?([\\d.]+))?\\)/.exec(v || ''); if (!m || m[4] === '0') return;
        const k = [m[1], m[2], m[3]].map(Number).join(','); (out[k] = out[k] || []).push(what + ' ' + (el.id || el.getAttribute('class') || el.tagName) + ' in ' + (el.closest('[id]')?.id || '')); };
      for (const el of document.querySelectorAll('body, body *')) { const s = getComputedStyle(el); if (s.display === 'none') continue;
        add(s.color, el, 'Schrift'); add(s.backgroundColor, el, 'Fläche');
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s['border' + side + 'Width']) > 0) add(s['border' + side + 'Color'], el, 'Rand');
        if (parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== 'none') add(s.outlineColor, el, 'Kontur');
        if (el instanceof SVGGeometryElement || el.tagName === 'text') { add(s.fill, el, 'Füllung'); add(s.stroke, el, 'Strich'); }
        if (s.backgroundImage.includes('gradient') && !el.matches('select')) (out.verlauf = out.verlauf || []).push((el.id || el.className).toString()); if (s.boxShadow !== 'none') (out.schatten = out.schatten || []).push((el.id || el.className).toString()); }
      return out; }"""
    def check(where):
        found = pg.evaluate(probe)
        bad = {k: v[:3] for k, v in found.items() if k in ('verlauf', 'schatten') or tuple(int(float(x)) for x in k.split(',')) not in palette}
        assert not bad, f'{where}: {bad}'
    for name in ['heute', 'bibliothek', 'kraft', 'plan', 'verlauf', 'ich', 'koerperkarte', 'koerperdaten', 'grenzen', 'verwaltung', 'einstellungen', 'bericht', 'angaben', 'checkin', 'routine']:
        go(pg, name); pg.wait_for_timeout(150); check(name)
    go(pg, 'bereich', {'area': 'ruecken'}); pg.wait_for_timeout(150); check('bereich rücken')
    go(pg, 'eigene'); check('eigene einheit'); pg.click('#eigene-wach', force=True); check('eigene einheit, wach'); pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr'); check('eigener timer')
    pg.click('#eigene-pause'); check('eigener timer, pause'); pg.click('#eigene-abbrechen'); check('timer abbrechen'); pg.click('#eigene-abbruch-ja'); pg.wait_for_timeout(150)
    go(pg, 'verlauf'); pg.click('#spanne-1'); check('monat')
    go(pg, 'bibliothek'); pg.click('#filter-auf'); check('filter')
    pg.click('#ueb-arme-vor-heben'); pg.wait_for_selector('#uebung-start'); check('uebung')
    pg.click('#reiter-wissen'); check('wissen'); pg.click('#reiter-alternativen'); check('alternativen')
    start_training(pg); pg.wait_for_timeout(300); check('training')
    pg.click('#uebung-stimme'); pg.click('#uebung-signal'); check('training mit Ton')
    pg.click('#uebung-abbrechen'); check('dialog')
    pg.click('text=Sie tut mir nicht gut'); pg.wait_for_selector('#abschluss-start'); check('abschluss')
    pg.click('#abschluss-start'); go(pg, 'bibliothek'); check('pausiert')
    kraft(pg); pg.click('#kfam-kniebeuge'); pg.wait_for_selector('#stufen'); check('kraftübung')
    go(pg, 'einstellungen'); pg.click('#set-kontrast', force=True); go(pg, 'heute'); check('hoher Kontrast'); kraft(pg); check('kraft, hoher Kontrast')

OFFEN = {'arms': 'frei', 'noLying': False, 'noStanding': False, 'avoidAreas': [], 'maxIntensity': 2,
         'sens': {k: 'belastbar' for k in ['ruecken', 'huefte', 'schultern', 'nacken', 'knie', 'handgelenke']}}

@test
def kraft_bereich_stufen_programme_eignung(c):
    pg = c.open(base(checkins=CHECKIN))
    assert len(pg.query_selector_all('.leiste-knopf')) == 5 and pg.text_content('#nav-kraft').strip() == 'Übungen'
    pg.click('#nav-kraft'); pg.click('#art-kraft'); pg.wait_for_selector('#kraft-programme')
    assert pg.text_content('h1') == 'Übungen' and pg.get_attribute('#art-kraft', 'aria-pressed') == 'true' and pg.is_visible('#kraft-eignung')
    assert [pg.text_content(f'#ksub-{k}') != '' for k in ['k-rumpf', 'k-ruecken', 'k-schulter', 'k-beine', 'k-ganz']] == [True] * 5
    heads = pg.evaluate("[...document.querySelectorAll('.abschnitt h2')].map((e) => e.textContent)")
    assert heads == ['Rumpf und Bauch', 'Rücken, Gesäß und Becken', 'Schulter und Nacken', 'Beine', 'Ganzkörper'], heads
    assert len(pg.query_selector_all('#kraft-programme .karte')) == 6 and len(pg.query_selector_all("[id^='kfam-']")) == 22 and not pg.query_selector('#kfam-vierfuessler')
    progs = pg.evaluate("[...document.querySelectorAll('#kraft-programme .karte')].map((e) => e.querySelector('.karte-dauer').textContent + ' ' + e.querySelector('strong').textContent)")
    assert progs == ['5 Min Rumpf und Bauch', '5 Min Rücken und Gesäß', '5 Min Schulter und Nacken', '5 Min Beine', '10 Min Ganzkörper', '10 Min Stabilität und Beweglichkeit'], progs
    assert '15 Übungsstufen sind ausgeblendet' in pg.text_content('#kraft-ausgeblendet'), pg.text_content('#kraft-ausgeblendet')
    assert pg.evaluate("(async () => { const i = new Image(); i.src = document.querySelector('#kfam-plank svg image').getAttribute('href'); await i.decode(); return i.naturalWidth; })()") > 500 and not overflow(pg)
    # Der Ausschnitt aus dem Sammelbild ist beschnitten, sonst wären Nachbarbilder zu sehen.
    assert pg.evaluate("[...document.querySelectorAll('svg.poster-kachel')].every((s) => { const r = s.querySelector('clipPath rect'); const v = s.viewBox.baseVal; return r && +r.getAttribute('width') === v.width && s.querySelector('image').getAttribute('clip-path').includes(s.querySelector('clipPath').id); })")
    c.shot('kraft')
    pg.click('#kraft-passt'); pg.wait_for_timeout(200)
    assert not pg.query_selector('#kraft-eignung') and saved(pg)['kraft']['ready'] is True
    # Eine Übung öffnen: Stufe 1 zuerst, die drei Stufen mit ihrem Unterschied, die ungeeignete ist erklärt und nicht wählbar.
    pg.click('#kfam-plank'); pg.wait_for_selector('#stufen'); ready(pg, '.uebung > .player .figur')
    assert pg.text_content('#uebung-name') == 'Stütz an der Wand' and 'Stufe 1 · Leicht' in pg.text_content('#uebung-meta')
    rows = pg.evaluate("[...document.querySelectorAll('#stufen li')].map((e) => e.textContent)")
    assert len(rows) == 3 and 'diese Übung' in rows[0] and 'Knie' in rows[1] and 'Wird dir nicht angeboten' in rows[2] and 'Rücken' in rows[2], rows
    assert pg.query_selector('#stufe-2') and not pg.query_selector('#stufe-3')
    assert 'Wenn es zu schwer ist' in pg.text_content('#anl-achten') and len(pg.text_content('#anl-leichter')) > 30
    assert 'Häufige Fehler' in pg.text_content('#anl-achten') and '10 Sekunden' in pg.text_content('#anl-dauer') and 'Eine freie Wand' in pg.text_content('#anleitung')
    c.shot('kraft-uebung')
    pg.click('#stufe-2'); pg.wait_for_function("document.querySelector('#uebung-name')?.textContent === 'Stütz auf den Knien'")
    assert saved(pg)['kraft']['level'] == {'plank': 2} and 'Stufe 2 · Mittel' in pg.text_content('#uebung-meta')
    pg.click('#reiter-alternativen'); pg.wait_for_selector('#alternativen .karte')
    assert pg.get_attribute('#alternativen .karte', 'id') == 'alt-plank-1', 'die leichtere Stufe steht nicht als erste Alternative da'
    pg.click('#einheit-schliessen'); kraft(pg); assert 'Stufe 2' in pg.text_content('#kfam-plank')
    # Ein Programm: fünf abgestimmte Übungen, die gewählte Stufe wird übernommen.
    pg.click('#kprog-k5-rumpf'); pg.wait_for_selector('#uebung-start')
    items = app(pg, 'app.ui.session.plan.items.map((i) => i.id)')
    assert items == ['bauchspannung-1', 'deadbug-1', 'bruecke-1', 'rumpfsitz-1', 'plank-2'], items
    assert pg.text_content('#uebung-zaehler') == 'Übung 1 von 5' and 285 <= app(pg, 'app.ui.session.plan.totalSec') <= 330
    start_training(pg); pg.wait_for_timeout(600); assert app(pg, 'app.ui.stage.playing')
    pg.click('#uebung-naechste'); pg.wait_for_function("window.__mova.ui.session.index === 1"); assert pg.text_content('#uebung-name') == 'Dead Bug'
    app(pg, 'app.ui.session = null')
    # Beschwerden am Rücken: Plank, Brücke und alles andere, was den Rücken belastet, verschwindet. Das Programm passt sich an.
    go(pg, 'grenzen'); pg.click('#sens-ruecken-3'); assert saved(pg)['limits']['sens'] == {'ruecken': 'beschwerden'}
    kraft(pg)
    assert not pg.query_selector('#kfam-plank') and not pg.query_selector('#kfam-bruecke') and not pg.query_selector('#kfam-buecken') and pg.query_selector('#kfam-wadenheben')
    for k in pg.evaluate("[...document.querySelectorAll(\"[id^='kfam-']\")].map((e) => e.id.slice(5))"):
        assert app(pg, f"app.exercises().filter((e) => e.family === '{k}').every((e) => !(e.stress.ruecken > 0))"), k
    pg.click('#kprog-k5-rumpf'); pg.wait_for_selector('#uebung-start')
    items = app(pg, 'app.ui.session.plan.items.map((i) => i.id)')
    assert len(items) == 5 and len(set(items)) == 5, items
    for i in items:
        assert not app(pg, f"app.ex('{i}').stress.ruecken > 0"), i
    assert any('Aufgefüllt' in w for w in app(pg, 'app.ui.session.plan.why')) and any('Nicht dabei' in w for w in app(pg, 'app.ui.session.plan.why'))
    app(pg, 'app.ui.session = null')
    # Passt fast nichts mehr, startet das Programm nicht und sagt, warum.
    go(pg, 'grenzen')
    for area in ['huefte', 'schultern', 'knie', 'handgelenke', 'nacken']: pg.click(f'#sens-{area}-3')
    pg.click('#grenze-frei', force=True)
    kraft(pg); pg.click('#kprog-k5-rumpf'); pg.wait_for_timeout(400)
    assert 'zu wenige Übungen' in pg.text_content('.toast') and not app(pg, '!!app.ui.session') and app(pg, 'app.ui.route.name') == 'kraft'
    pg.context.close()
    # Mittlere Schmerzen heute: Der Bereich sagt es, die Programme starten nicht.
    pg = c.open(base(checkins=[{'date': TODAY, 'pain': 5, 'moods': [], 'areas': ['ruecken']}]))
    kraft(pg); assert 'Heute keine Kraftübungen' in pg.text_content('main')
    pg.click('#kprog-k5-beine'); pg.wait_for_timeout(400)
    assert not app(pg, '!!app.ui.session') and 'Tagesform' in pg.text_content('.toast')

@test
def nach_koerperbereich_lockerung_und_staerkung(c):
    pg = c.open(base(checkins=CHECKIN))
    pg.wait_for_selector('#bereiche')
    assert app(pg, 'app.ui.route.name') == 'heute', 'die Auswahl nach Körperbereich steht nicht auf der Startseite'
    assert pg.query_selector('#kacheln') is None and pg.query_selector('#suche') is None, 'die Startseite zeigt die ganze Liste'
    names = pg.eval_on_selector_all('#bereiche strong', 'els => els.map(e => e.textContent)')
    assert names == ['Nacken', 'Schultern', 'Arme', 'Rücken', 'Hüfte und Leiste', 'Knie und Beine'], names
    assert 'Lockerung' in pg.inner_text('#bereich-ruecken') and 'Stärkung' in pg.inner_text('#bereich-ruecken')
    assert pg.is_visible('.leiste') and pg.get_attribute('#nav-heute', 'aria-current') == 'page'
    assert all(in_view(pg, f'#bereich-{a}') for a in ['nacken', 'schultern', 'arme', 'ruecken', 'huefte', 'beine']), 'die Bereiche sind nicht sofort sichtbar'
    assert poster_ok(pg, '#bereich-ruecken img.poster')
    assert not overflow(pg)
    # Die ganze Liste mit Suche steht nur noch im Reiter Übungen, nicht doppelt auf der Startseite.
    assert pg.query_selector('#zu-bibliothek') is None and pg.query_selector('#zu-favoriten') is None
    pg.click('#nav-kraft'); pg.wait_for_selector('#kacheln')
    assert '30 Übungen' in pg.inner_text('#art-mobil') and '0 Übungen' not in pg.inner_text('#art-kraft') and pg.is_visible('#suche') and pg.is_visible('#kat-atmung') and len(pg.query_selector_all('#kacheln .karte')) == 30
    assert not pg.query_selector('#zurueck') and pg.is_visible('.leiste') and not overflow(pg)
    c.shot('uebungen-reiter')
    pg.click('#nav-heute'); pg.wait_for_selector('#bereiche')
    c.shot('uebersicht')
    pg.click('#bereich-ruecken')
    pg.wait_for_selector('#liste-lockern')
    assert pg.inner_text('h1') == 'Rücken'
    assert pg.get_attribute('#bw-ruecken', 'aria-pressed') == 'true'
    assert pg.get_attribute('#art-0', 'aria-pressed') == 'true', 'ohne Auswahl wird beides gezeigt'
    lock = pg.eval_on_selector_all('#liste-lockern .reihe', 'els => els.map(e => e.id)')
    stark = pg.eval_on_selector_all('#liste-staerken .reihe', 'els => els.map(e => e.id)')
    assert len(lock) >= 5 and len(stark) >= 5, (lock, stark)
    assert 'bz-becken-kippen-sitz' in lock and 'bz-bruecke' in stark
    assert f'{len(lock)} Übungen' in pg.inner_text('#zahl-lockern') and f'{len(stark)} Übungen' in pg.inner_text('#zahl-staerken')
    # Nur was die App anbietet.
    offered = set(app(pg, 'app.exercises().map(e => e.id)'))
    opened = app(pg, "[...document.querySelectorAll('#liste-staerken .reihe')].map(r => r.querySelector('.klein').textContent)")
    assert all(t.startswith('Stufe ') for t in opened), opened
    for rid in lock:
        assert rid[3:] in offered, rid
    assert poster_ok(pg, '#bz-becken-kippen-sitz img.poster'), 'das Bild der Übung fehlt'
    assert not overflow(pg)
    c.shot('ruecken-beides')
    # Umschalter: nur Lockerung, nur Stärkung.
    pg.click('#art-1'); pg.wait_for_timeout(120)
    assert pg.is_visible('#liste-lockern') and pg.query_selector('#liste-staerken') is None
    pg.click('#art-2'); pg.wait_for_timeout(120)
    assert pg.is_visible('#liste-staerken') and pg.query_selector('#liste-lockern') is None
    c.shot('ruecken-staerkung')
    # Bereich wechseln, die Wahl "Stärkung" bleibt.
    pg.click('#bw-beine'); pg.wait_for_timeout(150)
    assert pg.inner_text('h1') == 'Knie und Beine'
    assert pg.get_attribute('#art-2', 'aria-pressed') == 'true'
    assert in_view(pg, '#bw-beine'), 'der gewählte Bereich ist in der Reihe nicht zu sehen'
    assert pg.is_visible('#bz-kniebeuge') and pg.is_visible('#bz-mini-kniebeuge-stand')
    # Eine Übung öffnen und zurück.
    pg.click('#art-0'); pg.wait_for_timeout(120)
    pg.click('#bz-knie-strecken-sitz')
    pg.wait_for_selector('#uebung-name')
    assert pg.inner_text('#uebung-name') == 'Knie strecken im Sitzen'
    pg.click('#einheit-schliessen'); pg.wait_for_timeout(200)
    assert app(pg, 'app.ui.route.name') == 'bereich' and pg.inner_text('h1') == 'Knie und Beine', 'nach der Übung geht es nicht zurück in den Bereich'
    pg.click('#bz-kniebeuge')
    pg.wait_for_selector('#uebung-name')
    assert 'Kniebeuge' in pg.inner_text('#uebung-name')
    pg.click('#einheit-schliessen'); pg.wait_for_timeout(200)
    pg.click('#zurueck'); pg.wait_for_selector('#bereiche')
    assert app(pg, 'app.ui.route.name') == 'heute', '"Zurück" aus einem Bereich führt nicht zur Startseite'
    pg.click('#bereich-arme'); pg.wait_for_selector('#liste-lockern'); swipe(pg, 200)
    assert app(pg, 'app.ui.route.name') == 'heute'
    # Ein unbekannter Bereich führt zur Übersicht.
    go(pg, 'bereich', {'area': 'gibt-es-nicht'}); pg.wait_for_selector('#bereiche')
    assert app(pg, 'app.ui.route.name') == 'heute'
    app(pg, "(app.ui.focus.area = 'beine', 1)")
    assert not c.errors, c.errors

    pg = c.open(base(checkins=CHECKIN, favorites=['kopf-drehen', 'kopf-nicken']))
    pg.click('#nav-menue'); assert '2 Übungen' in pg.inner_text('#menue-favoriten')
    pg.click('#menue-favoriten'); pg.wait_for_selector('#kacheln'); assert pg.inner_text('h1') == 'Favoriten'
    assert len(pg.query_selector_all('#kacheln .karte')) == 2
    pg.click('#zurueck'); pg.click('#nav-kraft'); pg.wait_for_selector('#kacheln')
    assert len(pg.query_selector_all('#kacheln .karte')) == 30, 'der Favoriten-Filter aus dem Menü hängt im Reiter Übungen fest'
    pg.click('#nav-menue'); pg.click('#menue-favoriten'); pg.wait_for_selector('#kacheln')
    assert len(pg.query_selector_all('#kacheln .karte')) == 2, 'die Favoriten sind nicht gefiltert'
    c.shot('favoriten')

    # Einschränkungen gelten: Beschwerden im Rücken nehmen die Rückenkräftigung heraus und sagen es.
    pg = c.open(base(checkins=CHECKIN, limits={'sens': {'ruecken': 'beschwerden'}}))
    go(pg, 'bereich', {'area': 'ruecken'})
    pg.wait_for_selector('#liste-lockern')
    assert pg.query_selector('#liste-staerken') is None and pg.is_visible('#leer-staerken')
    assert 'ausgeblendet' in pg.inner_text('#aus-staerken')
    offered = set(app(pg, 'app.exercises().map(e => e.id)'))
    for area in ['nacken', 'schultern', 'arme', 'ruecken', 'huefte', 'beine']:
        go(pg, 'bereich', {'area': area})
        for rid in pg.eval_on_selector_all('.reihe.reihe-bild', 'els => els.map(e => e.id)'):
            fam = app(pg, f"app.exercises().filter(e => e.family === '{rid[3:]}').length")
            assert rid[3:] in offered or fam > 0, f'{area}: {rid} wird gezeigt, passt aber nicht'
    pg.click('#grenzen-staerken') if pg.query_selector('#grenzen-staerken') else None
    c.shot('beschwerden')

    # Tagesform: bei mittleren Schmerzen im Rücken heute keine Kraft, die Rückenübungen sind gedimmt.
    pg = c.open(base(checkins=[{'date': TODAY, 'pain': 5, 'moods': ['gut'], 'areas': ['ruecken']}]))
    go(pg, 'bereich', {'area': 'ruecken'})
    pg.wait_for_selector('#liste-lockern')
    assert 'Heute keine Kraftübungen' in pg.inner_text('main')
    dim = pg.eval_on_selector_all('#liste-lockern .reihe', "els => els.map(e => [e.classList.contains('gedimmt'), e.textContent.includes('heute nicht')])")
    assert dim and all(a and b for a, b in dim), dim
    c.shot('heute-nicht')
    assert not c.errors, c.errors


@test
def eigene_einheit_walkingpad_zeit_timer_nachtragen(c):
    pg = c.open(base(checkins=CHECKIN))
    pg.click('#nav-eigene')
    pg.wait_for_selector('#eigene-name')
    assert pg.inner_text('h1') == 'Walkingpad'
    assert pg.input_value('#eigene-name') == 'Walkingpad' and pg.input_value('#eigene-minuten') == '20'
    pg.click('#eigene-plus'); assert pg.input_value('#eigene-minuten') == '21', 'Plus geht nicht in Schritten von einer Minute'
    pg.click('#eigene-minus'); pg.click('#eigene-minus'); assert pg.input_value('#eigene-minuten') == '19'
    # frei eintippen: jede Minutenzahl, die Tastatur bleibt beim Tippen offen
    pg.click('#eigene-minuten'); pg.keyboard.type('3'); pg.keyboard.type('7')
    assert pg.evaluate("document.activeElement.id") == 'eigene-minuten', 'beim Tippen geht der Fokus verloren'
    pg.keyboard.press('Enter'); assert pg.input_value('#eigene-minuten') == '37'
    pg.fill('#eigene-minuten', '999'); pg.keyboard.press('Enter'); assert pg.input_value('#eigene-minuten') == '240'
    pg.fill('#eigene-minuten', 'x'); pg.keyboard.press('Enter'); assert pg.input_value('#eigene-minuten') == '240', 'eine leere Eingabe verwirft die Dauer'
    pg.fill('#eigene-minuten', '1'); pg.keyboard.press('Enter'); assert pg.input_value('#eigene-minuten') == '1' and pg.is_disabled('#eigene-minus')
    pg.click('#eigene-schnell-2'); assert pg.input_value('#eigene-minuten') == '30'
    assert not overflow(pg)
    c.shot('formular')
    # Ohne Timer eintragen.
    pg.click('#eigene-eintragen'); pg.wait_for_timeout(200)
    assert app(pg, 'app.ui.route.name') == 'eigene', 'nach dem Eintragen bleibt man nicht im Reiter'
    assert pg.is_visible('.lob-meldung') and 'eingetragen' in pg.inner_text('.lob-meldung') and pg.evaluate("getComputedStyle(document.querySelector('.lob-meldung')).pointerEvents") == 'none', 'nach dem Nachtragen kommt kein Lob'
    c.shot('lob-meldung')
    se = saved(pg)['sessions']
    assert len(se) == 1 and se[0]['own'] and se[0]['program'] == 'Walkingpad' and se[0]['seconds'] == 1800 and se[0]['date'] == TODAY, se
    # Gestern nachtragen, mit eigenem Namen. Die Dauer vom letzten Mal ist vorgeschlagen.
    go(pg, 'eigene')
    assert pg.input_value('#eigene-minuten') == '30'
    pg.fill('#eigene-name', 'Spaziergang am See')
    pg.click('#eigene-schnell-0')
    assert pg.input_value('#eigene-name') == 'Spaziergang am See', 'der Name geht beim Einstellen der Zeit verloren'
    pg.click('#eigene-tag-1'); pg.click('#eigene-eintragen'); pg.wait_for_timeout(200)
    se = saved(pg)['sessions']
    assert [x['date'] for x in se] == ['2026-12-20', TODAY] and se[0]['program'] == 'Spaziergang am See' and se[0]['seconds'] == 600, se
    # Ohne Namen wird nichts eingetragen.
    go(pg, 'eigene'); pg.fill('#eigene-name', '   '); pg.click('#eigene-eintragen'); pg.wait_for_timeout(150)
    assert app(pg, 'app.ui.route.name') == 'eigene' and len(saved(pg)['sessions']) == 2
    # Verlauf: zählt mit, steht in der Historie, lässt sich entfernen.
    go(pg, 'verlauf')
    assert pg.inner_text('#zahl-einheiten strong') == '1' and pg.inner_text('#zahl-minuten strong') == '30', 'die eigene Einheit zählt in dieser Woche nicht mit'
    hist = pg.inner_text('#historie')
    assert 'Walkingpad' in hist and '30 Min' in hist and 'Spaziergang am See' in hist and 'Eigene Einheit' in hist, hist
    c.shot('verlauf')
    oid = se[0]['id']
    pg.click(f'#eigene-weg-{oid}'); pg.click('#eigene-weg-ja'); pg.wait_for_timeout(200)
    assert [x['program'] for x in saved(pg)['sessions']] == ['Walkingpad']
    assert not pg.query_selector('#verlauf-eigene')

    # Timer: läuft nach der Uhr, Pause hält ihn an, am Ende wird eingetragen.
    setnow = lambda t: pg.evaluate(f"window.__movaNow = '2026-12-21T{t}'")
    pg.evaluate("window.__mova.ui.own = null"); go(pg, "eigene")
    assert pg.input_value('#eigene-name') == 'Spaziergang am See', 'der zuletzt eingetragene Name ist nicht vorgeschlagen'
    pg.click('#eigene-idee-0')   # Vorschlag: Walkingpad
    assert pg.input_value('#eigene-name') == 'Walkingpad'
    pg.click('#eigene-schnell-0')
    pg.click('#eigene-start')
    pg.wait_for_selector('#eigene-uhr')
    assert app(pg, 'app.ui.route.name') == 'eigene-zeit' and pg.inner_text('#eigene-titel') == 'Walkingpad'
    assert pg.inner_text('#eigene-uhr') == '10:00'
    assert not pg.is_visible('.leiste') and not pg.is_visible('.kopfzeile')
    pg.wait_for_selector('.toast', state='detached', timeout=6000)   # der Hinweis von vorhin blendet sich aus
    assert in_view(pg, '#eigene-pause') and in_view(pg, '#eigene-beenden') and not overflow(pg)
    setnow('09:34:00'); pg.wait_for_function("document.getElementById('eigene-uhr').textContent === '06:00'")
    assert '4 von 10 Minuten' in pg.inner_text('#eigene-stand')
    c.shot('timer')
    swipe(pg, 200)
    assert app(pg, 'app.ui.route.name') == 'eigene-zeit', 'der laufende Timer lässt sich wegwischen'
    pg.click('#eigene-pause'); pg.wait_for_selector('#eigene-pause-text')
    setnow('09:44:00'); pg.wait_for_timeout(700)
    assert pg.inner_text('#eigene-uhr') == '06:00', 'in der Pause läuft die Zeit weiter'
    pg.click('#eigene-pause'); pg.wait_for_timeout(300)
    setnow('09:49:30'); pg.wait_for_function("document.getElementById('eigene-uhr').textContent === '00:30'")
    setnow('09:50:01'); pg.wait_for_selector('#eigene-fertig')
    assert '10 Minuten' in pg.inner_text('#eigene-fertig')
    se = saved(pg)['sessions']
    assert len(se) == 2 and se[-1]['own'] and se[-1]['seconds'] == 600 and se[-1]['date'] == TODAY, se
    c.shot('timer-fertig')
    pg.click('#eigene-zurueck'); pg.wait_for_timeout(200)
    assert app(pg, 'app.ui.route.name') == 'verlauf' and app(pg, 'app.ui.ownTimer') is None

    # Vorzeitig beenden trägt die gelaufene Zeit ein. Abbrechen trägt nichts ein.
    setnow('10:00:00')
    go(pg, 'eigene'); pg.click('#eigene-schnell-1'); pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')
    setnow('10:07:20'); pg.wait_for_function("document.getElementById('eigene-uhr').textContent === '12:40'")
    pg.click('#eigene-beenden'); pg.wait_for_selector('#eigene-fertig')
    assert saved(pg)['sessions'][-1]['seconds'] == 420, saved(pg)['sessions'][-1]
    pg.click('#eigene-zurueck')
    go(pg, 'eigene'); pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')
    pg.click('#eigene-abbrechen'); pg.click('#eigene-abbruch-ja'); pg.wait_for_timeout(200)
    assert app(pg, 'app.ui.route.name') != 'eigene-zeit' and len(saved(pg)['sessions']) == 3
    go(pg, 'eigene'); pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')
    pg.click('#eigene-beenden'); pg.wait_for_timeout(250)
    assert len(saved(pg)['sessions']) == 3, 'unter einer Minute darf nichts eingetragen werden'
    assert saved(pg)['own'] == {'name': 'Walkingpad', 'minutes': 7, 'speed': None}, saved(pg)['own']
    assert not c.errors, c.errors

    # Ein laufender Timer übersteht das Neuladen der Seite und wird eingetragen, wenn die Zeit inzwischen um ist.
    setnow('10:10:00')
    go(pg, 'eigene'); pg.click('#eigene-idee-0'); pg.click('#eigene-schnell-0'); pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')
    assert json.loads(pg.evaluate("localStorage.getItem('mova.timer')"))['minutes'] == 10
    pg.add_init_script("window.__movaNow = '2026-12-21T10:13:00';")
    pg.reload(); pg.wait_for_selector('#eigene-uhr')
    pg.wait_for_function("document.getElementById('eigene-uhr').textContent === '07:00'")
    assert app(pg, 'app.ui.route.name') == 'eigene-zeit'
    pg.add_init_script("window.__movaNow = '2026-12-21T10:50:00';")
    pg.reload(); pg.wait_for_selector('#eigene-fertig')
    se = saved(pg)['sessions']
    assert len(se) == 4 and se[-1]['seconds'] == 600 and se[-1]['date'] == TODAY, se
    assert pg.evaluate("localStorage.getItem('mova.timer')") is None
    pg.click('#eigene-zurueck'); pg.wait_for_timeout(150)
    assert app(pg, 'app.ui.route.name') != 'eigene-zeit'
    pg.reload(); pg.wait_for_selector('#app main:not(.lade)')
    assert app(pg, 'app.ui.route.name') != 'eigene-zeit' and len(saved(pg)['sessions']) == 4, 'ein erledigter Timer kommt wieder'
    assert not c.errors, c.errors

    # Bildschirm anlassen: von Haus aus aus; eingeschaltet läuft beim Timer ein stummes Video und endet mit ihm.
    go(pg, 'eigene')
    assert saved(pg)['settings'].get('keepAwake') in (None, False) and not pg.is_checked('#eigene-wach')
    pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')
    assert pg.query_selector('.wach-video') is None and pg.query_selector('#eigene-wach-an') is None, 'ohne die Einstellung läuft ein Video'
    pg.click('#eigene-abbrechen'); pg.click('#eigene-abbruch-ja'); pg.wait_for_timeout(150)
    go(pg, 'eigene'); pg.fill('#eigene-name', 'Rad'); pg.click('#eigene-wach', force=True); pg.wait_for_timeout(150)
    assert saved(pg)['settings']['keepAwake'] is True and pg.input_value('#eigene-name') == 'Rad', 'der Schalter wirft die Eingabe weg'
    pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')
    pg.wait_for_function("(() => { const v = document.querySelector('.wach-video'); return !!v && !v.paused && v.currentTime > 0.2 && !v.muted; })()", timeout=8000)
    assert pg.evaluate("(() => { const v = document.querySelector('.wach-video'); const r = v.getBoundingClientRect(); return v.loop && r.width <= 2 && r.height <= 2; })()")
    pg.click('#eigene-pause'); pg.wait_for_selector('#eigene-wach-an')
    assert pg.evaluate("!document.querySelector('.wach-video').paused"), 'das Video hält beim Neuzeichnen an'
    pg.click('#eigene-abbrechen'); pg.click('#eigene-abbruch-ja'); pg.wait_for_timeout(200)
    assert pg.query_selector('.wach-video') is None, 'das Video läuft nach dem Timer weiter'
    assert not c.errors, c.errors

    # Starke Schmerzen heute: kein Timer, nachtragen geht.
    pg = c.open(base(checkins=[{'date': TODAY, 'pain': 8, 'moods': ['gut'], 'areas': []}]))
    go(pg, 'eigene')
    assert pg.query_selector('#eigene-start') is None and 'Heute lieber Ruhe' in pg.inner_text('main')
    pg.click('#eigene-eintragen'); pg.wait_for_timeout(150)
    assert len(saved(pg)['sessions']) == 1
    assert not c.errors, c.errors

@test
def kalorien_koerperangaben_tempo_schaetzung(c):
    pg = c.open(base(checkins=CHECKIN))
    go(pg, 'eigene')
    assert 'Ohne Tempo wird nichts geschätzt' in pg.inner_text('#eigene-kcal') and pg.input_value('#eigene-tempo') == ''
    assert in_view(pg, '#eigene-angaben-knopf'), 'der Einstieg zu den Körperangaben ist im Formular nicht sofort sichtbar'
    pg.click('#eigene-tempo-wahl-2')   # 4 km/h
    assert pg.input_value('#eigene-tempo') == '4' and 'fehlen noch' in pg.inner_text('#eigene-kcal')
    pg.fill('#eigene-name', 'Walkingpad im Büro'); pg.click('#eigene-schnell-2')   # 30 Minuten
    # Körperangaben eintragen: ungültige Werte werden nicht gespeichert.
    pg.click('#eigene-angaben'); pg.wait_for_selector('#koerper-groesse')
    assert app(pg, 'app.ui.route.name') == 'koerperdaten' and pg.get_attribute('#koerper-geschlecht-0', 'aria-pressed') == 'true'
    pg.fill('#koerper-groesse', '20'); pg.fill('#koerper-gewicht', '80'); pg.fill('#koerper-alter', '45'); pg.click('#koerper-speichern'); pg.wait_for_timeout(150)
    assert app(pg, 'app.ui.route.name') == 'koerperdaten' and 'Größe' in pg.inner_text('.toast') and saved(pg).get('body', {}).get('height') is None
    pg.fill('#koerper-groesse', '178'); pg.click('#koerper-geschlecht-1'); pg.wait_for_timeout(100)
    assert pg.input_value('#koerper-groesse') == '178' and pg.input_value('#koerper-gewicht') == '80', 'die Wahl des Geschlechts wirft die Eingaben weg'
    pg.click('#koerper-geschlecht-0'); assert not overflow(pg); c.shot('angaben')
    pg.click('#koerper-speichern'); pg.wait_for_selector('#eigene-kcal')
    assert saved(pg)['body'] == {'height': 178, 'weight': 80, 'age': 45, 'sex': 'mann'}, saved(pg)['body']
    # Zurück im Formular: Eingaben sind noch da, die Schätzung steht.
    assert pg.input_value('#eigene-name') == 'Walkingpad im Büro' and pg.input_value('#eigene-minuten') == '30' and pg.input_value('#eigene-tempo') == '4'
    assert 'Etwa 125 kcal' in pg.inner_text('#eigene-kcal') and 'rund 90 zusätzlich' in pg.inner_text('#eigene-kcal'), pg.inner_text('#eigene-kcal')
    assert '178 cm' in pg.inner_text('#eigene-angaben')
    assert pg.query_selector('#eigene-angaben-oben') is None
    # Tippen im Tempo-Feld rechnet sofort neu und behält den Fokus.
    pg.click('#eigene-tempo'); pg.keyboard.press('End'); pg.keyboard.type(',5')
    assert pg.input_value('#eigene-tempo') == '4,5' and 'Etwa 145 kcal' in pg.inner_text('#eigene-kcal')
    assert pg.evaluate("document.activeElement.id") == 'eigene-tempo'
    pg.fill('#eigene-minuten', '35'); assert 'Etwa 165 kcal' in pg.inner_text('#eigene-kcal') and pg.input_value('#eigene-tempo') == '4,5'   # 35 Minuten, Schätzung schon beim Tippen
    pg.keyboard.press('Enter')
    pg.click('#eigene-minus'); assert not overflow(pg)
    pg.evaluate("document.querySelector('#eigene-kcal').scrollIntoView({block: 'center'})"); c.shot('formular')
    # Ein Tempo außerhalb von 1 bis 8 km/h wird nicht stillschweigend übergangen.
    pg.fill('#eigene-tempo', '12'); assert 'Etwa' not in pg.inner_text('#eigene-kcal')
    pg.click('#eigene-eintragen'); pg.wait_for_timeout(150)
    assert app(pg, 'app.ui.route.name') == 'eigene' and 'zwischen 1 und 8' in pg.inner_text('.toast') and not saved(pg)['sessions']
    pg.click('#eigene-start'); pg.wait_for_timeout(150); assert app(pg, 'app.ui.route.name') == 'eigene' and pg.query_selector('.wach-video') is None
    pg.fill('#eigene-minuten', '30'); pg.keyboard.press('Enter')
    pg.fill('#eigene-tempo', '4'); pg.click('#eigene-eintragen'); pg.wait_for_timeout(200)
    se = saved(pg)['sessions']
    assert len(se) == 1 and se[0]['speed'] == 4 and se[0]['kcal'] == 125 and se[0]['kcalExtra'] == 90 and se[0]['seconds'] == 1800, se
    assert saved(pg)['own'] == {'name': 'Walkingpad im Büro', 'minutes': 30, 'speed': 4}
    # Verlauf zeigt Tempo und Schätzung.
    go(pg, 'verlauf'); hist = pg.inner_text('#historie')
    assert '4 km/h' in hist and 'etwa 125 kcal' in hist, hist
    pg.evaluate("document.querySelector('#historie').scrollIntoView({block: 'center'})"); c.shot('verlauf')
    # Timer mit Tempo: am Ende steht der Verbrauch für die gelaufene Zeit.
    go(pg, 'eigene'); pg.wait_for_selector('#eigene-tempo')
    assert pg.input_value('#eigene-tempo') == '4', 'das Tempo vom letzten Mal ist nicht vorgeschlagen'
    pg.click('#eigene-tempo-wahl-4'); pg.click('#eigene-schnell-1'); pg.click('#eigene-start'); pg.wait_for_selector('#eigene-uhr')   # 6 km/h, 20 Minuten
    assert '6 km/h' in pg.inner_text('#eigene-tempo-an')
    pg.evaluate("window.__movaNow = '2026-12-21T09:40:20'"); pg.wait_for_function("document.getElementById('eigene-uhr').textContent === '09:40'")
    pg.click('#eigene-beenden'); pg.wait_for_selector('#eigene-fertig')
    last = saved(pg)['sessions'][-1]
    assert last['seconds'] == 600 and last['speed'] == 6 and last['kcal'] == 65, last   # 4,8 MET × 3,5 × 80 ÷ 200 × 10 = 67, gerundet 65
    assert 'etwa 65 kcal' in pg.inner_text('#eigene-fertig-kcal')
    c.shot('fertig')
    pg.click('#eigene-zurueck')
    # Ohne Tempo: keine Zahl. Unter "Ich" stehen die Angaben und lassen sich löschen.
    go(pg, 'eigene'); pg.click('#eigene-tempo-wahl-0'); pg.click('#eigene-eintragen'); pg.wait_for_timeout(150)
    assert saved(pg)['sessions'][-1]['kcal'] is None and saved(pg)['sessions'][-1]['speed'] is None
    go(pg, 'ich'); assert '178 cm' in pg.inner_text('#ich-koerperdaten') and '80 kg' in pg.inner_text('#ich-koerperdaten')
    pg.click('#ich-koerperdaten'); pg.wait_for_selector('#koerper-loeschen')
    assert pg.input_value('#koerper-gewicht') == '80'
    pg.click('#koerper-loeschen'); pg.wait_for_timeout(150)
    assert saved(pg)['body'] == {'height': None, 'weight': None, 'age': None, 'sex': None} and app(pg, 'app.ui.route.name') == 'ich'
    assert saved(pg)['sessions'][0]['kcal'] == 125, 'alte Einträge verlieren ihre Schätzung'
    assert not c.errors, c.errors


def kraft_einzeln(c, model, training):
    sections = ['anl-wofuer', 'anl-start', 'anl-ablauf', 'anl-achten', 'anl-dauer', 'anl-atmung', 'anl-abschluss']
    st = base(checkins=CHECKIN, limits=OFFEN); st['profile']['model'] = model
    pg = c.open(st, size=(390, 844))
    ids = app(pg, "app.exercises().filter((e) => e.group === 'kraft').map((e) => e.id)")
    assert len(ids) == 67, len(ids)
    low = 999
    for ex in ids:
        pg.evaluate("(id) => import('./js/ui/launch.js').then((m) => m.openExercise(window.__mova, window.__mova.ex(id)))", ex)
        pg.wait_for_function("(id) => window.__mova.ui.session && window.__mova.ui.session.plan.items[0].id === id && !!document.querySelector('#uebung-start')", arg=ex)
        ready(pg, '.uebung > .player .figur')
        f0 = film(pg); loop = app(pg, 'app.ui.stage.total')
        assert f0['quelle'] == 'film' and f0['sichtbar'] and not f0['paused'] and abs(f0['d'] - loop) < 0.2, (model, ex, f0, loop)
        assert f'videos/{model}/{ex}.mp4' in ohne_code(' '.join(pg.evaluate("performance.getEntriesByType('resource').map((r) => r.name)"))), (model, ex)
        seen = {picture(pg, '.uebung > .player .figur')}
        for _ in range(5):
            pg.wait_for_timeout(350); seen.add(picture(pg, '.uebung > .player .figur'))
        assert len(seen) >= 3, f'{model}/{ex}: im Film ist keine Bewegung zu erkennen'
        assert ink(pg, '.uebung > .player .figur') > 0.04 and pg.is_hidden('#p-hinweis'), f'{model}/{ex}: Bild leer oder als Vorschaubild gekennzeichnet'
        got = pg.evaluate("[...document.querySelectorAll('#anleitung > section[id]')].filter((e) => e.textContent.trim().length > 30).map((e) => e.id)")
        assert got == sections, f'{model}/{ex}: Anleitung unvollständig: {got}'
        assert len(pg.query_selector_all('#anl-start dd')) == 5 and len(pg.query_selector_all('#anl-ablauf ol li')) >= 2 and len(pg.query_selector_all('#anl-achten li')) >= 5, (model, ex)
        assert pg.query_selector('#anl-leichter') and len(pg.query_selector_all('#stufen li')) >= 2 and pg.query_selector('#stufen .gewaehlt'), f'{model}/{ex}: Stufen oder leichtere Alternative fehlen'
        assert len(pg.text_content('#schritt').strip()) > 10 and pg.query_selector('#ablauf li.aktuell') and not overflow(pg), (model, ex)
        box = pg.evaluate("(() => { const r = document.querySelector('.uebung > .player .buehne').getBoundingClientRect(); return [r.width, r.height]; })()")
        assert box[0] >= 300 and box[1] >= 280, f'{model}/{ex}: Bild zu klein: {box}'
        low = min(low, round(box[1]))
        if training:
            start_training(pg); pg.wait_for_timeout(400)
            assert pg.text_content('#p-phase') == 'Ausgangsposition' and in_view(pg, '#uebung-pause') and in_view(pg, '#timer') and in_view(pg, '#schritt'), f'{ex}: Training passt nicht auf den Bildschirm'
            intro = app(pg, 'app.ui.stage.info().seg.t1')
            pg.evaluate("(t) => window.__mova.ui.stage.seek(t)", intro + 1.0); pg.wait_for_timeout(600)
            f = film(pg); assert f['zeigt'] == 'film' and not f['paused'], f'{ex}: im Training läuft der Film nicht: {f}'
        app(pg, 'app.ui.session = null')
    print('      geprüft:', len(ids), 'Kraftübungen,', model, '; kleinste Bildhöhe', low, 'px')

@test
def jede_kraftuebung_einzeln_mann(c):
    kraft_einzeln(c, 'mann', True)

@test
def jede_kraftuebung_einzeln_frau(c):
    kraft_einzeln(c, 'frau', False)

# ---------------------------------------------------------------------------

def main():
    only = [w for w in os.environ.get('NUR', '').split(',') if w]
    skip = [w for w in os.environ.get('OHNE', '').split(',') if w]
    if SHOTS: os.makedirs(SHOTS, exist_ok=True)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=SERVE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.7)
    ok = 0; failed = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=CHROME)
            for fn in TESTS:
                if only and not any(w in fn.__name__ for w in only): continue
                if any(w in fn.__name__ for w in skip): continue
                c = Ctx(browser, fn.__name__); t0 = time.time()
                try:
                    fn(c)
                    if c.errors: raise AssertionError('Fehler in der Konsole: ' + ' | '.join(c.errors[:3]))
                    ok += 1; print(f'ok    {fn.__name__}  ({time.time() - t0:.0f} s)', flush=True)
                except Exception as e:
                    failed.append(fn.__name__)
                    msg = str(e).split('\n')[0][:400] or traceback.format_exc().strip().split('\n')[-1]
                    line = [l for l in traceback.format_exc().split('\n') if 'run.py' in l][-1].strip() if 'run.py' in traceback.format_exc() else ''
                    print(f'FEHLER {fn.__name__}: {msg}  [{line[-60:]}]', flush=True)
                    try: c.shot('fehler')
                    except Exception: pass
                for ctx in list(browser.contexts): ctx.close()
            browser.close()
    finally:
        srv.terminate()
    print(f'\n{ok} von {ok + len(failed)} Browser-Tests bestanden' + (f'. Fehlgeschlagen: {", ".join(failed)}' if failed else ''))
    sys.exit(1 if failed else 0)

if __name__ == '__main__':
    main()
