# Stay Flex veröffentlichen

Zwei Wege, die nichts miteinander zu tun haben müssen:

- **GitHub** bewahrt den Quellcode auf (dieser Ordner).
- **Strato** zeigt die fertige Webseite (der Ordner aus `stay-flex-webseite.zip`).

## 1. Quellcode auf GitHub

Der Ordner hat rund 700 Dateien. Das Hochladen im Browser ist auf 100 Dateien je Vorgang begrenzt, deshalb am einfachsten mit **GitHub Desktop** (kostenlos, desktop.github.com):

1. `stay-flex-github.zip` entpacken.
2. GitHub Desktop öffnen, anmelden.
3. Menü **File → Add local repository**, den entpackten Ordner wählen. Auf die Frage, ob ein Repository angelegt werden soll: **create a repository**, dann **Create repository**.
4. Oben **Publish repository** klicken. Den Haken bei **Keep this code private** gesetzt lassen, wenn der Code nicht öffentlich sein soll.

Mit der Kommandozeile geht es genauso:

```
cd stay-flex
git init
git add .
git commit -m "Stay Flex 2.3.1"
git branch -M main
git remote add origin https://github.com/DEIN-NAME/stay-flex.git
git push -u origin main
```

(Das leere Repository vorher auf github.com anlegen, ohne README.)

## 2. Webseite bei Strato

1. `stay-flex-webseite.zip` entpacken. Darin liegen `index.html` und die Ordner `css`, `fonts`, `js`, `models`, `posters`, `vendor`, `videos`.
2. Im Strato-Kundenlogin unter **Datenbanken und Webspace → SFTP & SSH** einen SFTP-Zugang anlegen. Dort stehen auch Servername und Benutzername.
3. Mit **FileZilla** verbinden: Protokoll SFTP, Servername und Benutzername aus dem Kundenlogin, Port 22, dein Passwort.
4. Auf dem Webspace einen Ordner anlegen, zum Beispiel `stayflex`, und den **Inhalt** des entpackten Ordners hineinziehen (rund 44 MB, dauert ein paar Minuten).
5. Aufrufen: `https://deine-domain.de/stayflex/`. Soll die App direkt unter einer eigenen (Sub-)Domain laufen, im Kundenlogin die Domain auf diesen Ordner zeigen lassen.

Die Seite muss über **https** laufen (SSL im Kundenlogin für die Domain aktivieren).

### Nur für euch: Passwortschutz

Die App hat keinen Login, alle Daten bleiben im Browser des Geräts. Wenn nicht jeder die Seite öffnen können soll, im Kundenlogin für den Ordner einen **Verzeichnisschutz** (Passwort) einrichten. Dann fragt der Browser einmal nach Name und Passwort.

Ohne Passwortschutz ist die Seite öffentlich. Für öffentliche Webseiten gelten in Deutschland in der Regel Impressums- und Datenschutzpflichten; für eine rein private, geschützte Nutzung stellt sich die Frage so nicht.

### Aufs Handy

Die Adresse in Safari öffnen, **Teilen → Zum Home-Bildschirm**. Dann liegt Stay Flex als Symbol neben den Apps.

### Wichtig zu den Daten

Die Daten hängen an Adresse und Browser. Wer von der bisherigen Vorschau auf die Strato-Adresse wechselt, beginnt dort leer. Mitnehmen: in der alten Fassung **Menü → Einstellungen → Sicherung** kopieren und in der neuen **Sicherung einspielen**.

## 3. Später etwas ändern

Die Webseite wird aus dem Quellcode gebaut:

```
python3 tools/ausliefern.py ../webseite-neu
```

Den Inhalt von `webseite-neu` wieder per FileZilla hochladen (vorhandene Dateien überschreiben) und die Änderung in GitHub Desktop mit **Commit** und **Push** sichern. Das Skript braucht Python 3 und Node.

Vor dem Hochladen testen: `npm test` und `npm run test:browser` (siehe README).
