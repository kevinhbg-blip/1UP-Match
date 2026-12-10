# 1UP Match · Golden Youngstars

Zusammengeführte Fassung der GitHub-App und des Golden-Youngstars-Exports. Grünes Clubdesign, vereinfachte Navigation, zentrale Turnierverwaltung und ergänzende lokale Clubfunktionen.

## Lokal starten

Voraussetzung: Node.js ab 22.13, empfohlen Node 24.

```powershell
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --config dist/server/wrangler.json --local --persist-to .wrangler/state --file drizzle/0000_sharp_spirit.sql
npm run dev
```

Die SQL-Datei einmalig für eine neue lokale Datenbank ausführen. Anschließend http://127.0.0.1:5173/ öffnen. Die lokale Anmeldung /signin-with-chatgpt?return_to=/ verwendet ausschließlich die vom vorhandenen Starter bereitgestellte Testidentität. Unter Admin das eigene Admin-Passwort (mindestens 10 Zeichen) festlegen. Ein älterer 4-stelliger PIN funktioniert weiter, bis er im Admin-Bereich ersetzt wird.

Die vollständige bisherige Browser-App ist unter /offline/ erreichbar. Bestehende Browserdaten einer anderen Website zuerst dort als JSON exportieren und in der neuen Offline-App importieren. Unter Admin → „1UP-Match-Daten aus GitHub übernehmen“ können vollständige Turnierdaten zusätzlich in die zentrale Datenbank übernommen werden.

## Spieler und Ergebnisse aus den Bildvorlagen

Beim ersten Start dieser Version erscheinen Greens gegen Golden Youngstars, Red Hot Chilis gegen Backspin und OGs gegen Blackies unter Teamduelle und Live. Die drei Listen enthalten 148 verschiedene Spieler und 81 Matches (27 Doppel und 54 Einzel). Als Live-Demo bleiben 41 Matches offen und 40 beendet; genau die Hälfte ist bei einer ungeraden Gesamtzahl nicht möglich. Die Team-Punkte zählen ausschließlich beendete Demo-Matches.

Die Startzeiten, Startlöcher, Spielerhandicaps und ursprünglichen Endergebnisse stammen aus den drei bereitgestellten Bildern. Das ursprüngliche Spieldatum und die einzelnen Lochverläufe fehlen in den Vorlagen. Deshalb werden Demo-Spieltag und Lochverläufe als simuliert gekennzeichnet. Die ursprünglichen Teamresultate 11:16, 15:12 und 17,5:9,5 bleiben separat sichtbar. Wolfgang Bärenthalers Vorlagenwert „−57“ wird als unklar markiert; die zentrale Demo rechnet vorläufig mit HCP 36. Kein gültiges Spielerhandicap wird daraus abgeleitet.

Der Import erfolgt einmalig und erhält eigene Duelle, Konten, Teamlogos und bearbeitete Mitglieder. Nach einer Löschung bleiben die Beispiele gelöscht. Über Admin → „Bilddaten erneut laden“ (Browser-App) beziehungsweise Admin → Beispieldaten → „Spieler und Ergebnisse aus den Bildern laden“ (zentrale App) lassen sie sich neu erzeugen. Das setzt nur die gekennzeichnete Bild-Demo zurück.

Die transkribierten Quelldaten stehen in `data/match-snapshot.json`. Nach einer Änderung mit `node scripts/build-match-snapshot.mjs` die identischen Browser-Datenskripte erzeugen. Tests prüfen die drei Originalsummen, sämtliche Paarungen und beide Datenmodelle.

## Prüfung

```powershell
npm test
npx tsc --noEmit
npm run build
```

## Betrieb

Die zentrale App benötigt Cloudflare Workers, D1 und eine vertrauenswürdige Eigentümeranmeldung. GitHub Pages unterstützt nur die lokale Offline-App. Die mitgelieferte Hosting-Konfiguration enthält bewusst keine bestehende Site-ID. Es wurde keine bestehende Website aktualisiert.

Kalender, Chat, Medien und Sponsoren bleiben wie in der GitHub-Version auf diesem Gerät gespeichert. Medien sind nicht in JSON-Sicherungen enthalten. Lokale Rollenansichten sind keine Serveranmeldung. Die genaue Zuordnung aller Funktionen und Importgrenzen steht in [MERGE_NOTES.md](MERGE_NOTES.md).
