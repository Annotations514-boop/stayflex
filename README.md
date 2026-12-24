# Stay Flex

Kurze, ruhige Bewegungs- und Atemeinheiten für den Alltag. Jede Übung wird als Film vorgemacht (aus einem geriggten 3D-Modell gerendert) und Schritt für Schritt erklärt. Web-App ohne Framework und ohne Build-Schritt.

**Wichtig:** Die Übungsinhalte sind ein Entwurf und nicht physiotherapeutisch geprüft. Stay Flex ersetzt keine ärztliche Untersuchung und keine Physiotherapie.

Auf GitHub und bei Strato veröffentlichen: siehe [VEROEFFENTLICHEN.md](VEROEFFENTLICHEN.md).

## Starten

```
npm run serve        # öffnet einen kleinen Webserver auf http://localhost:8765
```

Die App braucht einen Webserver, weil sie JavaScript-Module lädt. `index.html` direkt per Doppelklick öffnen funktioniert nicht.

## Testen

```
npm test             # 90 Logiktests (Node ab Version 22, keine weiteren Pakete)
npm run test:browser # 37 Browser-Tests (34 schnelle, 3 lange Einzelprüfungen aller Übungen) (Python 3, `pip install playwright`, Chrome); rund 16 Minuten. Teilläufe: NUR=<Namensteil>, OHNE=<Namensteil>, WURZEL=<Ordner>
```

Die Browser-Tests erwarten Chrome unter `/usr/bin/google-chrome`. Die 3D-Darstellung wird im Test per Software berechnet (SwiftShader).

## Fremde Bestandteile

- `models/`: Figuren aus der Microsoft Rocketbox Avatar Library, MIT-Lizenz (`models/LICENSE-Rocketbox.md`).
- `vendor/`: three.js 0.170 mit GLTFLoader, MIT-Lizenz (`vendor/LICENSE-three.txt`).
- `fonts/`: Instrument Sans und Instrument Serif, SIL Open Font License.
- `posters/`: Vorschaubilder, mit `tools/poster.py` aus den Modellen gerendert.
- `videos/`: Filme der Bewegungsabläufe, mit `tools/film.py` aus den Modellen gerendert (braucht Chrome und ffmpeg), danach `python3 tools/filme-liste.py`.

## Mehr

Alles Weitere steht in [docs/DOKUMENTATION.md](docs/DOKUMENTATION.md): alle Funktionen, die 3D-Figur, Auswahlregeln, Teststand, offene Arbeiten.
