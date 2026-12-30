# Freigegebene Prüfberichte

Dieser Teil des Forks nutzt bestehende PentAGI-Sitzungen und die Anzeige aus Phase 3.1. Ein zusätzliches Login oder eine zweite Passwortdatenbank entfällt. Die unveränderte Offline-Nutzung über die lokale HTML-Datei bleibt möglich.

## Betriebsarten

| Ort | Inhalt | Zugriff |
|---|---|---|
| Lokale HTML-Datei | Beispiele und manuell gewählte JSON-Dateien | Lokale Dateien des Betriebssystemkontos |
| /robotics/ beim Lesedienst | Leere Anwendungshülle bis zur Sitzungsprüfung | Keine Beispieldaten, kein Import, keine Verwaltungsfunktionen |
| /robotics/reports | Nur freigegebene Berichtsauszüge des angemeldeten Kontos | Ausschließlich GET mit Sitzungsprüfung bei jeder Abfrage |

Die serverseitige Grenze gilt für die veröffentlichte Sammlung. Sie kann weder bereits heruntergeladene Kopien zurückholen noch den Zugriff auf frei lesbare lokale Dateien einschränken. Der Server ändert keine Berechtigungen der zugrunde liegenden PentAGI-Instanz.

## Wiederverwendung und Zuständigkeiten

- [PentAGI-Router](../../backend/pkg/server/router.go) und [AuthService.Info](../../backend/pkg/server/services/auth.go) liefern die Sitzungsprüfung. Ein Gast kann mit HTTP 200 beantwortet werden. Deshalb werden zusätzlich der Rückgabestatus, der Sitzungstyp, das Ablaufdatum, der Kontostatus und die Pflicht zum Passwortwechsel geprüft. Die reine Anzeige aus dem Browsercache ist keine Autorisierungsquelle.
- Die Zuordnung nutzt eine stabile Installationskennung, die numerische Konto-ID und das bestehende Identitätsfeld hash aus dem [Benutzermodell](../../backend/pkg/server/models/users.go). Dieses Feld ist eine Kontokennung. Passwortwerte werden nicht benötigt. Ausschließlich aktive lokale und OAuth-Benutzer mit gültiger Sitzung werden akzeptiert. Eine Administrationsrolle gewährt keine automatischen Berichtsrechte.
- [store.mjs](store.mjs) liest das private, vertrauenswürdige Phase-2-Archiv nur bei der Freigabe. Die Quelle enthält laeufe und entscheidungen. Der Import kontrolliert den Eingabefingerabdruck und übernimmt eine feste Auswahl an Kopffeldern, die Fallentscheidungen sowie die daraus geprüfte Zusammenfassung. Die vorhandene [Auswertungsprüfung](../src/robotics/report.ts) prüft Katalog, Fallbestand und Summen. Textfelder wie Begründung, Konfigurationskennung und Gerätebezeichnung vor der Freigabe redigieren.
- Die Tabellen reports und grants liegen in einer separaten SQLite-Datei. Ein Lauf lässt sich erneut identisch freigeben. Änderungen unter derselben ID werden abgewiesen. Für einen geänderten Stand eine neue Lauf-ID verwenden. Eine Vorgänger-ID wird nur mit eigener Freigabe übermittelt. Ein Nachtest übernimmt keine Rechte des ersten Laufs.
- Eine eigene PostgreSQL-Migration entfällt in diesem Schritt. So bleiben die bestehenden Konten und das private Phase-2-Archiv unverändert. Die Leseanwendung benötigt weder Datenbankzugang zum Kontensystem noch Zugriff auf das private Archiv. Die Lösung ist für kleine Sammlungen ausgelegt. Bei jeder Aktualisierung wird die gesamte für das Konto freigegebene Auswahl geladen.

## Konfiguration im vertrauenswürdigen Betreiberbereich

Node 24 und der [statische Build aus Phase 3.1](../../ROBOTICS.md) sind die Basis. Die Kommandos laufen im Verzeichnis frontend. Die Node-Skripte verwenden Standardmodule und den vorhandenen TypeScript-Berichtsleser. Für den Lesedienst wird die erzeugte index.html mit den zugehörigen Assets verwendet. Die einzelne Offline-HTML hat eine eigene Netzwerksperre.

| Umgebungsvariable | Wo | Bedeutung |
|---|---|---|
| REPORT_ISSUER | Verwaltung und Dienst | Stabile, pro Instanz und Mandant eindeutige Kennung. Ein bis 64 Buchstaben, Ziffern, Punkt, Unterstrich oder Bindestrich |
| REPORT_DB | Verwaltung und Dienst | Absoluter Pfad zur separaten Freigabedatei außerhalb des Git-Verzeichnisses |
| PHASE2_DB | Nur Verwaltung bei grant | Pfad zum privaten Phase-2-Archiv mit abgeschlossenen Läufen |
| REPORT_USER_ID, REPORT_USER_HASH | Nur Verwaltung | ID und 32-stellige kleingeschriebene Hex-Kennung des bestätigten Zielkontos aus derselben Instanz |
| REPORT_AUTH_ORIGIN | Nur Lesedienst | Fest konfigurierte, vertrauenswürdige HTTPS-Origin der bestehenden Sitzungsprüfung. Unverschlüsseltes HTTP ist nur für 127.0.0.1 vorgesehen |
| REPORT_COOKIE | Nur Lesedienst | Tatsächlicher Sitzungs-Cookiename, standardmäßig auth. Bei Mandanten den jeweiligen Präfix berücksichtigen |
| REPORT_PORT | Nur Lesedienst | Lokaler Port, standardmäßig 8765 |

1. Den freizugebenden Lauf und die Zielidentität fachlich bestätigen. Die Verwaltung erhält Schreibrecht für REPORT_DB und Leserecht für PHASE2_DB. Mit `node robotics/access.mjs grant LAUF-ID` die Freigabe erteilen. Dabei entsteht die separate Datenbank. Die Archivdatei darf nicht als Freigabedatei verwendet werden.
2. Dem Dienstkonto nur Leserecht für die Freigabedatei geben. Keine Rohdaten, Benutzerkennungen für die Verwaltung oder schreibbaren Datenverzeichnisse an den Lesedienst weiterreichen. Mit `node robotics/server.mjs` den Dienst auf Loopback starten. Pro Mandant getrennte Datenbanken und getrennte Dienstkonfigurationen verwenden.
3. Die bestehende geschützte HTTPS-Einstiegsseite muss ausschließlich den Pfad /robotics/ einschließlich Unterpfaden unverändert zum Lesedienst führen. Das vorhandene Sitzungscookie muss für diesen Pfad gelten. Anmeldung und Abmeldung gehören zur vorhandenen Kontoverwaltung. Es gibt keinen allgemeinen Proxy und keinen alternativen Benutzer-Header. Der Dienst fragt nur /api/v1/info?refresh_cookie=false ab und leitet ausschließlich das konfigurierte Sitzungscookie dorthin. Umleitungen werden abgelehnt. Keine Cookie- oder Berichtsinhalte in Zugriffsprotokollen aufzeichnen.
4. Über `node robotics/access.mjs revoke LAUF-ID` die Freigabe des ausgewählten Kontos aufheben. Das wirkt bei der nächsten Anfrage. Die Ansicht aktualisiert sich bei sichtbarem Tab alle 30 Sekunden, außerdem manuell und bei Rückkehr zum Tab. Verborgene Tabs leeren die Ansicht. Bei Ausfall der Sitzungsprüfung werden keine Berichte ausgegeben. Ein Entzug löscht die Berichtskopie nicht. Aufbewahrung, Sicherung und Löschung verantwortet der Betreiber.

## Verifikation und Grenzen

```bash
node --test scripts/robotics*.test.mjs
pnpm exec tsc -p tsconfig.robotics.json
```

Die Tests erzeugen temporäre SQLite-Dateien und einen lokalen Testdienst mit synthetischen Konten. Sie prüfen unter anderem Freigaben, kontenübergreifende Trennung, Ablauf, Widerruf, geänderte Berichtsstände, fehlende Rechte auf Vorgänger sowie den Ausschluss einer gemischten Archivdatei. Die Prüfsummen ersetzen keine Authentifizierung der Quelldaten. Das Archiv und die Freigabeverwaltung müssen vertrauenswürdig sein.

Die bisherige Browserprüfung verwendet nachgebildete Sitzungsantworten. Vor einem realen Einsatz mit zwei dafür vorgesehenen Konten im Zielsystem Cookie-Geltungsbereich, Instanzzuordnung, Login, Kontowechsel, Logout, Sperrung und Widerruf ohne sensible Produktivdaten abnehmen. Insbesondere muss die bestehende Anmeldeseite separat erreichbar bleiben. Dieser Branch ersetzt den ursprünglichen Frontend-Einstieg durch die Berichtssicht und stellt selbst keine Anmeldung bereit.
