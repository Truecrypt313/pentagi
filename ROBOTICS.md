# Robotics Security AI · Phase 3

## 3.1 · Lokale Prüfberichte

Dieser Branch passt das vorhandene PentAGI-Frontend für defensive Robotikberichte an. Die geänderte Startseite lädt das vorhandene MainLayout mit einer kleinen Berichtsnavigation. AppHeader, Seitenleistenkomponenten, Tabs, Karten, Eingabefelder, Tabellen, Badges, Dialoge und das Stylesheet bleiben erhalten. Die Beispielberichte sind synthetisch.

Der lokale Viewer benötigt weder Konto noch Datenbank, Cloud-Modell oder Roboterzugang. Der ursprüngliche Backendcode ist im Fork vorhanden. Er ist in dieser Ansicht nicht angebunden. Ein Wechsel der Benutzeroberfläche ist keine Absicherung eines laufenden Backenddienstes. Für diese Phase wird ausschließlich die statische Ausgabe verwendet.

### Bedienung

1. Die erzeugte HTML-Datei lokal öffnen. „Erstprüfung“ zeigt einen simulierten Konflikt, „Nachprüfung“ die korrigierte Testvariante.
2. Über „Bericht öffnen“ eine ausgewertete JSON-Datei der Phase-2-Engine auswählen. In der privaten Phase-2-Arbeitskopie erzeugt beispielsweise folgender Aufruf einen lokalen Export.

   ```bash
   python3 audit.py pruefen beispiele/labor.json > labor-bericht.json
   ```

3. Nach Fall-ID oder Begründung suchen. Ein Klick auf den Fallnamen öffnet den Befund. Der Reiter „Laufdaten“ zeigt den betrachteten Stand.
4. Über die Seitenleiste zwischen Läufen wechseln. „Berichte schließen“ entfernt die importierten Berichte aus dem aktuellen Zustand. Beim Neuladen bleiben nur die Beispiele. Eine Anzeigepräferenz der übernommenen Sidebar kann als Cookie gespeichert werden.

Die Oberfläche erwartet ausgewertete Berichte mit lauf, katalog, faelle und ergebnis. Sie akzeptiert den Katalogstand 1.0 mit ROS2-LAB-1 oder GESAMT-1 und maximal 2 MB je Datei. Die zwölf Startfälle haben eigene Kurztitel. Weitere Fälle zeigen Modul und ID. Die Anzeige prüft die Vollständigkeit des Profils, Statuscodes, Summen und Sperrlogik. Sie trifft keine neue fachliche Entscheidung über Belege und authentifiziert keine Berichtsquelle. Originale, Katalog, Exporte und sensible Daten gehören außerhalb des öffentlichen Repositorys.

### Build und Tests

Im Ordner frontend mit Node 24, den Frontend-Abhängigkeiten des Forks und der dort angegebenen pnpm-Version arbeiten. Die separate Vite-Konfiguration bindet ausschließlich den statischen Browserpfad ein, verwendet Systemschriften und benötigt keinen API-Proxy.

```bash
pnpm install --frozen-lockfile
pnpm exec tsc -p tsconfig.robotics.json
node --test scripts/robotics.test.mjs
pnpm exec vite build --config vite.robotics.mjs
node standalone.mjs
```

Die Datei dist-robotics/Robotics-Security-AI.html enthält Skript, Styles und Lizenzhinweise. Die mitgelieferten Beispiele enthalten keine realen Gerätekennungen. Den generierten Ordner nicht einchecken.

### Plan nach dem ersten Schritt

| Reihenfolge | Anpassung am Fork | Abnahme |
|---|---|---|
| 3.1 · umgesetzt | Startseite, Branding, lokale Berichtssicht und Import | Testberichte mit 12 und 60 Fällen, Detailansicht und Fehlerbehandlung |
| 3.2 | Konten und Berechtigungen des vorhandenen Systems auf isolierte Wiederverwendbarkeit prüfen. Nur Leserechte für die Berichtssicht vorsehen | Zwei Nutzer sehen ausschließlich ihre freigegebenen Berichte. Kein Zugriff auf allgemeine Ausführungsfunktionen |
| 3.3 | Vorhandenes Datenmodell auf gemeinsame Ablage mit getrennten Berichtstabellen prüfen. Die Phase-2-Engine bleibt die Bewertungsinstanz | Original und Nachtest bleiben getrennt. Profilwechsel und geänderte Stände werden nachvollziehbar |
| 3.4 | Vorhandene Chatansicht für lokale, beleggebundene Erläuterungen prüfen | Jede Aussage verweist auf eine Fall-ID. Kein Ändern von Status oder Freigaben |

Bei jedem Schritt zuerst den vorhandenen Baustein sowie seine Abhängigkeiten prüfen. Die lokale Berichtssicht bleibt auch ohne diese Erweiterungen verwendbar. Die Lizenz des Ausgangsprojekts bleibt erhalten.
