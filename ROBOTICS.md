# Robotics Security AI · Phase 3

**Stand nach Phase 3.7** · In der lokalen Ansicht erstellt „Bericht erstellen“ einen druckbaren HTML-Entwurf mit Vorschau. Im lokalen Fall 05a lässt sich eine Rollenmatrix prüfen. Der Reiter „Nachtest“ zeigt, welche Status sich gegenüber dem zugehörigen Vorgänger geändert haben. Der Fallassistent erklärt den ausgewählten Befund und nennt passende Nachweise und Prüfschritte. Die lokale Einzeldatei funktioniert ohne Server und Modell. Der Lesedienst kann zusätzlich eine bestehende Sitzung, einzelne Berichtsfreigaben und optional Qwen zur Themenwahl nutzen. Die Abnahme mit echter PentAGI-Sitzung und lokalem Modell steht aus.

[Bedienung, Integration und Grenzen der Berichtssicht](frontend/robotics/README.md)

## 3.1 · Lokale Prüfberichte

Dieser Branch passt das vorhandene PentAGI-Frontend für defensive Robotikberichte an. Die geänderte Startseite lädt das vorhandene MainLayout mit einer kleinen Berichtsnavigation. AppHeader, Seitenleistenkomponenten, Tabs, Karten, Eingabefelder, Tabellen, Badges, Dialoge und das Stylesheet bleiben erhalten. Die Beispielberichte sind synthetisch.

Der lokale Viewer benötigt weder Konto noch Datenbank, Cloud-Modell oder Roboterzugang. Der ursprüngliche Backendcode ist im Fork vorhanden. Er ist in dieser Ansicht nicht angebunden. Ein Wechsel der Benutzeroberfläche ist keine Absicherung eines laufenden Backenddienstes. Für die lokale Variante genügt die statische Ausgabe.

### Bedienung

1. Die erzeugte HTML-Datei lokal öffnen. „Erstprüfung“ zeigt einen simulierten Konflikt, „Nachprüfung“ die korrigierte Testvariante. Dort unter „Nachtest“ die drei Statuswechsel öffnen. „Alle Fälle anzeigen“ schließt die übrigen neun Fälle ein.
2. Über „Bericht öffnen“ eine ausgewertete JSON-Datei der Phase-2-Engine auswählen. In der privaten Phase-2-Arbeitskopie erzeugt beispielsweise folgender Aufruf einen lokalen Export.

   ```bash
   python3 audit.py pruefen beispiele/labor.json > labor-bericht.json
   ```

3. Nach Fall-ID oder Begründung suchen. Ein Klick auf den Fallnamen öffnet den Befund. Im Beispiel „Erstprüfung“ den Fall 05a öffnen. „Nachweise“ zeigt passende Belege, „Auswirkung“ erklärt die Sperre. Unter „Rollenmatrix“ auf „Beispiel prüfen“ klicken. Die Erstprüfung zeigt ein auffälliges Schreibrecht in Zeile 4, die Nachprüfung keines. Der Reiter „Laufdaten“ zeigt den betrachteten Stand.
4. Mit „Bericht erstellen“ die Kurzfassung prüfen. Bei Bedarf Laufdaten mit Begründungen oder den Nachtest einbeziehen. Um die Rollenmatrix mit aufzunehmen, im noch geöffneten Dialog von 05a nach der Sichtung „Bericht mit Matrix“ wählen. „HTML speichern“ erzeugt die gezeigte Fassung. Die gespeicherte Datei lässt sich über den Druckdialog des Browsers auch als PDF sichern.
5. Über die Seitenleiste zwischen Läufen wechseln. „Berichte schließen“ entfernt die importierten Berichte aus dem aktuellen Zustand. Beim Neuladen bleiben nur die Beispiele. Eine Anzeigepräferenz der übernommenen Sidebar kann als Cookie gespeichert werden.

Die Oberfläche erwartet ausgewertete Berichte mit lauf, katalog, faelle und ergebnis. Sie akzeptiert den Katalogstand 1.0 mit ROS2-LAB-1 oder GESAMT-1 und maximal 2 MB je Datei. Die zwölf Startfälle haben eigene Kurztitel. Weitere Fälle zeigen Modul und ID. Die Anzeige prüft die Vollständigkeit des Profils, Statuscodes, Summen und Sperrlogik. Sie trifft keine neue fachliche Entscheidung über Belege und authentifiziert keine Berichtsquelle. Originale, Katalog, Exporte und sensible Daten gehören außerhalb des öffentlichen Repositorys.

### Build und Tests

Im Ordner frontend mit Node 24, den Frontend-Abhängigkeiten des Forks und der dort angegebenen pnpm-Version arbeiten. Die separate Vite-Konfiguration bindet ausschließlich den statischen Browserpfad ein, verwendet Systemschriften und benötigt keinen API-Proxy.

```bash
pnpm install --frozen-lockfile
pnpm exec tsc -p tsconfig.robotics.json
node --test scripts/robotics*.test.mjs
pnpm exec vite build --config vite.robotics.mjs
node standalone.mjs
node robotics/bundle-check.mjs
```

Die Datei dist-robotics/Robotics-Security-AI.html enthält Skript, Styles und Lizenzhinweise. Die mitgelieferten Beispiele enthalten keine realen Gerätekennungen. Der letzte Befehl erzeugt zusätzlich die eigenständig ausführbare Diagnosedatei dist-robotics/Robotics-Check.mjs. Den generierten Ordner nicht einchecken.

### Umsetzungsstand

| Reihenfolge | Anpassung am Fork | Abnahme |
|---|---|---|
| 3.1 · umgesetzt | Startseite, Branding, lokale Berichtssicht und Import | Testberichte mit 12 und 60 Fällen, Detailansicht und Fehlerbehandlung |
| 3.2 · implementiert | Die Sitzungsprüfung nutzt den bestehenden Info-Endpunkt. Ein separater Lesedienst akzeptiert explizite Freigaben. | Zwei simulierte Konten und Gastzugriff getestet. Keine allgemeine API-Weiterleitung |
| 3.3 · implementiert | Freigegebene Auszüge aus dem bestehenden SQLite-Archiv werden getrennt von den privaten Belegen gespeichert. Die Phase-2-Engine entscheidet. | Erstprüfung und Nachtest behalten eigene IDs. Kein impliziter Zugriff auf Vorgänger |
| 3.4 · implementiert | Fallassistent im vorhandenen Dialog mit Eingabekomponenten und Scrollfunktion von PentAGI. Keine Anbindung an die Aufgabensteuerung | Hinweise zu 60 Fällen und vier Zuständen getestet. Jede Antwort nennt Lauf, Fall und Status. Die optionale Themenwahl wurde mit einem lokalen Testdienst geprüft |
| 3.5 · implementiert | Vergleich mit dem explizit verknüpften Vorgänger und separate lokale Diagnose | Desktop, Mobilansicht und Entzug der Vorgängerfreigabe geprüft. Diagnosetest mit nachgebildeten Diensten |
| 3.6 · implementiert | Lokale Sichtung der 05a-Rollenmatrix mit Fundstellen und getrenntem JSON-Export | CSV-Beispiele, Lücken, Widersprüche, Laufbindung und Abgleich mit dem Phase-2-Prüfer getestet |
| 3.7 · implementiert | Lokaler Berichtsentwurf mit Vorschau, optionalen Begründungen, Statuswechseln und Matrixübersicht | Vorschau und Export abgeglichen, Kurzfassung und Druck mit 60 Fällen getestet |

Bei jedem Schritt zuerst den vorhandenen Baustein sowie seine Abhängigkeiten prüfen. Die lokale Berichtssicht bleibt auch ohne diese Erweiterungen verwendbar. Die Lizenz des Ausgangsprojekts bleibt erhalten.
