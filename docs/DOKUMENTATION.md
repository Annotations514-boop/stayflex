# Stay Flex (früher MOVA): Dokumentation (Version 2.3.1)

Stand: 23. Dezember 2026. Version 1.5.0 stellt die Übungen auf die Startseite, schätzt bei der eigenen Einheit den Kalorienverbrauch und nimmt die Entwurfs-Hinweise aus der App (Abschnitt „Neu in 1.5“). Version 1.4.1 machte die Auswahl nach Körperbereich zur Startseite von „Übungen“ und bringt beim Timer den Schalter „Bildschirm anlassen (Versuch)“ (Abschnitt „Neu in 1.4“, „Änderung 1.4.1“). Version 1.4.0 brachte die Auswahl nach Körperbereich mit Lockerung und Stärkung und die eigene Einheit mit einstellbarer Zeit, zum Beispiel für das Walkingpad (Abschnitt „Neu in 1.4“). Version 1.3.4 führt die Kniebeuge bis zur Waagerechten und verhindert, dass Arme und Hände durch den Körper greifen (Abschnitt 0, „Korrektur 1.3.4“). Version 1.3.3 prüfte jede Übung gegen die fachlich übliche Ausführung, baute die Kniebeuge und vier weitere Übungen neu und hält stehende Füße am Platz (Abschnitt 0, „Korrektur 1.3.3“). Version 1.3.2 baute den Bird Dog nach Fachquellen neu auf, behob eine verdrehte 3D-Figur und brachte das doppelte Tempo (Abschnitt 0, „Korrektur 1.3.2“). Version 1.3.1 korrigierte Haltungen, die nicht zeigten, was die Anleitung sagt (Abschnitt 0, „Korrektur 1.3.1“). Version 1.3 bringt den zweiten Hauptbereich „Kraft & Stabilität“: Kräftigen ohne Gewichte und Geräte, in Stufen und mit Eignungsprüfung. Version 1.2 baute das Übungssystem um: Jede Übung wird als Film vorgemacht und Schritt für Schritt erklärt. Version 1.1 brachte das verbindliche Design „Editorial Premium“ und das schnelle Laden, Version 1.0 (21. Dezember) den Relaunch mit 3D-Figur, Körperkarte, Alternativen, Programmen, Routinen, Wochenplan, Körperwissen und Inhaltsverwaltung.

## Neu in 1.5: Übungen auf der Startseite, Kalorienschätzung

### 1. Startseite

Die bisherige Startseite gefiel nicht. Sie beginnt jetzt mit den Übungen.

- **Aufbau:** Begrüßung mit Tagesform; die sechs Körperbereiche mit Bild; „Alle Übungen“ (und Favoriten, wenn es welche gibt); die Einheit des Tages als ruhige Fläche mit „Jetzt bewegen“ und 2, 5 oder 10 Minuten; diese Woche mit „Eigene Einheit hinzufügen“.
- **Weggefallen:** der große Film oben, „Für deinen Alltag“ (die Alltagsprogramme stehen unter Plan) und „Zuletzt gemacht“. Die Startseite lädt keinen Film mehr.
- **Navigation:** fünf Punkte statt sechs: Start, Kraft, Plan, Verlauf, Ich. Der frühere Punkt „Übungen“ ist die Startseite.
- **Ruhetag:** Bei starken Schmerzen im Check-in steht der Hinweis dazu über den Übungen.
- Damit gilt die frühere Vorgabe „Startseite mit genau sieben Teilen“ nicht mehr.

### 2. Kalorienschätzung für die eigene Einheit

- **Angaben:** Größe, Gewicht, Alter und Geschlecht unter „Ich“ oder direkt aus dem Formular der eigenen Einheit. Sie bleiben auf dem Gerät und lassen sich dort löschen.
- **Tempo:** im Formular in km/h (1 bis 8), frei eingebbar oder 3, 4, 5, 6 zum Antippen; „Ohne“ für alles, was kein Gehen ist. Das Tempo vom letzten Mal ist vorgeschlagen.
- **Anzeige:** im Formular sofort beim Einstellen, nach dem Timer für die tatsächlich gelaufene Zeit, im Verlauf an jedem Eintrag und in der Übersicht. Beispiel: „Etwa 125 kcal, davon rund 90 zusätzlich zum Ruheverbrauch“.
- Ohne Tempo oder ohne vollständige Angaben gibt es keine Zahl. Spätere Änderungen der Angaben ändern alte Einträge nicht.

**Rechnung** (`js/core/energy.js`)

1. Belastung beim Gehen nach Tempo als MET-Wert aus dem 2024 Adult Compendium of Physical Activities (Gehen, eben, fester Untergrund): unter 3,2 km/h 2,3 · 3,2 bis 3,9 km/h 2,8 · 4,0 km/h 3,0 · 4,5 bis 5,5 km/h 3,8 · 5,6 bis 6,3 km/h 4,8 · 6,4 bis 7,1 km/h 5,5 · 7,2 bis 7,9 km/h 7,0 · ab 8,0 km/h 8,5. Jeder Wert gilt für die Mitte seines Bereichs, dazwischen wird gerade verbunden; das Verbinden ist eine eigene Vereinfachung.
2. Verbrauch je Minute = MET × 3,5 × Gewicht in kg ÷ 200 (ein MET sind 3,5 ml Sauerstoff je kg und Minute, ein Liter Sauerstoff rund 5 kcal).
3. Ruheverbrauch in derselben Zeit nach Harris-Benedict aus Größe, Gewicht, Alter und Geschlecht. Verbrauch minus Ruheverbrauch ist der zusätzliche Verbrauch durch die Bewegung.
4. Gerundet auf 5 kcal.

Beispiel: 80 kg, 178 cm, 45 Jahre, Mann, 4 km/h, 30 Minuten: 3,0 × 3,5 × 80 ÷ 200 × 30 = 126, angezeigt 125 kcal; Ruheverbrauch in 30 Minuten rund 37 kcal; zusätzlich rund 90 kcal.

Die Zahl ist eine Schätzung für Erwachsene (18 bis 99 Jahre) beim Gehen in der Ebene. Steigung, Festhalten am Griff und die Anzeige des Walkingpads selbst können deutlich abweichen.

### 3. Hinweise

Die Texte „Entwurf“, „nicht fachlich geprüft“ und „Versuch“ sind auf Wunsch aus der App genommen (Kraft, Körperbereiche, Übungsseite, Einstellungen, Schalter „Bildschirm anlassen“). Geblieben ist in den Einstellungen der Satz, dass MOVA keine ärztliche Untersuchung und keine Physiotherapie ersetzt.

### 4. Hosting außerhalb von Claude

Die App besteht nur aus Dateien (HTML, CSS, JavaScript, Bilder, Filme) und läuft von jedem Webspace mit HTTPS; die Browser-Tests laufen gegen genau diese Dateien an einem einfachen Webserver. Alle Eingaben liegen im Speicher des Browsers auf dem jeweiligen Gerät, es wird nichts an den Server gesendet. Ein Login schützt deshalb keine Daten; er wäre erst nötig, wenn Daten auf dem Server liegen sollen (mehrere Geräte, Abgleich). Soll nicht jeder die Adresse öffnen können, genügt ein Passwortschutz für das Verzeichnis beim Hoster. Gegen Datenverlust (Browserdaten gelöscht, neues Gerät) hilft die Sicherung in den Einstellungen.

**Stand der Tests für 1.5.0:** 90 Logiktests und 36 Browser-Tests bestanden, gegen die ausgelieferten 485 Dateien.

### Änderung 2.3.1: Befunde der Gesamtprüfung behoben

- **Favoriten-Filter:** Die Favoriten aus dem Menü und die Liste im Reiter Übungen haben getrennte Filter. Vorher zeigte der Reiter nach einem Besuch der Favoriten nur noch diese.
- **Film bei Kraftübungen:** Der Schritt-Text ist kleiner gesetzt (1,08rem), der Film hat wieder mindestens 280 Pixel Höhe. Der Fehler kam mit der breiteren Schrift des Graphit-Designs.
- **Zurück-Knopf** auf Verlauf, Profil und Programme heißt „Zurück“ statt „Menü“, weil er auch zur Startseite führen kann.
- **Texte:** „im Menü unter Profil“ statt „unter Ich“; kein Verweis mehr auf den Wochenplan.
- **Sicherung einspielen:** Leere oder unbrauchbare Einträge werden aussortiert, statt jede Seite abbrechen zu lassen (neuer Logiktest).
- **Aufgeräumt:** Wochenplan vollständig entfernt (Zustand, `setWeekDay`, `plannedFor`, `weekdayOf`), ebenso `focusEntry`, `libraryRows`, `ownEntryButton` und die Stilregeln der entfernten Startseiten-Karte. Nicht zusammengeführt: Die Graphit-Regeln liegen in der Stildatei weiter als Schicht über den älteren Regeln.
- **Stand:** 90 Logiktests, 34 schnelle Browser-Tests und die drei langen Einzelprüfungen aller Übungen (Beweglichkeit, Kraft Mann, Kraft Frau) bestanden, gegen die ausgelieferten Dateien.

### Version 2.3.0: Lob nach jeder Übung und jeder Einheit

- Neu `js/ui/praise.js`: acht wechselnde Lobworte („Gut gemacht!“, „Klasse!“, „Stark!“, „Super gemacht!“, „Sehr gut!“, „Toll gemacht!“, „Prima!“, „Bravo!“) und ein Zeichen, bei dem der Haken aufspringt und acht kleine Funken nach außen fliegen. Mit „Bewegung reduzieren“ steht nur der Haken.
- Wo es erscheint: nach jeder einzelnen Übung im Training (statt „Geschafft“), auf dem Abschluss jeder Einheit (Beweglichkeit und Kraft; der bisherige freundliche Satz steht darunter), nach dem Walkingpad-Timer und beim Nachtragen ohne Timer als kurze Meldung oben, die nach drei Sekunden verschwindet.
- Bewusst nur Lob für das Getane: keine Punkte, Serien, Ranglisten oder Vergleiche (kein Druck).
- Stand: 90 Logiktests, 34 schnelle Browser-Tests bestanden.

### Änderung 2.2.1: Muskelgruppen im Wissen klappen an Ort und Stelle auf

- Im Reiter Wissen öffnet ein Tipp auf eine Muskelgruppe den Text und die passenden Übungen direkt darunter (wie die Fragen darüber), statt auf eine eigene Seite zu wechseln. Die Unterseite je Muskelgruppe gibt es nicht mehr. Nur der Tipp auf eine Übung öffnet wie überall die Übung; danach ist die Gruppe weiter aufgeklappt.

### Version 2.2.0: Reiter „Übungen“ mit Beweglichkeit und Kraft

- Der Reiter „Kraft“ heißt jetzt **Übungen** (Route weiter `kraft`). Oben stehen zwei große Karten nebeneinander: **Beweglichkeit** (Lockern, mobilisieren, entspannen) und **Kraft** (Stärken ohne Geräte), jeweils mit der Zahl der passenden Übungen. Die gewählte Karte ist dunkel. Beim ersten Öffnen ist Beweglichkeit gewählt, danach die zuletzt gewählte.
- Beweglichkeit zeigt die ganze Übungsliste mit Suche und Filtern (bisher „Alle Übungen“ hinter einer Zeile auf der Startseite). Kraft zeigt Programme und Kraftübungen wie bisher.
- Damit nichts doppelt steht: Die Zeilen „Alle Übungen“ und „Favoriten“ auf der Startseite sind entfernt (Favoriten stehen im Menü), ebenso die Zeile „Nach Körperbereich“ auf der Kraftseite. Die Startseite bleibt der Einstieg über den Körperbereich.
- Stand: 90 Logiktests, 34 schnelle Browser-Tests bestanden.

### Version 2.1.0: neue Leiste mit Walkingpad, Wissen und Menü

Auf Wunsch: Der Reiter „Plan“ entfällt (kein fester Plan, weil ohne Druck). Verlauf und Ich wandern in ein Menü, dazu kommen eine Wissensseite und ein eigener Reiter für das Walkingpad.

- **Leiste unten:** Start, Kraft, Walkingpad, Wissen, Menü.
- **Walkingpad** (Route `eigene`): die bisherige „eigene Einheit“ als Reiter. Nach dem Eintragen bleibt man dort. Die Karten dazu auf der Startseite und die Knöpfe in Verlauf und Plan sind entfernt, damit nichts doppelt steht.
- **Wissen** (Route `wissen`, neu, `js/ui/screens/knowledge.js`): sieben kurze Texte zum Aufklappen (Lockerung oder Stärkung, wie oft, Atmen, wenn es zieht, langes Sitzen, Walkingpad, Kalorienschätzung) und die Muskelgruppen aus dem Körperwissen. Ein Tipp auf eine Muskelgruppe zeigt die dazu passenden, angebotenen Übungen. Der Richtwert 150 bis 300 Minuten pro Woche stammt aus den Bewegungsempfehlungen der WHO (2020). Keine Diagnosen, keine Heilversprechen.
- **Menü** (Route `menue`, neu, `js/ui/screens/menu.js`): Verlauf, Profil, Favoriten, Programme und Routinen, Einstellungen. Diese fünf Seiten sind Unterseiten mit „Zurück“ zum Menü.
- **Profil** (früher „Ich“): Name, Figur, Körper, dazu PDF-Übersicht und Inhaltsverwaltung. Favoriten, Routinen und Einstellungen stehen nur noch im Menü.
- **Programme und Routinen** (früher „Plan“): Alltagsprogramme und eigene Routinen. Der Wochenplan ist entfernt; ein früher gespeicherter Plan wird ignoriert, es gilt immer der Vorschlag des Tages.
- Stand: 90 Logiktests, 34 schnelle Browser-Tests (neu: Wissen) bestanden. Die drei langen Einzelprüfungen aller Übungen liefen zuletzt mit 1.5.1.

### Änderung 2.0.1: Name „Stay Flex“

- Die App heißt jetzt **Stay Flex** (vom Nutzer gewählt); „Regsam“ aus 2.0.0 ist ersetzt. Betrifft Kopfzeile, Seitentitel, Texte, PDF, Kalenderdatei und Dateinamen (`stayflex-…`). Speicherschlüssel bleiben `mova.v1` und `mova.timer`.

### Version 2.0.0: neuer Name „Regsam“, neues Design „Graphit“

Auf Wunsch: Der Name MOVA und das bisherige Aussehen („Editorial Premium“) haben nicht gefallen. Die frühere Vorgabe der verbindlichen Palette ist damit aufgehoben.

- **Name:** Die App heißt jetzt **Regsam** (Kopfzeile, Seitentitel, alle Texte, Übersicht/PDF, Kalenderdatei, Dateinamen der Sicherung). Das Zeichen (Bogen mit Punkten) bleibt. Intern unverändert, damit gespeicherte Daten erhalten bleiben: Speicherschlüssel `mova.v1` und `mova.timer`. Ältere Abschnitte dieser Dokumentation nennen die App weiter MOVA.
- **Design „Graphit“:** Hintergrund #FAF9F7, Text und dunkle Leisten #1F2124, Knöpfe #2B2E33, Hervorhebung Mint #BFE0D2, Karten #EEECE8, Bühne der Filme #E8E3DA (diese Farbe steckt in den Filmen und bleibt deshalb).
- Kopfzeile und Leiste unten sind dunkel (Graphit), der gewählte Punkt ist Mint. Überschriften serifenlos und kräftig (Instrument Sans 700) statt Serifenschrift. Knöpfe mit abgerundeten Ecken statt Pillenform, Karten mit größerem Radius. Weiter ohne Verläufe und Schatten.
- Aufbau der Seiten, Navigation und Funktionen sind unverändert.
- Stand: 90 Logiktests und die 33 schnellen Browser-Tests bestanden. Die drei langen Einzelprüfungen aller Übungen liefen zuletzt mit 1.5.1.

### Änderung 1.6.1: Farbordnung und Namen aus 1.6.0 zurückgenommen

- Die Änderungen aus 1.6.0 haben nicht gefallen und sind vollständig zurückgenommen. Es gilt wieder der Stand von 1.5.4: Leiste mit Start, Kraft, Plan, Verlauf, Ich; Kacheln und Tageseinheit auf Beige, eigene Einheit auf Weinrot.
- Der folgende Abschnitt zu 1.6.0 beschreibt also einen Stand, den es nicht mehr gibt.

### Änderung 1.6.0: Farbordnung und Namen (zurückgenommen)

- **Namen in der Leiste:** Start, Kraft, Woche (vorher Plan), Fortschritt (vorher Verlauf), Profil (vorher Ich). Seitentitel entsprechend: „Wochenplan“, „Fortschritt“; Verweise im Text angepasst. Die internen Routen heißen unverändert (plan, verlauf, ich).
- **Farbordnung, weiter nur die fünf Farben:** Lockerung ist Rosé, Stärkung ist Weinrot, überall gleich: als Marken auf den Kacheln der Startseite und als Punkt vor den Überschriften auf der Bereichsseite. Startseite mit drei getrennten Flächen: Kacheln hell mit feinem Rand, Tageseinheit auf Rosé, eigene Einheit auf Weinrot. Der gewählte Punkt der Leiste ist mit Rosé hinterlegt.
- Stand: MOVA 1.6.0. 90 Logiktests und die 33 schnellen Browser-Tests bestanden.

### Änderung 1.5.4: Texte überarbeitet

- Ein Begriff pro Sache: „Körperangaben“ (statt wechselnd „Angaben“ und „Größe, Gewicht, Alter und Geschlecht“), „Tempo“ (statt auch „Geschwindigkeit“), „Tagesform“ (statt auch „Check-in“).
- Dialog „Timer abbrechen?“: Knöpfe heißen „Weiterlaufen lassen“ und „Timer abbrechen“ (vorher „Weitermachen“ und „Abbrechen“, was doppeldeutig war). Text: „Die bisherige Zeit wird nicht eingetragen.“
- Leere Zustände sagen, was fehlt und wie es weitergeht (Verlauf, Körperbereich ohne passende Übung).
- Hinweis zu „Bildschirm anlassen“ gekürzt; Meldung bei fehlendem Namen nennt ein Beispiel.
- Stand: MOVA 1.5.4.

### Änderung 1.5.3: Dauer frei wählbar, Startseite mit Kacheln

- **Dauer der eigenen Einheit:** Die große Zahl ist jetzt ein Eingabefeld: antippen und jede Minutenzahl von 1 bis 240 eintippen. Minus und Plus gehen in Schritten von 1 Minute (vorher 5, Bereich 5 bis 180). Die Schnellwahl 10, 20, 30, 45, 60 bleibt. Die Kalorienschätzung rechnet schon beim Tippen mit.
- **Startseite:** Die sechs Körperbereiche stehen als Kacheln, drei nebeneinander, unter der Überschrift „Wo möchtest du ansetzen?“. Vorher war es eine Liste mit Bildern, die wie die Seite „Kraft“ aussah. Alle sechs sind ohne Scrollen sichtbar.
- Stand: MOVA 1.5.3. 90 Logiktests und die 33 schnellen Browser-Tests bestanden; die drei langen Einzelprüfungen aller Übungen liefen zuletzt mit 1.5.1.

### Änderung 1.5.2: Eigene Einheit und Körperangaben gut sichtbar

- **Startseite:** Eigener Abschnitt „Eigene Einheit“ mit einer großen Karte in der Akzentfarbe (Name, Dauer, Tempo der letzten eigenen Einheit). Der kleine Textlink unter „Diese Woche“ ist entfallen.
- **Körperangaben:** Solange Größe, Gewicht, Alter und Geschlecht fehlen, steht darunter eine zweite Karte „Größe, Gewicht, Alter eintragen“. Im Formular der eigenen Einheit steht dazu ganz oben ein Kasten „Kalorien schätzen?“ mit Knopf. Sind die Angaben da, verschwinden beide; ändern geht über den Knopf im Abschnitt Tempo oder über „Ich“.
- Stand: MOVA 1.5.2.

### Änderung 1.5.1: Leiste unten, Übergänge

- **Leiste unten:** Seit dem Wegfall von „Übungen“ standen die fünf Punkte links gedrängt, weil die Leiste noch sechs Spalten hatte. Jetzt verteilen sie sich gleich breit über die ganze Breite; die Spaltenzahl richtet sich nach der Zahl der Punkte.
- **Übergänge beim Wechseln:** Der neue Bildschirm blendet ein und gleitet ein kurzes Stück herein (0,26 Sekunden). Zwischen den Punkten der Leiste kommt er aus der Richtung, in die man geht; eine Ebene tiefer von rechts, zurück von links. Der Strich über dem gewählten Punkt wächst aus der Mitte. Die Reiter der Übungsseite (Anleitung, Körperwissen, Alternativen) blenden ihren Inhalt von unten ein. Im Training wird nur eingeblendet. Beim bloßen Neuzeichnen bewegt sich nichts, und mit der Geräteeinstellung „Bewegung reduzieren“ entfallen alle Übergänge.
- Tests: 90 Logiktests und 36 Browser-Tests bestanden.

## Neu in 1.4: Auswahl nach Körperbereich, eigene Einheit

### Änderung 1.4.1

**1. „Nach Körperbereich“ ist die Startseite von „Übungen“.** Rückmeldung: Mit der ganzen Liste auf der ersten Seite wird es schnell unübersichtlich.

- Der Punkt „Übungen“ in der Navigation öffnet jetzt die sechs Bereiche, jeder mit Bild und der Zahl der Übungen zur Lockerung und zur Stärkung. Auf Handygröße (390 × 844) passen alle sechs ohne Scrollen auf den Bildschirm.
- Darunter „Alle Übungen“: die bisherige Liste mit Suche, Kategorien und Filtern als eigene Seite. Dort stehen auch Atmung und Entspannung, die zu keinem Bereich gehören. Gibt es Favoriten, steht darunter „Favoriten“.
- „Zurück“ und Wischen führen aus einem Bereich und aus „Alle Übungen“ wieder auf diese Startseite.
- „Kraft“ ist unverändert und behält den Verweis „Nach Körperbereich“.

**2. Bildschirm anlassen beim Timer.** Frage: Wie bleibt der Bildschirm an?

- Der vorgesehene Weg (Screen Wake Lock) geht nicht: Eine eingebettete Seite darf ihn nur nutzen, wenn die einbettende Seite es erlaubt, und die Plattform, auf der die App liegt, erlaubt es nicht. Das kann die App nicht ändern.
- **Sicher wirkt die Einstellung des iPhones:** Einstellungen, Anzeige & Helligkeit, Automatische Sperre, „Nie“ (danach wieder zurückstellen).
- **In der App gibt es einen Versuch:** Schalter „Bildschirm anlassen (Versuch)“ im Formular der eigenen Einheit, von Haus aus aus. Eingeschaltet spielt die App während des Timers ein unsichtbares, stummes Video in einer Schleife (`js/services/awake.js`). Solange ein Video mit Tonspur läuft, sperrt ein Handy den Bildschirm in der Regel nicht; das ist der seit Jahren übliche Ausweg für Webseiten. Das Video endet mit dem Timer.
- **Nicht auf einem iPhone geprüft.** Berichte dazu sind uneinheitlich; es kann sein, dass es dort nicht wirkt. Bekannte Nebenwirkungen: Laufende Musik oder ein Podcast kann anhalten, und auf dem Sperrbildschirm kann eine Wiedergabe erscheinen. Geprüft ist nur, dass das Video in Chrome und in der nachgebauten Claude-Anzeige startet, beim Pausieren weiterläuft und mit dem Timer endet. Nach einem Neuladen der Seite startet es nicht wieder, weil dafür ein Tipp nötig ist.

**Geprüft für 1.4.1:** 86 von 86 Logiktests. 35 von 35 Browser-Tests gegen genau die ausgelieferten Dateien (484), darunter die Einzelprüfung jeder Übung; die Tests für die Bereichsauswahl und die eigene Einheit sind um die neue Startseite, „Alle Übungen“, Favoriten und den Schalter erweitert. Angesehen auf Handygröße und in der nachgebauten Claude-Anzeige: Startseite von Übungen, ein Bereich, „Alle Übungen“, Timer mit eingeschaltetem Schalter; keine Fehlermeldung. Nicht geprüft: echtes iPhone.

### 1. Nach Körperbereich: Lockerung und Stärkung

**Auftrag.** Die Übungen und die Kraftübungen nach Beschwerdebereich gliedern (Rücken, Arme und so weiter). Nach der Wahl des Bereichs listet die App Übungen zur Lockerung und zur Stärkung. Wählbar ist auch, ob man nur Lockerung oder nur Stärkung sehen will.

**Umsetzung**

- Die Übersicht der sechs Bereiche ist seit 1.4.1 die Startseite von „Übungen“ (in 1.4.0 war sie ein Verweis über der Liste). In „Kraft“ steht oben der Verweis „Nach Körperbereich“; er öffnet den zuletzt gewählten Bereich, sonst die Übersicht.
- Sechs Bereiche: **Nacken, Schultern, Arme, Rücken, Hüfte und Leiste, Knie und Beine.** Oben auf der Seite wechselt man den Bereich mit einem Tipp.
- Umschalter **Beides, Lockerung, Stärkung.** Die Wahl bleibt beim Wechsel des Bereichs erhalten.
- **Lockerung:** die sanften Bewegungen aus der Bibliothek, mit Bild, Dauer und Position. **Stärkung:** die Kraftübungen als Familie mit ihren Stufen; sie öffnen in der gewählten Stufe oder der nächstleichteren, die passt.
- Ein Tipp öffnet die Übung wie gewohnt mit Film und Anleitung. „Zurück“ und Wischen führen wieder in den Bereich.

**Zuordnung** (`js/data/focus.js`, von Hand angelegt)

| Bereich | Lockerung | Stärkung |
|---|---|---|
| Nacken | Nicken, Kopf drehen, Kopf neigen, Schultern fallen lassen, Schultern heben und senken | Nacken stabilisieren, Haltung und Aufrichtung, Rudern ohne Gewicht |
| Schultern | Schultern fallen lassen, heben und senken, kreisen, Arme pendeln, Ellbogen nach hinten, Schulterblätter zueinander, Arme nach vorn und zur Seite heben, Zurückschieben im Vierfüßler | Rudern ohne Gewicht, Haltung und Aufrichtung, Wandliegestütz |
| Arme | Arme pendeln, Ellbogen beugen und strecken, Arme nach vorn und zur Seite heben | Rudern ohne Gewicht, Wandliegestütz |
| Rücken | Becken kippen, Rücken rund und lang, Seitneigung, Oberkörper drehen, Vorbeuge, Schulterblätter zueinander, Ellbogen nach hinten | Bauchspannung, Rumpf halten im Sitzen, Haltung, Beckenbrücke, Dead Bug, Bücken mit langem Rücken, Stütz, Bird Dog, Rücken kräftigen in Bauchlage |
| Hüfte und Leiste | Knie zur Seite sinken lassen, Ferse schieben, Knie heben, Gewicht verlagern, Bein zur Seite führen, Auf der Stelle gehen, Zurückschieben im Vierfüßler | Über Kreuz, Beckenbrücke, Becken halten, Bein nach hinten führen, Beinheben, Gleichgewicht, Standwaage |
| Knie und Beine | Füße wippen, Knie strecken, Knie heben, Ferse schieben, Gewicht verlagern, Auf der Stelle gehen | Kleine Kniebeuge mit Festhalten, Fersen heben, Aufstehen und Hinsetzen, Beinheben, Wadenheben, Gleichgewicht, Kniebeuge, Kniebeuge mit Armzug |

Jede Übung mit Körperbereich und jede der 23 Kraft-Familien steht in mindestens einem Bereich. Nicht zugeordnet sind die drei Atemübungen: Sie gehören zu keinem Bereich und stehen weiter unter „Übungen“.

**Was die Auswahl nicht tut**

- **Sie gibt nichts frei.** Gelistet wird nur, was die App ohnehin anbietet: passend zu Einschränkungen, Belastbarkeit und Armhöhe. Was deshalb fehlt, wird je Liste gezählt und genannt. Beispiel: Steht der Rücken unter Belastbarkeit auf „Beschwerden“, ist die Liste „Stärkung“ für den Rücken leer, und die Seite sagt warum.
- **Die Tagesform gilt weiter.** Bei mittleren Schmerzen gibt es an dem Tag keine Kraftübungen (Hinweis auf der Seite). Was heute nicht passt, ist gedimmt und trägt „heute nicht“.
- **Sie ist keine Behandlungsempfehlung.** Die Zuordnung sagt, wofür eine Übung gedacht ist. Sie ist ein Entwurf von mir und nicht fachlich geprüft; das steht auf der Seite.
- Ein Test prüft, dass jede Übung den Bereich, unter dem sie steht, auch in den Sicherheitsregeln trägt (damit ein heute markierter Bereich sie herausnimmt). Zwei Zuordnungen habe ich deshalb gestrichen: „Zurückschieben im Vierfüßler“ beim Rücken und „Becken kippen“ bei der Hüfte. Ausnahmen sind Haltung und Rudern beim Nacken und Haltung bei den Schultern: Sie stützen den Bereich, ohne ihn zu bewegen.

### 2. Eigene Einheit mit einstellbarer Zeit (Walkingpad)

**Auftrag.** Eine Einheit hinzufügen können. Anlass ist ein Walkingpad; die Zeit soll einstellbar sein.

**Umsetzung**

- „Eigene Einheit hinzufügen“ steht unter **Plan** (eigener Abschnitt), im **Verlauf** über der Trainingshistorie und als kleiner Verweis auf der Startseite im Teil „Diese Woche“. Die Startseite hat weiter sieben Teile.
- **Name:** vorbelegt mit „Walkingpad“. Vorschläge zum Antippen: frühere eigene Namen, dazu Walkingpad, Spaziergang, Radfahren. Freie Eingabe bis 30 Zeichen.
- **Dauer:** große Zahl zum Eintippen (1 bis 240 Minuten), Minus und Plus in Schritten von 1 Minute, dazu 10, 20, 30, 45, 60 zum Antippen. Name und Dauer vom letzten Mal sind beim nächsten Mal vorgeschlagen.
- **Timer starten:** eigener Bildschirm mit Restzeit, Fortschritt, Pause und „Jetzt beenden und eintragen“. Ist die Zeit um, wird die Einheit eingetragen. Vorzeitig beendet zählt die gelaufene Zeit (unter einer Minute nichts). „Abbrechen“ trägt nichts ein. Wischen verlässt den laufenden Timer nicht.
- **Ohne Timer eintragen:** für heute oder gestern.
- **Im Verlauf** zählt die eigene Einheit wie jede andere: Einheiten, Minuten, aktive Tage, Wochen- und Monatsansicht, Kalender, Meilensteine. In der Trainingshistorie steht sie als „Eigene Einheit“ und lässt sich dort wieder entfernen. In der Übersicht (PDF) steht sie ebenfalls.

**Wie der Timer rechnet**

- Die Zeit kommt aus der Uhr, nicht aus einem Zähler. Sperrt sich der Bildschirm, läuft sie weiter. Ist sie beim Zurückkommen schon um, wird die Einheit dann eingetragen, und zwar am Tag des Starts.
- Der laufende Timer wird auf dem Gerät gemerkt (`mova.timer`). Lädt die Seite neu, etwa weil das Handy die App im Hintergrund beendet hat, geht er weiter. Ein Timer, der vor mehr als einem Tag gestartet wurde, wird verworfen.
- **Der Bildschirm bleibt nicht von selbst an.** Das Wachhalten des Bildschirms (Screen Wake Lock) erlaubt die Plattform, auf der die App liegt, nicht; das hat die Prüfung in der nachgebauten Claude-Anzeige gezeigt. Seit 1.4.1 gibt es dafür einen Schalter als Versuch (siehe „Änderung 1.4.1“). Bei gesperrtem Bildschirm gibt es keinen Ton am Ende.
- Am Ende klingt der Signalton nur, wenn Signaltöne in den Einstellungen eingeschaltet sind und der Bildschirm offen ist.

**Abgrenzung**

- Eine eigene Einheit enthält keine Übungen der App. Es gibt keinen Film, keine Anleitung, keine Eignungsprüfung und keine Rückmeldung danach.
- Sie ändert nichts an der Schonung: Hat die letzte Einheit aus der App nicht gutgetan, bleibt es danach sanft, auch wenn dazwischen eine eigene Einheit liegt.
- Bei starken Schmerzen im Check-in (ab 7) gibt es an dem Tag keinen Timer, passend zur Regel „keine Bewegung“. Nachtragen bleibt möglich.
- Nicht umgesetzt: eigene Einheit im Wochenplan, Strecke, Schritte, Tempo oder Kalorien, Anbindung an das Gerät, Erinnerung.

### Geprüft für 1.4.0

- **Logiktests:** 86 von 86 bestanden. Zwölf sind neu: sechs Bereiche mit gültigen Einträgen; jede Übung und jede Kraft-Familie ist zugeordnet; jeder Eintrag trägt seinen Bereich auch in den Sicherheitsregeln; gelistet wird nur, was angeboten wird, der Rest wird gezählt; Beschwerden im Rücken und „Bereich auslassen“; Stufenwahl; Umschalter. Eigene Einheit: Eintragen und Zählen im Verlauf; Grenzen für Name und Dauer; Reihenfolge beim Nachtragen; Entfernen nur eigener Einheiten; Schonung bleibt bestehen; alte Daten, Einheit des Tages und Übersicht.
- **Browser-Tests:** 35 von 35 bestanden, gegen genau die ausgelieferten Dateien. Zwei sind neu:
  - *Nach Körperbereich:* Einstieg aus Übungen und Kraft, Übersicht mit sechs Bereichen, Listen und Zahlen, Umschalter, Wechsel des Bereichs, Übung öffnen und zurück, Wischen; nichts Unpassendes in allen sechs Bereichen bei „Beschwerden“ im Rücken; „heute nicht“ bei mittleren Schmerzen.
  - *Eigene Einheit:* Dauer mit Plus, Minus und Schnellwahl, Eintragen für heute und gestern, kein Eintrag ohne Namen, Zählen und Entfernen im Verlauf; Timer mit vorgestellter Uhr (läuft, Pause hält an, Ende trägt ein), vorzeitig beenden, Abbrechen, kein Wegwischen, Neuladen der Seite mitten im Timer und nach Ablauf; kein Timer bei starken Schmerzen.
  - Die beiden neuen Seiten sind zusätzlich in der Prüfung der fünf Farben und in der Prüfung auf fünf Bildschirmgrößen (360 bis 1280 Pixel breit) enthalten.
- **Einzelprüfung jeder Übung** (alle Beweglichkeits- und Kraftübungen, Kraft mit beiden Figuren) am Endstand wiederholt: bestanden.
- **Angesehen auf Handygröße (390 × 844):** Übersicht der Bereiche, Rücken mit beiden Listen, nur Stärkung, „heute nicht“, die Einstiege in Übungen, Kraft, Plan und Startseite, das Formular, der Timer, der Abschluss, der Verlauf.
- **In der nachgebauten Claude-Anzeige:** Start, Übungen und Kraft, „Nach Körperbereich“, Rücken und Hüfte, eine Kraftübung daraus mit Film; Plan, eigene Einheit, Timer starten und pausieren. Keine Fehlermeldung am Endstand. Dort fiel auf, dass das Wachhalten des Bildschirms nicht erlaubt ist.
- **Auslieferung:** 483 Dateien. Geändert oder neu sind 14 Programmdateien, kein Film und kein Bild.

**Nicht geprüft:** auf einem echten iPhone. Insbesondere nicht, ob der Timer dort einen gesperrten Bildschirm und ein Beenden der App im Hintergrund so übersteht wie im Test, und ob der Ton am Ende zu hören ist. Die Zuordnung der Übungen zu den Bereichen hat keine Fachperson geprüft.

## 0. Kraft & Stabilität (neu in 1.3)

### Korrektur 1.3.4: Kniebeuge bis zur Waagerechten, Arme greifen nicht mehr durch den Körper

**Anlass.** Zwei Rückmeldungen nach 1.3.3: Die Kniebeuge geht nicht tief genug, und in den Filmen greift ein Arm oder eine Hand manchmal durch ein anderes Körperteil, zum Beispiel durch das Knie. Beides stimmte.

**1. Kniebeuge**

In 1.3.3 stimmten Stand, Hüfte und Knie, aber nicht die Tiefe: Stufe 1 beugte die Knie nur 50 Grad, Stufe 2 ging bis zur halben Tiefe. Die Stufe bis fast zur Waagerechten hatte ich als hohe Belastung eingestuft; mit der Voreinstellung war sie ausgeblendet. Zu sehen war also nie eine vollständige Kniebeuge.

| Stufe | 1.3.3 | Jetzt |
|---|---|---|
| 1 | Kleine Kniebeuge mit Festhalten, Knie 50 Grad | Kniebeuge mit Festhalten bis zur halben Tiefe |
| 2 | Ohne Festhalten bis zur halben Tiefe | **Kniebeuge:** ohne Festhalten, bis die Oberschenkel waagerecht sind (Hüfte auf Kniehöhe) |
| 3 | Bis fast zur Waagerechten, ausgeblendet | Wie Stufe 2, unten 3 Sekunden halten. Mit der Voreinstellung ausgeblendet |

- Stand schulterbreit, Fußspitzen leicht nach außen, Gesäß geht 25 cm nach hinten, Knie über den Füßen, Fersen am Boden, Rücken gerade: wie in 1.3.3, jetzt in voller Tiefe.
- „Kniebeuge mit Armzug“ geht in Stufe 3 bis fast zur Waagerechten.
- **Die Einstufung habe ich geändert, damit du die Kniebeuge überhaupt angeboten bekommst:** Die Kniebeuge bis zur Waagerechten gilt jetzt als mittlere Belastung für Knie und Hüfte (vorher hoch). Das ist meine Einschätzung, keine fachliche. Der Hinweis in der Anleitung bleibt: nur so tief, wie es sich gut anfühlt; zieht es in der Leiste oder im Knie, flacher bleiben oder Stufe 1 nehmen. Wer Knie oder Hüfte unter Einschränkungen auf „empfindlich“ stellt, bekommt Stufe 2 nicht.

**2. Durchgreifen**

Geprüft hatte ich das bisher nie. Die Haltungen sind Gelenkwinkel; ob eine Hand dabei im Oberschenkel landet, hat nichts verhindert.

- **Messwerkzeug `tools/durch.py`:** geht jeden Bewegungsdurchgang alle 0,1 Sekunden durch und misst am verformten Netz der Figur, ob Ellbogen, Unterarm, Handgelenk oder ein Fingergelenk in Rumpf, Becken, Kopf oder Beinen steckt, im Boden, in der Wand oder in der Sitzfläche. Ergebnis vor der Korrektur (männliche Figur): 38 von 98 Übungen mit mindestens 2,5 cm. Die deutlichsten: „Über Kreuz“ (Unterarm durch den Bauch, Hand im Knie), ruhende Hände im Sitzen (versanken im Schoß), Rudern im Stehen und Seitneigung (Arm im Rumpf), hängende Hände in der Sitzfläche des Hockers.
- **Freistellen der Arme im 3D-Studio** (`js/ui/body.js`, `clearArm` in `js/ui/studio.js`), bei jeder Haltung und in jedem Bild dazwischen: Dringt der Unterarm oder das Handgelenk ein, beugt oder dreht sich zuerst der Unterarm um den Ellbogen. Reicht das nicht, dreht sich der ganze Arm um die Schulter, höchstens 35 Grad. Dringen dann noch die Finger ein, kippt die Hand im Handgelenk, bis sie flach aufliegt. Hände am Holm, an der Wand oder am Boden bleiben, wo sie sind.
- **Körperform aus dem Netz:** Nach jeder Haltung werden die Netzpunkte dorthin gerechnet, wo sie im Bild liegen. Der Abstand eines Punkts ist der Abstand zu den Tangentialebenen der nächsten Netzpunkte, je Körperteil, der kleinste zählt. Das stimmt auch in der Leiste und bei weiter Kleidung.
- **Ruhende Hände im Sitzen** liegen jetzt auf den Oberschenkeln (vorher daneben und halb darin). Das betrifft fast alle Sitzübungen.
- **Hocker:** Sitzfläche 40 statt 46 cm breit, damit hängende Hände daneben Platz haben; sie ist zusätzlich ein Hindernis für die Hände.
- **Stützende Hände** (Vierfüßler, Stütz, Wand) liegen genau flach, die Finger sind gestreckt statt gebeugt.
- **Über Kreuz im Sitzen:** Die Hand hebt sich erst, kommt vor dem Bauch zur Mitte und legt sich dann von oben auf den anderen Oberschenkel. Vorher wanderte sie quer durch die Beine.

**3. Veraltete Filme auf dem Gerät**

Filme und Bilder tragen in der ausgelieferten App jetzt einen Kurzcode ihres Inhalts im Dateinamen (`kniebeuge-2.c944ad3d.mp4`). Ändert sich ein Film, ändert sich sein Name. Ein Gerät kann dann keine ältere Fassung aus seinem Zwischenspeicher zeigen. Ob das bei dir je der Fall war, weiß ich nicht; ausschließen konnte ich es nicht.

**Geprüft für 1.3.4**

- **Logiktests:** 74 von 74 bestanden. Neu sind Tests für die Tiefe der Kniebeuge (Stufe 1 halbe Tiefe, Stufen 2 und 3 Hüfte auf Kniehöhe), für die Sitz-Grundhaltung, für den Bogen bei „Über Kreuz“ und für die Dateinamen mit Kurzcode.
- **Durchgreifen, männliche Figur:** alle 98 Übungen, jeder Durchgang alle 0,1 Sekunden, Schwelle 2 cm: keine Meldung (vorher 38 Übungen mit mindestens 2,5 cm).
- **Durchgreifen, weibliche Figur:** 96 von 98 ohne Meldung. Es bleiben „Marschieren im Stand“ (2,1 cm) und „Gleichgewicht, Stufe 2“ (bis 3,4 cm): Dort berührt der gehobene Oberschenkel die Hand, die sich am Holm festhält. Hände am Holm verschiebe ich absichtlich nicht. Das ist offen.
- **Kniebeuge Stufe 2 gemessen (männliche Figur, tiefster Punkt):** Hüftgelenk 47,2 cm über dem Boden, Kniegelenk 47,2 cm. Knie 13,1 cm vor dem Sprunggelenk, Zehengrundgelenk 12,9 cm. Gesäß 25,5 cm hinter der Ausgangsstellung.
- **Widerspruchsprüfung Text gegen Figur** (`tools/masse.py`), beide Figuren: keine Meldung.
- **Browser-Tests** gegen genau die ausgelieferten Dateien: 33 von 33 bestanden, darunter jede Kraftübung einzeln mit beiden Figuren und jede Beweglichkeitsübung einzeln.
- **Sichtprüfung:** Kontrollbögen aller Haltungen der männlichen Figur nach dem Freistellen (keine abgespreizten Arme, Hände auf den Oberschenkeln, hängende Arme neben der Sitzfläche). Einzelbilder aus den fertigen Filmen: Kniebeuge 1 und 2, Über Kreuz 1 und 2, ruhiges Atmen im Sitzen, Rudern 3 (männlich), Kniebeuge 2 und Über Kreuz 1 (weiblich).
- **In der Vorschau der App:** Start, Kniebeuge öffnen, „Zu Stufe 2 wechseln“, Film lädt unter dem neuen Dateinamen, keine Fehlermeldung.
- **Auslieferung:** Alle 479 Dateien der App sind Byte für Byte mit dem geprüften Stand verglichen und gleich.
- **Alle 196 Filme und alle Standbilder sind neu gerendert.**

**Nicht geprüft:** auf einem echten iPhone; die Filme in Bewegung (nur Einzelbilder); von einer Fachperson. Die weibliche Figur habe ich nur an zwei Übungen im Bild angesehen, sonst nur gemessen.

**Grenzen der Messung.** Sie prüft Arme und Hände gegen Körper, Boden, Wand und Sitzfläche. Nicht geprüft werden Beine gegeneinander, ein Arm gegen den anderen und der Holm. Der Oberarm darf am Rumpf anliegen (bis 3 cm). Die Körperform ist eine Näherung aus rund 4 500 Netzpunkten; kleine Überschneidungen unter 2 cm meldet sie nicht. Die Filme habe ich weiterhin als Einzelbilder gesehen, nicht in Bewegung.

### Korrektur 1.3.3: Jede Übung gegen die übliche Ausführung geprüft

**Anlass.** Die Kniebeuge war auch in 1.3.2 falsch. Der Grund liegt in meiner Prüfung: 1.3.1 und 1.3.2 haben verglichen, ob die Figur zeigt, was der Text sagt. Ob Text und Figur zusammen die **richtige Ausführung** beschreiben, hat das nicht geprüft. Außerdem habe ich die Haltungen auf Kontrollbögen mit 190 Pixel hohen Bildern beurteilt. Darauf sind Fußstellung und Kniewinkel nicht zu erkennen.

**Wie ich diesmal geprüft habe.** Jede Haltung aller 98 Übungen als großes Bild (300 bis 400 Pixel hoch), die auffälligen zusätzlich von vorn und genau von der Seite, dazu die Gelenkpunkte am fertigen 3D-Körper in Zentimetern. Maßstab war die übliche Ausführung aus Gesundheits- und Trainerquellen (Abschnitt 9). Die Kraftübungen habe ich zweimal durchgesehen.

**Was falsch war und jetzt anders ist**

| Übung | Fehler | Jetzt |
|---|---|---|
| Kniebeuge, alle drei Stufen; „Beugen und ziehen“; kleine Kniebeuge im Beweglichkeitsteil | Füße standen eng zusammen. Die Knie schoben bis zu 5 cm vor die Fußspitzen, das Gesäß ging kaum nach hinten. Alle Stufen waren sehr flach. | (Tiefe in 1.3.4 erneut geändert, siehe oben.) Stand schulterbreit, Fußspitzen leicht nach außen. Die Bewegung beginnt in der Hüfte: Das Gesäß geht 16 bis 26 cm nach hinten, als würdest du dich setzen. Die Knie bleiben hinter den Fußspitzen und stehen von vorn gesehen über den Füßen. Rücken gerade, Fersen am Boden. Drei erkennbare Tiefen: klein mit Festhalten, halbe Tiefe frei, tief bis die Oberschenkel fast waagerecht sind. |
| Stütz, Stufe 1 (an der Wand) | War ein gehaltener Wandliegestütz mit gebeugten Ellbogen. Das belastet vor allem die Arme und ist kein Stütz. | Stütz an der Wand, wie er üblich ist: Hände auf Brusthöhe an der Wand, Arme gestreckt, die Füße gehen nacheinander einen Schritt zurück, bis Fersen, Hüfte, Schultern und Kopf eine gerade schräge Linie bilden. 10 Sekunden halten. |
| Wandliegestütz, alle Stufen | Die Wand war ein halbhohes Brett, und die Kamera sah schräg darauf. Es sah aus, als stecke der Kopf in der Wand. Tatsächlich war er 14 bis 30 cm davor. | Die Wand steht vom Boden bis über den Kopf. Die Kamera schaut genau von der Seite, die Wand ist nur noch eine Kante und verdeckt nichts. |
| Wadenheben, alle Stufen; Wadenheben im Beweglichkeitsteil | Die Fersen hoben nur 5 cm ab, im Film kaum zu sehen. | Die Fersen heben so hoch wie möglich: Der Knöchel steigt um 7,6 cm, der Körper steht sichtbar auf den Fußballen. |
| Über Kreuz (Koordination), alle Stufen | Die Hand erreichte das gegenüberliegende Knie nicht, sie blieb auf der eigenen Körperseite. | Der Arm führt vor dem Körper zur anderen Seite, die Hand liegt am Oberschenkel direkt am gehobenen Knie. |
| Knie zur Seite sinken lassen (Rückenlage) | Das ganze Bein wanderte nach außen, der Fuß rutschte 38 cm zur Seite. | Der Fuß bleibt an seinem Platz, nur das Knie sinkt etwa 20 cm zur Seite. |

**Füße bleiben stehen.** Zwischen zwei Haltungen hat die App bisher nur die Winkel überblendet. Bei großen Bewegungen (Kniebeuge, Aufstehen, Vorneigen) wanderte ein stehender Fuß dabei ein Stück über den Boden. Jetzt gilt: Steht ein Fuß vor und nach einer Bewegung am selben Ort, bleibt er auch dazwischen dort; das Bein wird aus Hüfte und Fuß neu berechnet. Ein Knie beugt sich dabei nur in seine natürliche Richtung.

**Ohne Änderungsbedarf nach der Durchsicht:** Bauchspannung, Dead Bug, Stütz auf Knien und gestreckt, Rumpf halten im Sitzen, Brücke, Bein nach hinten führen, Bird Dog, Bein seitlich heben, Rückenheben, Rudern, Nacken, Haltung, Aufstehen vom Stuhl, Bein gestreckt heben, Gleichgewicht, Standwaage, Bücken, Zurückschieben im Vierfüßler und die übrigen 28 Beweglichkeitsübungen.

**Eignung.** Die tiefe Kniebeuge (Stufe 3) belastet Knie und Hüfte hoch und ist mit der Voreinstellung „vorsichtig“ ausgeblendet. Damit sind mit der Voreinstellung 52 der 67 Kraftübungen im Angebot.

**Alle 196 Filme, alle Standbilder und Vorschaubilder sind neu gerendert**, weil die neue Überblendung jede Bewegung mit stehenden Füßen betrifft. 62 Filme (31 Übungen je Figur) haben sich dadurch geändert und sind in der App ersetzt, die übrigen sind bildgleich geblieben.

**Geprüft für 1.3.3**

- Logiktests: 71 von 71 bestanden. Zwei sind neu: „Füße bleiben stehen“ (jede Bewegung aller 98 Übungen) und „Kniebeuge“ (schulterbreiter Stand, Gesäß nach hinten, Knie hinter den Fußspitzen und über den Füßen, Fersen am Boden, gerader Rücken, drei Tiefen).
- Browser-Tests: 33 von 33 bestanden, vollständig neu gelaufen gegen genau den Dateistand in der App (477 Dateien). Darunter jede der 97 Übungen mit Film einzeln auf Handygröße für beide Figuren (kleinste Bildhöhe im Kraftbereich 290 Pixel).
- Messung am 3D-Körper für beide Figuren und alle 98 Übungen: kein Widerspruch zwischen Text und Figur.
- Einzelbilder aus den fertigen Filmen angesehen: Kniebeuge Stufe 2 und 3, Stütz an der Wand, Knie sinken lassen, Wadenheben, Über Kreuz, Wandliegestütz, Vierfüßler, Brücke, Gewicht verlagern, Bücken (männliche Figur). Die geänderten Haltungen der weiblichen Figur als Standbild.
- In der nachgebauten Claude-Anzeige: Die App startet, die Kniebeuge öffnet mit Film und den drei Stufen, keine Fehler.
- Nicht getestet: weiterhin kein echtes iPhone. Die Filme habe ich als Einzelbilder gesehen, nicht in Bewegung. Keine Fachperson hat die Ausführung geprüft.

**Was weiter gilt.** Die Quellen sind Gesundheits- und Trainerportale. Ich habe die Ausführung danach beurteilt, ich bin keine Fachperson. Die Belastungsstufen sind ungeprüfte Entwürfe. Eine fachliche Prüfung durch eine Physiotherapeutin oder einen Physiotherapeuten ersetzt das nicht.

### Korrektur 1.3.2: Bird Dog nach Fachquellen, verdrehte Figur, doppeltes Tempo

**Anlass.** Auch nach 1.3.1 blieb beim Bird Dog der Fußrücken am Boden. Das hatte zwei Ursachen.

1. **Die Übung selbst war in Stufe 1 falsch aufgebaut.** Dort glitt der Fuß nur am Boden nach hinten. Ein Bird Dog hebt das Bein aber vom Boden ab. Ich habe die Ausführung mit Fachquellen abgeglichen (Abschnitt 9) und die Stufen neu geordnet:

| Stufe | Vorher | Jetzt |
|---|---|---|
| 1 Leicht | Fuß gleitet am Boden, hebt nicht ab | Nur das Bein: strecken, gestreckt bis auf Hüfthöhe heben, 2 Sekunden halten. Der ganze Fuß ist in der Luft |
| 2 Mittel | Bein heben | Der klassische Bird Dog: Bein und gegenüberliegender Arm, 3 Sekunden halten |
| 3 Fortgeschritten | Bein und Arm, 3 Sekunden | Bein und Arm, 6 Sekunden halten |

   So beschreiben es die Quellen: Vierfüßlerstand mit Händen unter den Schultern und Knien unter den Hüften; ein Bein gerade nach hinten vom Boden heben; nicht höher als der Rumpf; Rücken gerade, Blick zum Boden, Becken nicht drehen; als Steigerung den gegenüberliegenden Arm dazu und länger halten. Beim Strecken stellen sich jetzt die Zehen auf, die Ferse schiebt nach hinten, der Fußrücken liegt nicht mehr am Boden.

2. **Die 3D-Figur stand um 14 Grad verdreht.** Beim Laden richtet die App das Modell nach vorn aus und nahm dafür nur den linken Fuß. Die Füße zeigen in der Ruhehaltung aber leicht nach außen. Dadurch stand der ganze Körper schräg zur Bewegungsebene. Folgen: Im Vierfüßlerstand und beim Vorbeugen lag eine Hüfte gut 4 cm höher als die andere, eine Seite sah anders aus als die andere (bei der Standwaage war ein Standbein 26° gebeugt, das andere 4°), und ein Fuß, der knapp über dem Boden sein sollte, wurde auf den Boden gezogen. Jetzt zählen beide Füße, die Figur steht gerade, links und rechts sind gleich. Dieser Fehler bestand seit dem 3D-Relaunch (1.0) und betraf alle Übungen.

**Was ich danach getan habe**

- Neues Messwerkzeug `tools/masse.py`: Es misst am fertigen 3D-Körper (nach allen Korrekturen des Studios, nicht nur an den Zahlen der Haltung) je Schritt die Beugung von Knie und Ellbogen und die Höhe jedes Fußes über dem Boden und vergleicht das mit dem Text. Verspricht der Text „gestreckt“, „aufrecht“, „Fuß in der Luft“ oder „Bein heben“, muss die Figur das zeigen.
- Damit gefunden und behoben: bei „Wadenheben auf einem Bein“ und „Gewicht auf ein Bein“ blieb der gelöste Fuß am Boden (jetzt 7 und 6 cm darüber); bei „Bein nach hinten führen“ berührten die Zehen noch den Boden (jetzt 4 bis 6 cm frei, Oberkörper bleibt aufrecht).
- Alle 98 Übungen als Kontrollbogen neu durchgesehen (jede Haltung neben ihrem Text, männliche Figur vollständig).
- **Alle 196 Filme, alle Standbilder, Vorschaubilder und Körperbilder neu gerendert**, weil sich durch die gerade Figur jedes Bild ändert. Die Kameras „Vorne“ und „Hinten“ sind nachgestellt.
- Ebenfalls mit Quellen abgeglichen, ohne Änderungsbedarf: Dead Bug (Arme senkrecht über den Schultern, Hüfte und Knie 90°, unterer Rücken am Boden), Brücke (Linie Schultern, Hüfte, Knie; kein Hohlkreuz), Stütz auf Knien und gestreckt (gerade Linie, Hände unter den Schultern).

**Doppeltes Tempo.** Der Tempo-Knopf unter dem Film schaltet jetzt 1× → 2× → 0,5× → 0,75× → 1×. Bei 2× laufen Film, Ansage und Zähler doppelt so schnell, auch im Training. Haltezeiten sind dann in echter Zeit halb so lang.

**Eignung.** Mit der Voreinstellung sind jetzt 53 der 67 Kraftübungen im Angebot. Beim Bird Dog ist es Stufe 1. Stufe 2 und 3 strecken den Arm über Schulterhöhe und sind deshalb mit „Arme unter Schulterhöhe“ ausgeblendet.

**Geprüft für 1.3.2**

- Logiktests: 69 von 69 bestanden. Browser-Tests: 33 von 33 bestanden, vollständig neu gelaufen gegen genau den Dateistand in der App (477 Dateien). Darunter jede der 97 angebotenen Übungen einzeln auf Handygröße für beide Figuren und der Tempo-Test mit 2×.
- Messung am 3D-Körper für beide Figuren und alle 98 Übungen: kein Widerspruch zwischen Text und Figur.
- Einzelbilder aus den neuen Filmen von Bird Dog, „Gewicht auf ein Bein“ und „Bein nach hinten führen“ angesehen.
- In der nachgebauten Claude-Anzeige: Bird Dog öffnet, der Film läuft mit 2×, das Training startet, keine Fehler.
- Nicht getestet: weiterhin kein echtes iPhone. Die Filme habe ich als Einzelbilder gesehen, nicht in Bewegung.

**Was weiter gilt.** Die Messung prüft nur, was der Text ausdrücklich sagt. Die Quellen sind Gesundheits- und Trainerportale; ich habe damit vier Standardübungen abgeglichen, nicht alle 98. Eine fachliche Prüfung durch eine Physiotherapeutin oder einen Physiotherapeuten ersetzt das nicht.

### Korrektur 1.3.1: Haltungen gegen die Anleitung geprüft

**Anlass.** Beim Bird Dog war das Bein nicht gestreckt. Das war ein Fehler in den Haltungen, nicht nur im Film: In Stufe 1 blieb das Knie um 49° gebeugt, obwohl die Anleitung „bis das Bein lang ist“ sagte. In Stufe 2 und 3 war das Bein nur am höchsten Punkt gestreckt, auf dem ganzen Weg dorthin gebeugt. Meine frühere Sichtprüfung hat das nicht bemerkt, weil die Kontrollbilder zu festen Zeitpunkten gemacht waren und den entscheidenden Moment nicht trafen.

**Was ich danach getan habe.** Für alle 98 Übungen jede angesteuerte Haltung als Bild neben den Text des Schritts gelegt (`tools/haltungen.py`, männliche Figur vollständig, weibliche für die geänderten Übungen) und zusätzlich Knie- und Ellbogenwinkel jeder Haltung gegen den Text ausgewertet.

| Übung | Was falsch war | Jetzt |
|---|---|---|
| Bird Dog, Stufe 1 | Knie blieb 49° gebeugt | Bein gerade von der Hüfte bis zum Fuß, Zehen am Boden (in 1.3.2 neu aufgebaut, siehe oben) |
| Bird Dog, Stufe 2 und 3 | Bein auf dem Weg nach oben gebeugt | Erst am Boden ganz strecken, dann gestreckt heben, gestreckt senken, zurück. Oben 2 bzw. 3 Sekunden halten. Das Bein kommt bis auf Hüfthöhe |
| Beweglichkeit im Vierfüßler, beide Stufen | Ellbogen 63° und 83° gebeugt, obwohl „die Arme werden lang“ | Arme bleiben gestreckt, die Hände bleiben stehen |
| Bein nach hinten führen, alle Stufen | Knie 17° bis 19° gebeugt, Text sagte „gestreckt“ | Bein gestreckt |
| Aufstehen und Hinsetzen, alle Stufen | Im Stand blieben die Knie 16° gebeugt | Aufrecht mit gestreckten Knien. Eine Zwischenhaltung hält die Füße beim Aufstehen am Platz |
| Standwaage, Stufe 2 und 3 | „Bein heben“, der Fuß blieb aber fast am Boden | Oberkörper und Bein neigen sich weiter, der Fuß ist frei in der Luft. Stufe 3 ist dadurch für den Rücken höher eingestuft (3) |
| Stütz, Stufe 3 | Bein beim Zurückschieben 8° gebeugt | gestreckt |
| Knie strecken im Sitzen | Knie blieb 22° gebeugt | fast gestreckt (8°) |
| Wandstütz halten | Text „Ellbogen beugen sich leicht“, Bild zeigte deutlich gebeugte Ellbogen | Text an das Bild angepasst (in 1.3.3 als Stütz mit gestreckten Armen neu aufgebaut) |

Alle betroffenen Filme und Standbilder sind für beide Figuren neu gerendert (30 Filme).

**Folge für die Eignung.** Mit gestreckten Armen kommen die Arme beim Zurückschieben im Vierfüßler über Schulterhöhe (88° und 105° Armhebung). Mit der Voreinstellung „Arme unter Schulterhöhe“ ist diese Übung deshalb jetzt ganz ausgeblendet; vorher war das nur durch die falsch gebeugten Arme verdeckt. Wer die Arme unter Einschränkungen freigibt, bekommt sie. Das Programm „Rumpf und Bauch“ enthält stattdessen die Brücke.

**Neuer Test.** „Gestreckt heißt gestreckt“: Sagt der Text eines Schritts, dass ein Bein oder die Arme gestreckt oder lang sind, oder dass man aufrecht steht, darf das Gelenk in der Haltung höchstens 8° gebeugt sein. Der Test prüft alle Übungen und hätte die Fehler oben gefunden.

**Was der Test nicht kann.** Er prüft nur, was der Text ausdrücklich sagt. Ob eine Übung insgesamt fachlich richtig ausgeführt ist, kann weiterhin nur eine Fachperson beurteilen. Bei den übrigen Übungen habe ich beim Durchsehen keinen Widerspruch zwischen Bild und Text gefunden; das ist meine Einschätzung, keine fachliche Prüfung.

### Der Bereich

MOVA hat einen zweiten Hauptbereich: Kräftigen ohne Gewichte und ohne Geräte. Eine Matte, ein stabiler Stuhl oder eine Wand genügen. Der Bereich hat einen eigenen Punkt „Kraft“ in der Navigation (jetzt sechs Punkte).

**Aufbau**

- Fünf Unterkategorien: Rumpf und Bauch, Rücken, Gesäß und Becken, Schulter und Nacken, Beine, Ganzkörper.
- 23 Übungsfamilien mit zusammen 67 Übungen. 21 Familien haben drei Stufen (leicht, mittel, fortgeschritten), zwei haben zwei. Jede Stufe ist eine eigene Übung mit eigenem Film für beide Figuren, eigener Anleitung und eigener Einstufung.
- Die Übungsseite zeigt die Stufen nebeneinander, mit einem Satz, worin sie sich unterscheiden, und dem Wechsel dazwischen. Die gewählte Stufe merkt sich die App je Familie.
- Sechs Programme: je 5 Minuten Rumpf und Bauch, Rücken und Gesäß, Schulter und Nacken, Beine; je 10 Minuten Ganzkörper sowie Stabilität und Beweglichkeit. Jedes Programm ist eine feste, aufeinander abgestimmte Folge von Familien. Je Familie kommt die Stufe, die du gewählt hast, wenn sie passt, sonst eine leichtere, sonst eine einfachere Übung. Passt auch die nicht, fällt sie mit Begründung weg und das Programm wird mit einer anderen passenden Übung aufgefüllt, zuerst aus derselben Unterkategorie. Passen weniger als die Hälfte der vorgesehenen Übungen, startet das Programm nicht und sagt, warum.
- Anleitung wie bei allen Übungen (Wofür, Ausgangsposition, Ablauf, Worauf achten, Dauer und Wiederholungen oder Haltezeit, Atmung, Abschluss), dazu häufige Fehler und „Wenn es zu schwer ist“ mit der leichteren Stufe oder Übung.

**Eignung: keine Übung gilt von sich aus als für alle geeignet**

- Jede Übung gibt an, wie stark sie Rücken, Hüfte und Leiste, Schultern, Nacken, Knie und Handgelenke belastet (0 bis 3), und was sie voraussetzt (knien, auf die Hände stützen, frei stehen).
- Unter Einschränkungen stellst du je Bereich ein: belastbar, vorsichtig, empfindlich oder Beschwerden. „Beschwerden“ schließt alles aus, was den Bereich belastet. Dazu: nicht knien, nicht stützen, nicht frei stehen, nicht am Boden.
- **Ohne Angaben gilt überall „vorsichtig“.** Dann sind 52 der 67 Übungen im Angebot (Stand 1.3.4). Ausgeblendet sind die fünfzehn mit der höchsten Belastung oder mit Armen über Schulterhöhe, zum Beispiel der Stütz mit gestreckten Beinen, die tiefe Kniebeuge, die Brücke mit Fersenheben, Rückenheben ab Stufe 2 und Bird Dog mit Arm. Plank und Brücke gibt es trotzdem in den Stufen, die passen.
- Die bisherigen Regeln gelten weiter: Armhöhe, „Bereich auslassen“, Körperkarte, Tagesform. Bei mittleren Schmerzen (ab 4), bei „müde“ oder wenn die letzte Einheit nicht gutgetan hat, gibt es an dem Tag keine Kraftübungen. Ein heute markierter Bereich wird ausgelassen. Beispiel: eine leichte Markierung an der Leiste nimmt Brücke, Kniebeuge und Bauchspannung für heute heraus.
- Was nicht passt, wird nicht angeboten und lässt sich nicht starten. Der Bereich sagt, wie viele Stufen ausgeblendet sind, die Übungsseite sagt je Stufe, warum.
- Die Einheit des Tages und die Alltagsprogramme enthalten weiterhin keine Kraftübungen.

**Technik**

- Neue Haltungen: Vierfüßler, Stütz auf Knien und gestreckt, Bauchlage, Brücke, Stütz an der Wand, Aufstehen vom Stuhl, Vorbeugen aus der Hüfte. Sie werden in `js/data/kraft.js` berechnet (Füße, Knie und Hände bleiben an ihrem Platz), nicht frei geschätzt.
- Das 3D-Studio kann jetzt Hände am Boden und an der Wand aufsetzen (flache Hand, Zwei-Knochen-IK), kennt Knie und Rumpfvorderseite als Auflagepunkte und hat eine Wand als Requisit.
- 134 neue Filme (67 Übungen, zwei Figuren), zusammen 23 MB; alle Filme der App zusammen 32 MB. Geladen wird immer nur der Film der Übung, die du ansiehst.
- Die Standbilder der Kraftübungen (Ausgangs- und Endposition) liegen je Figur und Unterkategorie in einem Sammelbild (`tools/kacheln.py`, `js/data/tiles.js`), weil die Plattform nur eine begrenzte Zahl von Dateien annimmt. Die App besteht aus 485 Dateien (Stand 1.5.0). `tools/ausliefern.py` stellt genau diese zusammen.
- Regeln in `js/core/safety.js` (Belastbarkeit), `js/core/composer.js` (Kraftprogramme, Stufenwahl), `js/core/alternatives.js` (nie eine höhere Stufe als Ersatz).

**Geprüft für 1.3**

- Logiktests: 69 von 69 bestanden (Stand 1.3.1). Neu sind dreizehn Tests für Kraft, darunter „Gestreckt heißt gestreckt“: Aufbau der Familien und Stufen, Haltungen ohne Durchdringen des Bodens, Eignungsregeln je Belastbarkeit, Stufenwahl, Programme, Auffüllen und Nichtstarten, Alternativen nie schwerer.
- Browser-Tests in Chrome: 33 von 33 bestanden, nach der Korrektur 1.3.1 erneut vollständig (in mehreren Läufen, weil alle zusammen länger als zehn Minuten brauchen). Neu: der Bereich Kraft mit Stufenwechsel, Programmen und Eignung; **jede der 67 Kraftübungen einzeln auf Handygröße für beide Figuren** (Film geladen und läuft, Bild ändert sich, Anleitung vollständig, nichts über der Figur, Bildfläche mindestens 313 Bildpunkte hoch); für die männliche Figur startet zusätzlich jedes Training. Die 30 Beweglichkeitsübungen sind am selben Stand erneut einzeln geprüft.
- Die Einzelprüfungen und der Bereich Kraft liefen zusätzlich gegen genau den Dateistand, der in der App liegt (477 Dateien).
- Angesehen: alle 67 Kraftfilme der männlichen Figur und ein Teil der weiblichen als Kontaktbögen (vier Bilder je Film); der Bereich, die Übungsseite mit Stufen und die Anleitung auf Handy (390 × 844) und Desktop.
- In der nachgebauten Claude-Anzeige: App startet ohne Fehler, Bereich Kraft öffnet, Film läuft auf der Übungsseite, Training startet. Nach der Korrektur 1.3.1 erneut geladen: ohne Fehler, der Bird Dog öffnet in Stufe 1 und 2 mit dem neuen Ablauf.
- Dabei gefunden und behoben: Ein Programm startete, obwohl nur eine Übung passte; Standbilder zeigten am Desktop Nachbarbilder aus dem Sammelbild.
- Nicht getestet: alles aus Abschnitt 6 „Nicht getestet“ gilt unverändert, vor allem kein echtes iPhone. Die Kraftfilme habe ich als Einzelbilder gesehen, nicht in Bewegung.

**Was fehlt oder schwächer ist, als du es beauftragt hast**

- **Seitstütz** und **isometrische Schulterübungen** sind nicht umgesetzt. Den Seitstütz kann die Figur noch nicht glaubwürdig zeigen (Abstützen auf dem Unterarm in Seitlage). Isometrische Übungen haben keine sichtbare Bewegung; ein Standbild wolltest du ausdrücklich nicht.
- **Sanfte Nackenstabilisierung** und **Beweglichkeit im Vierfüßler** haben zwei statt drei Stufen.
- Die Filme sind weiter aus dem 3D-Modell gerendert, keine professionellen Videos. Die Bewegungen sind verständlich, aber gleichmäßiger als bei einem Menschen. Schwächen im Bild: „Hände an den Schultern“ sieht aus wie erhobene Unterarme; „Hände in den Hüften“ ist nur angedeutet; beim Stütz auf Knien rutschen die Knie nach hinten, statt dass die Hände nach vorn wandern; Finger und Handgelenke sind starr.
- Halteübungen (Stütz, Brücke halten, Gleichgewicht) zeigen das Einnehmen, das Halten und das Lösen. Während des Haltens steht die Figur naturgemäß still; der Zähler läuft, die Ansage sagt „Halten“.
- **Alle Inhalte sind von mir geschrieben und nicht fachlich geprüft:** Übungsauswahl, Stufen, Wiederholungen, Haltezeiten und vor allem die Einstufung der Belastung. Diese Einstufung entscheidet, was dir angeboten wird. Sie ist vorsichtig angesetzt, ersetzt aber keine Einschätzung durch eine Fachperson.
- Kraftprogramme lassen sich noch nicht in den Wochenplan legen und nicht als eigene Routine zusammenstellen. Die Belastbarkeit steht noch nicht im Bericht.
- In der Inhaltsverwaltung lassen sich Kraftübungen wie alle anderen bearbeiten und ausschalten. Stufen und Belastung sind dort nicht änderbar.

## 0.0 Übungssystem: Filme und Anleitungen (aus 1.2)

**Anlass.** Die Figur stand überwiegend als Standbild da, Bewegungsabläufe und konkrete Anleitungen fehlten. Der Grund lag im Aufbau: Die Bewegung wurde auf dem Gerät live in 3D berechnet. Lud das nicht oder spät, blieb das Vorschaubild stehen, ohne dass die App das sagte. Dazu kam, dass viele Bewegungen klein sind und ohne Hinweis kaum auffielen.

**Was jetzt gilt:**

1. **Jede Übung hat einen Film ihres Bewegungsablaufs**, für beide Figuren (62 Filme, MP4, je 80 bis 220 KB, zusammen 9 MB). Die Filme sind aus dem 3D-Modell gerendert (`tools/film.py`), es sind keine Aufnahmen echter Menschen. Ein Film zeigt genau einen Durchgang und läuft als nahtlose Schleife. Er braucht auf dem Gerät kein 3D und kein WebGL.
2. **Hinweise im Bild:** ein Pfeil für die Bewegungsrichtung bei jedem Bewegungsschritt, eine ruhige Fläche hinter der Figur am beteiligten Körperbereich. Bei kleinen Bewegungen wird der Pfeil auf eine Mindestlänge gestreckt und neben das Körperteil gesetzt, bei Kopf und Drehungen steht er über dem Scheitel. Bei Atemübungen pulsiert die Fläche am Bauch mit dem Atem. Über der Figur liegt nichts.
3. **Ausschnitt nach Übung:** Bewegen sich nur Kopf, Schultern oder der Atem, zeigt der Film den Oberkörper groß. Im Liegen ist das Bild quer. „Knie zur Seite sinken lassen“ ist vom Fußende gefilmt, weil die Bewegung sonst in der Blickrichtung läge.
4. **Ansage unter dem Bild**, in Vorschau und Training: Abschnitt (Ausgangsposition, Bewegung, Endposition, Zurück), Atmung, ein Satz, was gerade zu tun ist, und der Ablauf einer Wiederholung als nummerierte Stichworte mit dem aktuellen Schritt. Ohne Stimme lässt sich dieser Text nicht ausblenden: Die Übung muss ohne Ton verständlich sein.
5. **Anleitung in fester Gliederung** auf jeder Übungsseite: Wofür die Übung gedacht ist, Ausgangsposition (Haltung, Füße, Beine, Hände und Arme, Rücken und Kopf), Bewegungsablauf (mit Standbildern von Ausgangs- und Endposition), Worauf du achten musst, Dauer und Wiederholungen (in Zahlen, aus dem Ablauf berechnet), Atmung, Abschluss (wie die Bewegung endet und wie es weitergeht).
6. **Training als Coach:** großes Bild, Ansage, Timer, Wiederholungszähler, Pause, „Übung wiederholen“, vorherige und nächste Übung, Fortschritt der Einheit, „Als Nächstes“. Der Einstieg zeigt die Ausgangsposition mit Beschreibung, der Abschluss sagt, wie die Bewegung endet. Der Film der nächsten Übung lädt, während die aktuelle läuft, und wird beim Wechsel übernommen.
7. **Ehrliche Kennzeichnung.** Reihenfolge: Standbild der Ausgangsposition, dann der Film. Lässt sich der Film nicht laden oder nicht abspielen, zeichnet die App die Bewegung live in 3D. Geht auch das nicht, steht ein Standbild da mit der Aufschrift „Vorschaubild. Die Bewegung lässt sich hier gerade nicht abspielen.“ Die Ansage läuft dann trotzdem.
8. **Live-3D nur noch auf Wunsch:** beim Tippen auf „Blickwinkel“. Vorher wird die 3D-Bibliothek gar nicht geladen.
9. **Einschränkungen gelten überall.** Was nicht zu den hinterlegten Einschränkungen passt, erscheint weder in der Bibliothek noch auf der Startseite, in Programmen oder als Alternative. Die Bibliothek sagt, wie viele Übungen deshalb ausgeblendet sind. Eine solche Übung lässt sich auch über einen alten Favoriten nicht starten.
10. **Qualitätsprüfung je Übung** (`js/core/audit.js`): Film vorhanden, Bewegung im Film erkennbar, Ausgangsposition, Ausführung, Hinweise, Dauer und Wiederholungen, Atmung, Abschluss. Nur was alle acht Punkte besteht, erscheint in der App. Die Inhaltsverwaltung zeigt je Übung, was fehlt.

**Ergebnis der Prüfung: 30 von 31 Übungen bestehen.** Herausgenommen ist die „Kurze Körperreise“: Sie ist eine Wahrnehmungsübung ohne Körperbewegung und kann keinen Bewegungsablauf zeigen. Sie bleibt in der Inhaltsverwaltung sichtbar und als unvollständig gekennzeichnet.

| Übung | Film (Länge) | Bildänderung Mann / Frau | Richtungspfeil | Anleitung | In der App |
|---|---|---|---|---|---|
| Ruhig atmen im Sitzen | ja (10 s) | 11,62 % / 10 % | nein, Atemfläche | vollständig | ja |
| Kurze Körperreise | ja (55 s) | 10,04 % / 10,49 % | nein | vollständig | nein: Bewegung im Film erkennbar |
| Kopf sanft zur Seite neigen | ja (18 s) | 5,42 % / 4,88 % | ja | vollständig | ja |
| Schultern heben und sinken lassen | ja (9 s) | 7,89 % / 5,54 % | ja | vollständig | ja |
| Schultern langsam kreisen | ja (8 s) | 9,61 % / 7,58 % | ja | vollständig | ja |
| Arme nach vorn heben, unter Schulterhöhe | ja (10 s) | 9,56 % / 8,83 % | ja | vollständig | ja |
| Ellbogen sanft nach hinten | ja (9 s) | 6,93 % / 5,84 % | ja | vollständig | ja |
| Becken kippen im Sitzen | ja (10 s) | 11,03 % / 8,73 % | ja | vollständig | ja |
| Rücken rund und lang im Sitzen | ja (10 s) | 12,12 % / 11,78 % | ja | vollständig | ja |
| Sanft zur Seite neigen im Sitzen | ja (18 s) | 10,03 % / 8,95 % | ja | vollständig | ja |
| Ferse schieben in Rückenlage | ja (22 s) | 7,97 % / 6,78 % | ja | vollständig | ja |
| Knie abwechselnd leicht anheben | ja (10 s) | 5,49 % / 4,96 % | ja | vollständig | ja |
| Knie strecken im Sitzen | ja (16 s) | 5,81 % / 6,57 % | ja | vollständig | ja |
| Füße wippen im Sitzen | ja (10 s) | 6,57 % / 5,01 % | ja | vollständig | ja |
| Gewicht verlagern im Stehen | ja (14 s) | 13,19 % / 12,49 % | ja | vollständig | ja |
| Kopf langsam drehen | ja (18 s) | 3,58 % / 3,49 % | ja | vollständig | ja |
| Sanft nicken | ja (10 s) | 5,74 % / 5,74 % | ja | vollständig | ja |
| Schulterblätter zueinander | ja (10 s) | 8,72 % / 7,19 % | ja | vollständig | ja |
| Arme zur Seite heben, unter Schulterhöhe | ja (10 s) | 5,58 % / 5,08 % | ja | vollständig | ja |
| Ellbogen beugen und strecken | ja (8 s) | 4,79 % / 4,44 % | ja | vollständig | ja |
| Arme locker pendeln | ja (5 s) | 6,14 % / 5,09 % | ja | vollständig | ja |
| Oberkörper sanft drehen | ja (18 s) | 6,52 % / 5,17 % | ja | vollständig | ja |
| Aus der Hüfte nach vorn lehnen | ja (11 s) | 16,15 % / 14,32 % | ja | vollständig | ja |
| Fersen heben im Stehen | ja (8 s) | 10,33 % / 8,18 % | ja | vollständig | ja |
| Kleine Kniebeuge mit Festhalten | ja (10 s) | 11,5 % / 9,62 % | ja | vollständig | ja |
| Bein zur Seite führen | ja (14 s) | 9,14 % / 10,17 % | ja | vollständig | ja |
| Auf der Stelle gehen | ja (10 s) | 6,13 % / 7,13 % | ja | vollständig | ja |
| Knie zur Seite sinken lassen | ja (20 s) | 5,81 % / 6,16 % | ja | vollständig | ja |
| Ruhig atmen im Liegen | ja (10 s) | 7,08 % / 6,08 % | nein, Atemfläche | vollständig | ja |
| Länger ausatmen | ja (10 s) | 11,62 % / 10 % | nein, Atemfläche | vollständig | ja |
| Anspannen und loslassen | ja (14 s) | 7,89 % / 5,54 % | ja | vollständig | ja |

„Bildänderung“ ist der Anteil des Bildes, der sich im Film gegenüber dem ersten Bild ändert. Der Wert schließt Pfeile und Flächen ein und zeigt nur, dass sich etwas tut, nicht wie gut. Beurteilt habe ich die Filme auf Kontaktbögen mit vier Bildern je Film, für beide Figuren. Bei der ersten Fassung waren die Bewegungen bei 16 Übungen zu unauffällig (kein Pfeil, Figur zu klein); die Filme sind danach mit Mindestlänge der Pfeile, Oberkörper-Ausschnitt und Querformat neu gerendert.

**Was daran nicht so gut ist, wie du es dir wünschst:**

- Es sind **keine professionellen Videos und keine Motion-Capture-Aufnahmen**. Die Bewegungen entstehen weiter aus von Hand angelegten Haltungen mit weichem Übergang. Ich habe keine Bewegungsabläufe erfunden, die es vorher nicht gab; die Filme zeigen dieselben Haltungen wie bisher, nur zuverlässig und mit Hinweisen.
- Bei den drei **Atemübungen** bewegt sich naturgemäß nur der Bauch. Der Atemrhythmus ist über die pulsierende Fläche und die Angabe Einatmen oder Ausatmen zu sehen.
- Manche Bewegungen bleiben klein (Becken kippen, Gewicht verlagern, Füße wippen). Der Pfeil zeigt die Richtung, die Figur selbst bewegt sich nur wenig.
- Der Pfeil bei „Füße wippen“ sitzt ein Stück vor dem Fuß, nicht direkt daran.
- Im Training passt bei den vier Übungen, deren Durchgang nicht in der Ausgangsposition endet (Schultern kreisen, Becken kippen, Rücken rund und lang, Arme pendeln), die erste Bewegung nicht ganz zum Film: Das Standbild blendet in den laufenden Film über.
- Texte der Anleitung (Ausgangsposition, Hinweise, Abschluss) sind von mir geschrieben und **nicht fachlich geprüft**.

**Gemessen** (Chrome auf dem Server, 390 × 844, lokaler Webserver ohne Komprimierung):

| Bedingung | bedienbar | Standbild da | Film läuft | in 1.1: 3D-Figur da |
|---|---|---|---|---|
| ohne Drosselung | 0,4 s | 0,4 s | 0,5 s | 1,9 s |
| 4 Mbit/s, 100 ms Verzögerung, Prozessor 4-fach gebremst | 1,8 s | 1,9 s | 2,4 s | 7,5 s |
| 1,6 Mbit/s, 150 ms Verzögerung, Prozessor 4-fach gebremst | 3,2 s | 3,7 s | 4,5 s | 14,7 s |

Bis der Film auf der Startseite läuft, werden rund 0,8 MB geladen. Das sind Messungen in einer Testumgebung, keine Werte von einem echten Handy.

## 0.1 Design und Ladeverhalten (aus 1.1)

Palette, Typografie und Layout gelten unverändert. Die Ladereihenfolge ist in 1.2 einfacher: Standbild, dann Film; 3D nur beim Wechsel des Blickwinkels (Abschnitt 0). Die folgende Beschreibung und Tabelle zeigen den Stand von 1.1.

**Palette, verbindlich:** Hintergrund `#F7F5F0`, Text `#242321`, Primärakzent `#743B50`, Sekundärakzent `#D9B9B8`, Karten und Flächen `#E8E3DA`. Grautöne sind der Textton mit weniger Deckkraft. Keine Verläufe, keine Schatten. Ein Test prüft in 24 Ansichten und Zuständen, dass keine andere Farbe vorkommt. Auch die Figur trägt jetzt die Akzentfarbe, Matte und Hocker sind angepasst.

**Typografie:** Überschriften in Instrument Serif, alles andere in Instrument Sans. Beide liegen als Dateien bei der App (SIL Open Font License).

**Layout:** große Bildflächen, Text darunter statt in Kästen, Listen mit feinen Linien statt Karten, eine Hauptaktion je Seite in der Akzentfarbe. Navigation unten als ruhige Leiste mit fünf Bereichen.

**Laden, in dieser Reihenfolge:**

1. Die Seite zeigt sofort ein Gerüst in den Farben der App.
2. Die Oberfläche startet. Sie braucht dafür weder die 3D-Bibliothek noch ein Modell.
3. Jede Übung zeigt ein fertiges Vorschaubild (`posters/`, je rund 13 KB). Bilder außerhalb des Bildschirms lädt der Browser erst beim Scrollen.
4. Erst danach, wenn der Browser Luft hat, werden three.js und das Modell geholt. Die 3D-Figur blendet über das Vorschaubild.
5. Karten, Körperkarte und Körperwissen brauchen gar kein WebGL mehr. 3D läuft nur in der Empfehlung auf der Startseite, auf der Übungsseite und im Training.
6. Schlägt das Laden fehl oder fehlt WebGL, bleibt das Vorschaubild stehen. Timer, Untertitel und Stimme laufen trotzdem.
7. Ein geladenes Modell bleibt im Speicher und wird wiederverwendet. Das Bild der nächsten Übung wird vorgeladen.

**Gemessen** (Chrome auf dem Server, 390 × 844, lokaler Webserver ohne Komprimierung, 3D per Software):

| Bedingung | bedienbar | Vorschaubild da | 3D-Figur da |
|---|---|---|---|
| ohne Drosselung | 0,4 s | 0,4 s | 1,9 s |
| 4 Mbit/s, 100 ms Verzögerung, Prozessor 4-fach gebremst | 1,6 s | 1,7 s | 7,5 s |
| 1,6 Mbit/s, 150 ms Verzögerung, Prozessor 4-fach gebremst | 2,9 s | 3,3 s | 14,7 s |

Bis zur Bedienbarkeit werden rund 0,5 MB geladen, die 3D-Figur braucht weitere 1,8 MB (vorher zusammen 3,5 MB vor dem ersten Bild). Das sind Messungen in einer Testumgebung, keine Werte von einem echten Handy.

MOVA ist eine Web-App für kurze, ruhige Bewegungseinheiten von zwei bis zehn Minuten. Jede Übung wird als Film vorgemacht und erklärt. Die App stellt Einheiten nach Tagesform, Körperkarte und selbst hinterlegten Einschränkungen zusammen.

## 1. Das Wichtigste zuerst

1. **Die Filme sind aus einem geriggten 3D-Menschenmodell gerendert**, es sind keine Videoaufnahmen und kein Motion-Capture. Die Bewegungen entstehen aus Haltungen, die ich je Übung angelegt habe. Sie zeigen die Übung verständlich, erreichen aber nicht die Natürlichkeit einer gefilmten Trainerin. Einzelheiten in Abschnitt 0 und 3.
2. **Auf einem echten Handy habe ich nichts getestet.** Alle Tests liefen in Chrome auf einem Server. Ob die Filme auf deinem iPhone in der Claude-App von selbst starten, weiß ich nicht; für den Fall, dass nicht, gibt es Ersatzwege (Abschnitt 0, Punkt 7).
3. **Die Übungsinhalte und das Körperwissen sind ein Entwurf**, nicht fachlich geprüft.
4. **Alles liegt nur auf dem Gerät**, auch die Inhaltsverwaltung. Kein Konto, keine Übertragung.

## 2. Alle Funktionen

### Navigation

Seit 1.5 fünf Bereiche in der Leiste unten: **Start, Kraft, Plan, Verlauf, Ich** (vorher sechs: Heute, Übungen, Kraft, Plan, Verlauf, Ich). „Übungen“ ist die Bibliothek der Beweglichkeitsübungen, „Kraft“ der Bereich Kraft & Stabilität (Abschnitt 0). „Übungen“ beginnt mit der Auswahl nach Körperbereich (Lockerung und Stärkung); die ganze Liste liegt dahinter unter „Alle Übungen“. In „Kraft“ führt ein Verweis zur selben Auswahl (Abschnitt „Neu in 1.4“). Wischen nach rechts geht einen Bildschirm zurück, nach links wieder vor (während des Trainings aus).

### Start

Seit 1.5: Begrüßung, Übungen nach Körperbereich, Einheit des Tages, diese Woche (Abschnitt „Neu in 1.5“). Bis 1.4 hatte die Seite sieben Teile in fester Reihenfolge:

1. Begrüßung mit Namen und Tageszeit, darunter leise die Tagesform (öffnet den Check-in).
2. Die Empfehlung des Tages als eine große Karte mit Titel, Dauer und dem Film der ersten Übungen.
3. „Jetzt bewegen“, ohne Scrollen sichtbar. Darunter „Warum diese Einheit?“.
4. Kurze Einheiten: 2, 5 oder 10 Minuten, ein Tipp startet.
5. Für deinen Alltag: die sechs Alltagsprogramme.
6. Diese Woche: sieben Punkte, Einheiten und Minuten, darunter der Verweis „Eigene Einheit hinzufügen“.
7. Zuletzt gemacht. Ganz am Anfang stehen dort vier Übungen zum Einstieg. Gezeigt wird nur, was zu den Einschränkungen passt.

Körperkarte, Favoriten und Routinen sind von der Startseite verschwunden, damit sie ruhig bleibt. Sie stehen unter Ich, im Check-in, in der Bibliothek und im Plan. Bei Schmerz ab 7 zeigt die Startseite keine Bewegung, nur die Atempause als Angebot.

### Übungen (Bibliothek)

Startseite: sechs Körperbereiche (Abschnitt „Neu in 1.4“). Darunter „Alle Übungen“ mit der Liste:

- 30 Übungen in zehn Kategorien: Atmung, Entspannung, Nacken, Schultern, Arme, Rücken, Hüfte, Beine, Ganzkörper, Mobilität. Eine 31. Übung (Kurze Körperreise) besteht die Qualitätsprüfung nicht und ist herausgenommen.
- Jede Karte zeigt ein Vorschaubild der Übung. Der Film läuft, sobald man die Übung öffnet.
- Suche, Kategorien, Filter nach Position, Schwierigkeit und Favoriten.
- Was nicht zu den Einschränkungen passt, ist ausgeblendet; darunter steht, wie viele Übungen das betrifft. Pausierte Übungen bleiben sichtbar und sind gekennzeichnet.

### Übung und Trainingsplayer

- Oben der Name, darunter eine Karte mit dem Film und der Ansage (Abschnitt, Atmung, Satz, Ablauf mit aktuellem Schritt). Der Film läuft sofort als Schleife. „Jetzt starten“ schaltet auf demselben Bild ins Training.
- Unter dem Film: Abspielen und Pause, von vorn, Tempo (1×, 2×, 0,5×, 0,75×; Film, Ansage und Zähler laufen entsprechend schneller oder langsamer), Blickwinkel (lädt das 3D-Modell und zeichnet die Bewegung live; fünf Blickwinkel), Vollbild.
- Training: Timer, Wiederholungszähler, Fortschritt der Übung und der Einheit, Ansage, Stimme, Signaltöne, Pause, „Übung wiederholen“, vorherige und nächste Übung, „Als Nächstes“, Abbrechen. Ab der zweiten Übung startet das Training nach sechs Sekunden von selbst.
- Angaben: Dauer, Wiederholungen, Schwierigkeit, Position, Körperbereiche.
- Reiter **Anleitung:** die sieben Teile aus Abschnitt 0, dazu häufige Fehler (bei zwei Übungen mit Fehlerbild), Material, Voraussetzung, „Lieber nicht“.
- Reiter **Körperwissen:** beteiligte Muskelgruppen als Markierungen am 3D-Körper von vorn und hinten, Gelenkbewegung, Zweck.
- Reiter **Alternativen:** bis zu drei Übungen mit gleichem Ziel und anderer Ausführung. In einer Einheit tauscht ein Tipp die Übung aus.
- Nach der Einheit: Schmerz, Vergleich zu vorher, Beweglichkeit (eigene Einschätzung, freiwillig), neue Beschwerden.

### Plan

- **Wochenplan:** je Wochentag Automatisch, ein Alltagsprogramm mit Dauer, eine eigene Routine oder Frei. Die Uhrzeit bleibt frei.
- **Alltagsprogramme:** Morgenroutine, Büro-Pause, Nach langem Sitzen, Feierabend, Abendroutine, Kurze Entspannung.
- **Eigene Routinen:** Name, bis zu zwölf Übungen, Reihenfolge ändern, löschen.
- **Eigene Einheit:** Walkingpad, Spaziergang oder anderes mit einstellbarer Zeit, als Timer oder nachgetragen (Abschnitt „Neu in 1.4“).

### Verlauf

Woche oder Monat mit Einheiten, Minuten und aktiven Tagen. Minuten je Tag, Trainingsdauer über acht Wochen, Kalender, Schmerzverlauf 14 Tage, Beweglichkeit 30 Tage, häufig markierte Körperbereiche, Meilensteine, Trainingshistorie mit „Eigene Einheit hinzufügen“. Eigene Einheiten zählen mit und lassen sich dort entfernen. Keine Serien, nichts, was Pausen bestraft.

### Körperkarte

- 3D-Körper von vorn und hinten, 28 Bereiche, links und rechts getrennt.
- Je Bereich: Stärke 0 bis 10 und Art (ziehend, stechend, dumpf, steif, verspannt, kribbelnd, brennend).
- Verlauf je Bereich über 30 Tage, Vergleich zweier Tage.
- Wirkung: Markierte Bereiche werden am selben Tag geschont (ab Stärke 4 ausgelassen, darunter nur sehr sanft).

### Ich

Name, Figur (Mann oder Frau), Körperkarte, Einschränkungen, Vorgeschichte, Favoriten, Routinen, Übersicht als PDF, Einstellungen (Stimme, Untertitel, Signaltöne, Vorschau, Schrift, Kontrast, Kalender-Erinnerungen, Sicherung, Löschen), Inhalte verwalten.

### Inhalte verwalten

- Jede Übung bearbeiten: Name, Ziel, Beschreibung, Ausgangsposition, Schritte, Kategorie, Schwierigkeit, Wiederholungen (die Dauer rechnet sich neu), freigeben oder deaktivieren, auf das Original zurücksetzen.
- Je Übung das Ergebnis der Qualitätsprüfung mit den acht Punkten. Unvollständige Übungen sind in der Liste gekennzeichnet und erscheinen nicht in der App, auch wenn sie freigegeben sind.
- Neue Übung anlegen: Name und Bewegungsvorlage wählen, Texte schreiben. Sie übernimmt Film, Hinweise und Abschluss der Vorlage.
- Eigene Kategorien anlegen und löschen.
- Programme: als eigene Routinen unter Plan.

## 3. Die 3D-Figur

| Punkt | Stand |
|---|---|
| Modell | Zwei Figuren aus der Microsoft Rocketbox Avatar Library: `Sports_Male_04` und `Sports_Female_02`. 80 Knochen einschließlich Finger, rund 7 500 Dreiecke, Texturen mit Normal- und Glanzkarte. |
| Lizenz | MIT (Copyright 2020 Microsoft), Lizenztext liegt in `models/LICENSE-Rocketbox.md`. Darstellung mit three.js, ebenfalls MIT. Beides erlaubt Nutzung, Änderung und Weitergabe, auch kommerziell. |
| Aufbereitung | FBX umgewandelt, Texturen verkleinert, das Oberteil des Mannes in die Akzentfarbe umgefärbt. Je Figur eine JSON-Datei (Geometrie und Skelett, rund 0,5 MB) und sechs bis sieben Bilddateien (zusammen 0,5 bis 0,6 MB). Vorschaubilder und Körperpunkte erzeugt `tools/poster.py` aus dem Modell. GLB-Dateien liefert die Plattform, auf der die App liegt, nicht aus; das hat erst die Prüfung in der echten Anzeige gezeigt. Bauanleitung: `tools/modell-bauen.mjs`. |
| Bewegung | Jede Übung hat Haltungen als Gelenkwinkel. `js/ui/studio.js` gibt jedem Körperabschnitt eine Richtung im Raum, Ellbogen und Knie bekommen ihre Beugeachse. Füße nahe am Boden stehen genau auf dem Boden, Hände am Holm bleiben am Holm (Zwei-Knochen-IK). Neu in 3D: Drehung von Kopf und Rumpf, Knie nach außen. |
| Darstellung | Ein WebGL-Renderer für die ganze App, Studiolicht, weicher Schatten, Hocker, Matte, Holm. Jede Figur auf dem Bildschirm ist eine Leinwand, auf die das Bild kopiert wird. |
| Kameras | Seite, vorn, schräg, andere Seite, hinten; im Liegen von der Seite, von schräg oben und vom Fußende. |
| Filme | `tools/film.html` und `tools/film.py` rendern jeden Bewegungsdurchgang Bild für Bild aus dem Modell (20 Bilder je Sekunde, 540 × 620, im Liegen 640 × 440) und verpacken ihn mit ffmpeg als MP4 (H.264). Dazu entstehen die Standbilder von Ausgangs- und Endposition. `tools/filme-liste.py` schreibt die Liste für die Qualitätsprüfung. Rechenzeit: rund 12 Minuten je Figur. |

**Wo es von deinem Auftrag abweicht:**

- **Kein Motion-Capture, keine Videos.** Frei nutzbare Aufnahmen genau dieser sanften Übungen in einheitlicher Qualität kenne ich nicht, und Videos darf ich ohne geklärte Rechte nicht einbinden. Mixamo habe ich nicht genutzt: Es setzt ein Adobe-Konto voraus, und Mobilisationsübungen dieser Art gehören nach meinem Wissensstand nicht zu seinem Bestand. Die Bewegungen sind von Hand angelegte Keyframes mit weichem Anfahren und Abbremsen. Sie zeigen die Übung richtig, wirken aber gleichmäßiger als ein Mensch.
- **Was die Figur nicht kann:** Die Finger bewegen sich nicht. Unterarme drehen nicht (die Handflächen zeigen zueinander, auch wenn sie auf den Oberschenkeln liegen sollten). Gesicht und Kleidung sind starr. An Schulter und Hüfte verformt sich das Netz bei großen Winkeln sichtbar.
- **Das Modell ist älter und eher schlicht.** Es sieht wie ein Mensch in Sportkleidung aus, nicht wie eine aktuelle Spielfigur oder ein Foto.
- **Ohne WebGL** läuft der Film trotzdem. Nur andere Blickwinkel gibt es dann nicht; die App sagt das.

## 4. Regeln der Auswahl

Alle Regeln stehen in `js/core/safety.js`, `composer.js` und `alternatives.js` als reine Funktionen.

| Was | Folge |
|---|---|
| Schmerz 7 bis 10 im Check-in | Keine Bewegung. Die Atempause bleibt als Angebot. |
| Schmerz 4 bis 6 | Nur sehr sanft. Schmerzende Bereiche fallen weg. |
| Müde oder „nur Ruhe“ | Nur Atmung und Entspannung. |
| Bereich auf der Körperkarte markiert | Ab Stärke 4 ausgelassen, darunter nur sehr sanft. |
| Einschränkung hinterlegt | Arme (nicht heben, unter Schulterhöhe, frei), nicht im Liegen, nicht im Stehen, Bereiche auslassen, höchste Schwierigkeit. Gilt für Bibliothek, Startseite, Einheit, Programme, Routinen und Alternativen: Was nicht passt, wird nicht angeboten und lässt sich nicht starten. |
| „Tut mir nicht gut“ oder schlechter nach der Einheit | Die Übung wird pausiert und nicht mehr vorgeschlagen. Die nächste Einheit ist besonders sanft und höchstens 3 Minuten lang. |
| Übung deaktiviert | Erscheint nirgends. |
| Übung unvollständig aufbereitet (Qualitätsprüfung) | Erscheint nirgends, bis alle acht Punkte erfüllt sind. |

**Freigabestatus** heißt in dieser Version: Freigegeben, Pausiert, Deaktiviert, Unvollständig oder „passt nicht zu deinen Einschränkungen“. Eine Sperre bis zu einer ärztlichen Freigabe gibt es weiterhin nicht; das hattest du so entschieden. Die Einschränkungen legst du selbst fest und kannst sie jederzeit ändern; dann sind die betroffenen Übungen sofort wieder da.

Die App erhöht nie von sich aus Schwierigkeit oder Dauer. Die höchste Schwierigkeit stellst du selbst unter Einschränkungen ein.

## 5. Technik

| Entscheidung | Gewählt | Warum |
|---|---|---|
| Plattform | Web-App, reines JavaScript in ES-Modulen, kein Build-Schritt | Vorgabe der Plattform, auf der die App liegt. Der Quelltext ist das, was läuft. |
| 3D | three.js 0.170 als Datei in `vendor/`, kein React Three Fiber | Ohne React gibt es dafür keinen Grund. Es wird nichts von fremden Servern geladen. |
| Logik | Reine Funktionen in `js/core/` | Ohne Browser testbar. |
| Inhalte | `js/core/catalog.js` legt Änderungen und eigene Übungen über die eingebauten Daten | Inhalte lassen sich ändern, ohne Code anzufassen. Dieselbe Schicht kann später von einem Server gespeist werden. |
| Speicher | `localStorage`, Schlüssel `mova.v1` | Daten aus Version 0.3 werden übernommen und ergänzt. |

```
index.html, css/app.css, fonts/
vendor/                 three.js (Kompaktfassung), GLTFLoader (MIT). Wird nur für andere Blickwinkel oder als Ersatz für einen fehlenden Film geladen.
models/                 mann.json, frau.json, Texturen, Lizenz
posters/                Vorschaubilder je Übung und Figur, Standbilder von Ausgangs- und Endposition, Körperbilder (WebP)
videos/                 Filme der Bewegungsabläufe je Übung und Figur (MP4)
js/app.js               Zustand, Navigation
js/core/                safety, composer, alternatives, bodymap, catalog, audit, progress, report, rig, timeline, state, focus (Listen je Körperbereich), energy (Kalorienschätzung beim Gehen)
js/data/                exercises, kraft (Kraft & Stabilität), focus (Zuordnung zu Körperbereichen), poses, guide, films, tiles, assets (Kurzcodes der Dateinamen), programs, knowledge, texts
js/ui/                  figure (Film, Ersatzwege), player, hints, cameras, studio (3D), body (Körperform, Abstand zur Oberfläche), bodyfigure, cards, components, launch
js/ui/screens/          home, checkin, session, library, kraft, focus (nach Körperbereich), own (eigene Einheit, Timer), plan, progress, me, bodymap, admin, settings, onboarding
js/services/            storage, voice, signals, export, awake (Versuch: Bildschirm anlassen)
tests/, tools/          Logiktests, Browser-Tests, Filme rendern, Vorschaubilder, Kontaktbogen der 3D-Haltungen
```

```
npm run serve           # http://localhost:8765
npm test                # 90 Logiktests
npm run test:browser    # 36 Browser-Tests (Python, Playwright, Chrome); Teilläufe mit NUR=, OHNE=, WURZEL=
python3 tools/kacheln.py && python3 tools/ausliefern.py <Ordner>    # Sammelbilder der Kraft-Standbilder; Dateien für die Auslieferung
python3 tools/film.py mann && python3 tools/film.py frau && python3 tools/filme-liste.py    # Filme neu rendern (Chrome, ffmpeg)
python3 tools/haltungen.py <Ordner> [mann|frau] [ids]    # Kontrollbogen: jede Haltung als Bild neben dem Text des Schritts
python3 tools/masse.py [mann|frau] [alle]                # Misst am 3D-Körper Streckung und Fußhöhe je Schritt und meldet Widersprüche zum Text
python3 tools/durch.py [mann|frau] [ab=2] [ids]          # Sucht in jeder Bewegung nach Armen und Händen, die durch Körper, Boden, Wand oder Sitz greifen
python3 tools/bogen3d.py bild.jpg "ex=kopf-drehen"    # Haltungen einer Übung als Bild
python3 tools/poster.py                               # Vorschaubilder neu erzeugen (nach Änderungen an Haltungen oder Modell)
```

## 6. Was getestet wurde

Stand 1.5.0: 90 Logiktests und 36 Browser-Tests bestanden, Einzelheiten im Abschnitt „Neu in 1.5“ oben. Die folgenden Angaben beschreiben den Stand 1.2.

**Logiktests: 56 von 56 bestanden.** Neu in 1.2: Bewegungsschleife nahtlos und so lang wie eine Wiederholung im Training; jeder Abschnitt hat Text, Bezeichnung, Richtungspfeil (außer Atem) und einen hervorgehobenen Bereich; Anleitung jeder Übung mit fünf Angaben zur Ausgangsposition, Hinweisen und Abschluss, passend zur Position; Filme und Standbilder für jede Übung und beide Figuren vorhanden und so lang wie der Ablauf; Qualitätsprüfung (30 bestehen, die Körperreise nicht; unvollständige eigene Übungen fallen heraus; Freigeben von Hand hebt die Prüfung nicht auf); Einstieg und Abschluss im Training. Wie bisher: Tagesform, Schonmodus, Einschränkungen, Körperkarte, Alternativen, Programme, Routinen, Wochenplan, Tausch, Inhaltsverwaltung, alte Daten, Fortschritt, Körperwissen, Haltungen jeder Übung alle 0,25 Sekunden gegen ihre Einstufung.

**Browser-Tests in Chrome: 30 von 30 bestanden.** Neu in 1.2:

- **Jede der 30 Übungen einzeln auf Handygröße (390 × 844), für beide Figuren:** Der richtige Film ist geladen, läuft, das Bild ändert sich, nichts ist als Vorschaubild gekennzeichnet, alle sieben Teile der Anleitung sind gefüllt, Ansage und Ablauf stehen unter dem Film, nichts liegt über der Figur, die Bildfläche ist mindestens 300 Bildpunkte hoch (gemessen 365 bis 390), die Seite läuft nicht über. Für die männliche Figur zusätzlich: Training startet, Einstieg zeigt die Ausgangsposition, im Bewegungsteil läuft der Film, Pause, Timer und Ansage passen auf den Bildschirm.
- Film und Ansage laufen zusammen (Abweichung unter 0,6 Sekunden), Zeitlupe gilt auch für den Film, „Übung wiederholen“ beginnt von vorn.
- Ohne WebGL läuft der Film. Ohne Film wird live in 3D gezeichnet. Ohne beides steht das gekennzeichnete Vorschaubild da, und das Training bleibt bedienbar.
- Darf der Film nicht von selbst starten (nachgestellt, wie ein iPhone im Stromsparmodus), wird live in 3D gezeichnet; ohne 3D steht das gekennzeichnete Vorschaubild mit einem Startknopf im Bild da.
- 3D wird erst beim Wechsel des Blickwinkels geladen, vorher nie. Das Standbild kommt vor dem Film. Der Film der nächsten Übung lädt erst im Training und wird nicht doppelt geholt.
- Einschränkungen: nichts Unpassendes in Bibliothek, Startseite, Alternativen und 56 zusammengestellten Einheiten; eine unpassende Übung lässt sich nicht starten. Dieser Test hat einen Fehler gefunden und behoben: „Zum Einstieg“ auf der Startseite zeigte Übungen trotz Einschränkung.
- Wie bisher: Einstieg, ganze Einheit mit Check-in und Rückmeldung, nächste und vorherige Übung, Tausch, „Tut nicht gut“, Bibliothek, Körperkarte, Plan, Programme, Verlauf, Inhaltsverwaltung, Stimme und Signale (nachgestellt), Einstellungen, Wischen, reduzierte Bewegung, fünf Bildschirmgrößen, alte Daten, Tastatur und Beschriftungen, Startseite, nur die fünf Farben.

**Angesehen:** alle 62 Filme als Kontaktbögen (vier Bilder je Film). Übungsseite, Training und Startseite auf Handy (390 × 844 und 360 × 640) und Desktop.

**In der nachgebauten Claude-Anzeige geladen** (auf dem Server, mit deren Sicherheitsregeln): Die App startet ohne Fehler; die Filme laufen dort im Einstieg, auf der Startseite und auf der Übungsseite, das Training startet. MP4-Dateien werden ausgeliefert. Die Filme werden als Ganzes geholt und aus dem Speicher abgespielt, damit das Abspielen nicht von Teilabrufen des Servers abhängt.

**Nicht getestet:**

- **Kein echtes Gerät, kein Safari.** Ob die Filme auf deinem iPhone in der Claude-App von selbst starten, habe ich nicht gesehen. Stumme Filme dürfen dort normalerweise von selbst laufen; im Stromsparmodus kann das iPhone es sperren. Dann zeichnet die App live in 3D oder zeigt das gekennzeichnete Vorschaubild mit einem Startknopf. Dieser Weg ist nur nachgestellt geprüft.
- Ob Live-3D (Blickwinkel) in der Claude-App auf dem iPhone läuft.
- Ladezeit auf einem echten Handy über Mobilfunk. Die Zahlen in Abschnitt 0 stammen aus einer gedrosselten Testumgebung.
- Wie lange die Plattform Dateien im Browser zwischenspeichert, kann die App nicht steuern. Eigene Zwischenspeicher (Service Worker) sind dort gesperrt.
- Ton: Stimme und Signaltöne sind nur nachgestellt geprüft, nicht gehört.
- Speichern von Dateien in der Claude-App, Kalenderdatei auf dem Handy, Screenreader, echte Nutzerinnen und Nutzer.
- Die Filme habe ich als Einzelbilder gesehen (vier je Film), nicht in Bewegung abgespielt. Dass sie laufen und sich das Bild ändert, prüft der Browser-Test.

## 7. Offene Arbeiten

| Thema | Stand | Was fehlt |
|---|---|---|
| Bewegungsqualität | Filme aus von Hand angelegten Haltungen | Motion-Capture oder Videodreh mit einer Fachperson. Finger, Unterarmdrehung, Mimik. Der Player kann jede MP4-Datei abspielen; echte Videos ließen sich an derselben Stelle einsetzen. |
| Körperreise | herausgenommen | Braucht eine eigene Darstellung für Wahrnehmungsübungen ohne Bewegung, zum Beispiel als geführte Audio-Übung. |
| Anleitungstexte in der Verwaltung | nicht änderbar | Hinweise und Abschluss liegen in `js/data/guide.js`. In der Verwaltung lassen sich nur Name, Ziel, Beschreibung, Ausgangsposition und Schritte ändern. |
| Fachliche Prüfung | offen | Übungen, Schwellen 4 und 7, Körperwissen durch Physiotherapie prüfen lassen. |
| Gerätetest | offen | iPhone und Android: Leistung, Ton, Wischen, Vollbild. |
| Videos hochladen | nicht umgesetzt | Braucht Speicherplatz außerhalb des Browsers. Das Feld `media.video` ist vorbereitet, der Player spielt es noch nicht ab. |
| Neue Bewegungen in der Verwaltung | nicht umgesetzt | Eine neue Übung übernimmt Film und Bewegung einer vorhandenen. Ein Editor für Haltungen fehlt; ein neuer Film muss mit `tools/film.py` gerendert werden. |
| Verwaltung für mehrere Geräte | nicht umgesetzt | Inhalte liegen lokal. Für ein Team braucht es Server und Anmeldung. |
| Offline | teilweise | Nach dem Laden braucht die App kein Netz. Ein Start ohne Netz geht nicht, weil Service Worker hier gesperrt sind. |
| Erinnerungen | Kalenderdatei | Echte Mitteilungen sind auf dieser Plattform nicht möglich und waren nicht gewünscht. |
| Beweglichkeit | eigene Einschätzung 1 bis 5 | Keine Messung. |
| Körperkarte | 28 Punkte | Keine frei gezeichneten Flächen, keine Notiz je Eintrag. |
| Fehlerbilder | 2 von 31 | Für die übrigen nur Text. |
| Vorschau in Karten | Standbild | Der Film läuft erst nach dem Öffnen. Bewegte Karten wären möglich, kosten aber Ladezeit und Akku. |
| Richtungspfeile | alle Bewegungen außer Atem | Bei kleinen Bewegungen ist der Pfeil gestreckt und zeigt die Richtung, nicht den genauen Weg. |
| Andere Blickwinkel | live in 3D | Als Film gibt es nur den Hauptblickwinkel. Die Hervorhebung ist in Live-3D dieselbe. |
| Übungen mit Gerät | keine | Bewusst weggelassen. Übungen am Boden und im freien Stand gibt es seit 1.3 im Bereich Kraft, jeweils abschaltbar unter Einschränkungen. |
| Kraft: Seitstütz, isometrische Schulterübungen | nicht umgesetzt | Siehe Abschnitt „Kraft & Stabilität“. |
| Kraft im Wochenplan und in Routinen | nicht umgesetzt | Kraftprogramme starten nur aus dem Bereich Kraft. |
| Eigene Einheit | Name, Dauer, Timer, Nachtragen für heute und gestern | Nicht im Wochenplan. Keine Strecke, Schritte oder Anbindung an das Gerät. Bildschirm anlassen nur als ungeprüfter Versuch (Schalter). |
| Nach Körperbereich | sechs Bereiche, Lockerung und Stärkung | Zuordnung nicht fachlich geprüft. Keine Einheit „alles der Reihe nach“ aus einem Bereich. |
| Kraft: Belastung und Stufen in der Verwaltung | nicht änderbar | Liegen in `js/data/kraft.js`. |
| Verschlüsselung | keine | Daten liegen unverschlüsselt im Browser-Speicher. |
| Name | MOVA ist vergeben | Haushaltsgeräte-Marke und eine Fitness-App gleichen Namens. Für private Nutzung unerheblich. Die Ausweichidee VAYO liegt nah an VAY Fitness Coach und VAYOGA; vor einer Veröffentlichung braucht es eine Markenrecherche. |
| Recht | offen | Medizinprodukt und Datenschutz klären, sobald die App anderen angeboten wird. |

## 8. Annahmen

1. „Freigabestatus“ meint den Status in der Inhaltsverwaltung und die eigenen Einschränkungen, keine ärztliche Freigabe.
2. Standarddauer ist 5 Minuten (vorher 3). Wer 3 eingestellt hatte, behält 3.
3. Voreingestellt ist „Arme unter Schulterhöhe“. Keine Übung geht darüber.
4. Vor der ersten Einheit des Tages kommt der Check-in, auch bei Programmen und Routinen. Eine einzelne Übung aus der Bibliothek startet direkt.
5. Trainingsprogramme, die du selbst erstellst, sind die Routinen.
6. Die App duzt.

## 9. Quellen

Ausführung der Übungen (abgeglichen in 1.3.3):

- [Cleveland Clinic: Proper squat form](https://health.clevelandclinic.org/proper-squat-form)
- [Healthline: Proper squat form](https://www.healthline.com/health/fitness-exercise/proper-squat-form)
- [Peloton: How to do squats correctly](https://www.onepeloton.com/blog/how-to-do-squats-correctly)
- [Parkview Health: Proper squat form](https://www.parkview.com/blog/lets-simplify-proper-squat-form)
- [University of Illinois Extension: Wall plank](https://eat-move-save.extension.illinois.edu/move/exercise/wall-plank-elbows)
- [Banner Health: How to do a plank right](https://www.bannerhealth.com/healthcareblog/advise-me/how-to-do-a-plank-right-and-get-the-most-benefits)
- [UC San Diego Health: Calf raise](https://myhealth.ucsd.edu/RelatedItems/3,90598)
- [Peloton: Calf raises](https://www.onepeloton.com/blog/calf-raises)
- [HealthLink BC: Heel raises](https://www.healthlinkbc.ca/healthwise/heel-raises)

Ausführung der Übungen (abgeglichen in 1.3.2):

- [University of Michigan Health: How to Do the Bird Dog Exercise](https://uofmhealth.org/health-library/abo6321)
- [NASM Exercise Library: Bird Dog](https://www.nasm.org/resource-center/exercise-library/bird-dog)
- [Harvard Health: Bird dog exercise for your core](https://www.health.harvard.edu/exercise-and-fitness/bird-dog-exercise-for-your-core-how-to-do-it-safely)
- [NASM Exercise Library: Dead Bug](https://www.nasm.org/resource-center/exercise-library/dead-bug)
- [Harvard Health: The many benefits of the dead bug](https://www.health.harvard.edu/exercise-and-fitness/the-many-benefits-of-the-dead-bug)
- [Cleveland Clinic: Glute bridges](https://health.clevelandclinic.org/glute-bridges)
- [NASM Exercise Library: Floor Bridge](https://www.nasm.org/resource-center/exercise-library/floor-bridge)
- [Hinge Health: Plank on knees](https://www.hingehealth.com/resources/articles/plank-on-knees)

Kalorienschätzung (1.5.0):

- [2024 Adult Compendium of Physical Activities: Walking](https://pacompendium.com/walking/)
- [Compendium of Physical Activities: Corrected METs (Harris-Benedict)](https://pacompendium.com/corrected-mets/)
- [Herrmann et al.: 2024 Adult Compendium of Physical Activities (J Sport Health Sci)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10818145/)

Modell und Technik:

- [Microsoft Rocketbox Avatar Library (GitHub, MIT-Lizenz)](https://github.com/microsoft/Microsoft-Rocketbox)
- [three.js (MIT-Lizenz)](https://github.com/mrdoob/three.js)
- [Mova bei nextpit: Marke von Dreame](https://www.nextpit.de/hersteller/Mova)
- [„MOVA App“ (Fitness) im App Store](https://apps.apple.com/us/app/-/id6760675316)
