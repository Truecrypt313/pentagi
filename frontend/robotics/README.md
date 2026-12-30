# Freigegebene Prüfberichte

Dieser Teil des Forks nutzt bestehende PentAGI-Sitzungen und die Anzeige aus Phase 3.1. Ein zusätzliches Login oder eine zweite Passwortdatenbank entfällt. Der Fallassistent funktioniert auch in der lokalen HTML-Datei.

## Betriebsarten

| Ort | Inhalt | Zugriff |
|---|---|---|
| Lokale HTML-Datei | Beispiele und manuell gewählte JSON-Dateien | Lokale Dateien des Betriebssystemkontos |
| /robotics/ beim Lesedienst | Leere Anwendungshülle bis zur Sitzungsprüfung | Keine Beispieldaten, kein Import, keine Verwaltungsfunktionen |
| /robotics/reports | Nur freigegebene Berichtsauszüge des angemeldeten Kontos | Ausschließlich GET mit Sitzungsprüfung bei jeder Abfrage |
| /robotics/explain | Optionale Themenwahl für eine manuell eingegebene Frage | Nur POST bei aktiviertem Qwen, Prüfung von Sitzung und Freigabe vor und nach der Modellanfrage |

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
| REPORT_QWEN | Nur Lesedienst | Nur der Wert 1 aktiviert die optionale lokale Themenwahl. Standardmäßig ausgeschaltet |

1. Den freizugebenden Lauf und die Zielidentität fachlich bestätigen. Die Verwaltung erhält Schreibrecht für REPORT_DB und Leserecht für PHASE2_DB. Mit `node robotics/access.mjs grant LAUF-ID` die Freigabe erteilen. Dabei entsteht die separate Datenbank. Die Archivdatei darf nicht als Freigabedatei verwendet werden.
2. Dem Dienstkonto nur Leserecht für die Freigabedatei geben. Keine Rohdaten, Benutzerkennungen für die Verwaltung oder schreibbaren Datenverzeichnisse an den Lesedienst weiterreichen. Mit `node robotics/server.mjs` den Dienst auf Loopback starten. Pro Mandant getrennte Datenbanken und getrennte Dienstkonfigurationen verwenden.
3. Die bestehende geschützte HTTPS-Einstiegsseite muss ausschließlich den Pfad /robotics/ einschließlich Unterpfaden unverändert zum Lesedienst führen. Das vorhandene Sitzungscookie muss für diesen Pfad gelten. Anmeldung und Abmeldung gehören zur vorhandenen Kontoverwaltung. Es gibt keinen allgemeinen Proxy und keinen alternativen Benutzer-Header. Für die Sitzungsprüfung fragt der Dienst nur /api/v1/info?refresh_cookie=false ab und leitet ausschließlich das konfigurierte Sitzungscookie dorthin. Umleitungen werden abgelehnt. Keine Cookie- oder Berichtsinhalte in Zugriffsprotokollen aufzeichnen.
4. Über `node robotics/access.mjs revoke LAUF-ID` die Freigabe des ausgewählten Kontos aufheben. Das wirkt bei der nächsten Anfrage. Die Ansicht aktualisiert sich bei sichtbarem Tab alle 30 Sekunden, außerdem manuell und bei Rückkehr zum Tab. Verborgene Tabs leeren die Ansicht. Bei Ausfall der Sitzungsprüfung werden keine Berichte ausgegeben. Ein Entzug löscht die Berichtskopie nicht. Aufbewahrung, Sicherung und Löschung verantwortet der Betreiber.

## Fallassistent

Im Detaildialog stehen vier Themen zur Wahl. „Bedeutung“ erklärt den Status, „Nachweise“ nennt mögliche Belege, „Nächster Schritt“ schlägt eine Prüfung vor und „Auswirkung“ ordnet den Fall in die Gesamtbewertung ein. Maßgeblich bleibt die Begründung aus dem Bericht über dem Chat. Die Hinweise sind keine Prüfung der Originalbelege. Der Assistent kann weder Entscheidungen noch Freigaben ändern und keine Aufgaben ausführen.

Die Schaltflächen funktionieren immer lokal. Freitext wird standardmäßig anhand von Schlüsselwörtern eingeordnet. Der Browser hält die letzten zehn Fragen und Antworten im Speicher des Dialogs. „Leeren“, Schließen oder ein Fallwechsel verwerfen den Verlauf.

### Optionale Themenwahl mit Qwen

1. Im selben Netzwerkraum wie der Lesedienst muss ein vertrauenswürdiger lokaler Ollama-Dienst mit dem bereits verfügbaren Modell `qwen3.5:9b` laufen. Die feste Adresse lautet `http://127.0.0.1:11434/api/chat`. Der Lesedienst installiert oder lädt keine Modelle herunter.
2. Mit der übrigen Konfiguration den Lesedienst über `REPORT_QWEN=1 node robotics/server.mjs` starten. Im Dialog die Option für lokales Qwen aktivieren. Sie gilt für weitere Freitextfragen, solange sie in diesem Dialog eingeschaltet bleibt. Keine vertraulichen Angaben eingeben oder einfügen.
3. Der Browser sendet Lauf-ID, Fall-ID und Frage an den Lesedienst. Dieser prüft die Berechtigung und übergibt nur den Fragetext (maximal 400 Zeichen) zusammen mit einer festen Aufgabenbeschreibung und einem Antwortschema an Ollama. Er gibt keine Berichte, Cookies oder Gesprächsverläufe weiter. Fragetexte auch beim vorgeschalteten Webserver und Modellbetreiber von der Protokollierung ausnehmen.

Qwen wählt höchstens zwei Themen. Die Antwort entsteht im Browser aus festen Hinweisen und den Daten des gewählten Falls. Der Dienst bearbeitet jeweils eine Modellanfrage, wartet bis zu 20 Sekunden und fordert zwei Minuten Vorhaltezeit für das Modell an. Bei Überlastung, Zeitüberschreitung oder ungültiger Modellausgabe greift die regelbasierte Einordnung. Bei verweigertem Zugriff verwirft der Dialog die Antwort und die Ansicht ruft die Freigaben neu ab.

## Nachtest

„Nachtest“ erscheint bei einem Verweis auf einen Vorgängerlauf. Für lokale Berichte beide ausgewerteten JSON-Dateien öffnen, anschließend den neueren Lauf auswählen. Die Beispielberichte bleiben von eigenen Importen getrennt. Im Lesedienst müssen beide Läufe für dasselbe Konto freigegeben sein. Wird nur die ältere Freigabe entzogen, verschwindet der Vergleich mit der nächsten Aktualisierung. Der Nachtest bleibt verfügbar.

Die Zuordnung folgt der Vorgänger-ID. Geprüft werden unter anderem Hersteller, Modell, Umgebung, Profil, Katalog, Fallbestand und zeitliche Reihenfolge. Für die Vergleichsanzeige Zeitstempel im Format `2026-12-30T12:00:00+01:00` oder mit Z verwenden. Lokal müssen die Geräte in derselben Reihenfolge vorliegen. Freigegebene Auszüge enthalten keine Geräteliste. Dort muss das vertrauenswürdige Phase-2-Archiv die Gerätebindung bereits geprüft haben.

Die Ansicht zählt Statuswechsel. Sie zeigt Änderungen der Anwendbarkeit gesondert an. „Alle Fälle anzeigen“ macht auch geänderte Begründungen bei unverändertem Status sichtbar. Der Fallname öffnet den Befund und die Hilfestellung des Nachtests. Die Ansicht berechnet keine Rangliste und übernimmt keine früheren Entscheidungen.

## Lokale Belegprüfung für 05a

Die Offline-Datei öffnen und im Fall **05a · Befehlsweg** den Reiter **Rollenmatrix** wählen. Über „Beispiel prüfen“ die synthetischen Daten des jeweiligen Beispiellaufs sichten. Die Beispiel-CSV lässt sich unter „CSV-Format und Laufbindung“ speichern. Für eigene Daten zuerst den ausgewerteten JSON-Bericht mit der eindeutigen Geräteliste unter `lauf.geraete` öffnen und dann im Dialog über „CSV öffnen“ die redigierte Matrix dieses Laufs auswählen. In der gemeinsamen Berichtssicht ist der Import deaktiviert.

Die Datei verwendet das Austauschformat der lokalen Phase-2-Prüfung. Spaltenfolge und Schreibweise sind festgelegt.

```csv
lauf,stand,konfiguration,geraet,weg,rolle,schreiben
DEMO-01,Teststand 1,K1,robot1,Steuerpfad,Beobachter,nein
DEMO-01,Teststand 1,K1,robot1,Steuerpfad,Steuerung,ja
```

Dieser Auszug enthält nur ein Gerät. Für den vollständigen Beispiellauf fehlen zwei weitere. Die Browseransicht akzeptiert UTF-8 mit optionaler Byte Order Mark, maximal 2 MB, 10.000 Datenzeilen und 10.000 Geräte. Jede Zeile enthält sieben nicht leere Felder mit jeweils höchstens 500 UTF-16-Codeeinheiten. Felder mit Kommas in doppelte Anführungszeichen setzen und enthaltene Anführungszeichen verdoppeln. Zeilenumbrüche innerhalb eines Felds sind ausgeschlossen.

- Lauf-ID, Softwarestand, Konfiguration und Geräte müssen zum Bericht passen. Unbekannte Werte und doppelte Rollen pro Gerät und Weg verwerfen die gesamte Eingabe.
- Jeder Weg benötigt genau eine Zeile je Rolle. Ein „ja“ für Beobachter wird mit Zeilennummer markiert. Fehlende Rollen, eine Steuerung ohne Schreibrecht und Geräte ohne Eintrag erscheinen getrennt. Die Kopfzeile zählt als Zeile 1.
- Das Ergebnis bezieht sich auf den Dateiinhalt. Ein vollständig ausgelassener Weg eines bereits erfassten Geräts kann unentdeckt bleiben. Die wirksamen Rechte, Gruppen, Weiterleitungen und der Bezug zum realen Lauf müssen fachlich geprüft werden.
- „Prüfvorschläge speichern“ exportiert bei vorhandenen Hinweisen ein JSON-Array mit Lauf, Fall, Dokument-ID (SHA-256 der Originalbytes), Fundstelle, Beobachtung und offener Frage. Vor einer Weitergabe die enthaltenen Geräte- und Wegbezeichnungen prüfen. Die Dokument-ID dient dem Dateiabgleich. Der Export enthält keine Statusentscheidungen.
- Die Sichtung bleibt beim Wechsel zwischen Chat und Rollenmatrix im Dialog erhalten. Leeren, Schließen oder eine neue Prüfung entfernt das vorherige Ergebnis aus der Ansicht. Bereits heruntergeladene Dateien bleiben erhalten. Die Matrix geht weder an ein Sprachmodell noch an den Lesedienst.

## Bericht erstellen

Die lokale Anwendung erstellt aus dem ausgewählten Lauf einen statischen HTML-Entwurf. Suche und Filter der Prüffalltabelle beeinflussen die Ausgabe nicht. Die gemeinsame Berichtssicht bietet diesen Export nicht an. Beim Öffnen der Vorschau sind die zusätzlichen Optionen ausgeschaltet.

| Auswahl | Enthaltene Daten |
|---|---|
| Kurzfassung | Lauf-ID, Profil, Kennzahlen, Gesamtstatus, relevante Fall-IDs und Status der abweichenden, offenen und ausgeschlossenen Fälle. Testdaten sind gekennzeichnet |
| Laufdaten und Begründungen | Zusätzlich Hersteller, Modell, Umgebung, Softwarestand, Konfiguration, Stichtag und alle Fälle mit Begründungen |
| Nachtest einbeziehen | Bei passendem Vorgänger dessen ID und Gesamtstatus sowie die jeweiligen Statuswechsel. Frühere Begründungen werden nicht übernommen |
| Bericht mit Matrix | Nur aus einer geöffneten 05a-Sichtung. Enthält die Herkunft der Matrix, Anzahlen und bis zu zehn Zeilenverweise für Schreibrechte der Beobachterrolle. In der Detailansicht kommt die Dokument-ID hinzu |

Die Matrixfeststellungen bleiben von der fachlichen Entscheidung getrennt. Widerspricht ein gemeldetes Schreibrecht einem bestätigten 05a-Befund, erscheint ein Prüfhinweis. Die Matrix kann den Gesamtstatus nicht ändern. Nach Schließen des Falldialogs ist die Sichtung verworfen und fehlt in späteren Entwürfen.

Die Vorschau entspricht der gespeicherten Datei. Diese enthält keine Skripte oder externen Ressourcen. Geräteverzeichnisse, Rohdateien und Chats werden nicht angehängt. Die Kurzfassung kann über die Lauf-ID Rückschlüsse auf interne Systeme zulassen. Auch die Begründungen können sensible Daten enthalten. Vor einer Weitergabe die Vorschau fachlich und auf vertrauliche Angaben prüfen. Es erfolgt kein automatischer Versand.

Die HTML-Datei lokal öffnen und über den Browser drucken oder als PDF speichern. Bei Bedarf die automatisch ergänzten Kopf- und Fußzeilen des Browsers ausschalten, damit keine lokalen Dateipfade erscheinen. Ein Entwurf ist keine Betriebsfreigabe.

## Lokaler Funktionstest

Im Verzeichnis frontend mit Node 24 `node robotics/check.mjs` ausführen. Die durch den Build erzeugte Einzeldatei funktioniert separat mit `node Robotics-Check.mjs`. Es sind keine zusätzlichen Pakete oder Administratorrechte für die Einzeldatei erforderlich.

Der Test prüft die [lokale Modellliste](https://docs.ollama.com/api/tags) auf `qwen3.5:9b`. Wenn das Modell vorhanden ist, sendet er nacheinander vier feste, synthetische Fragen über dieselbe Schnittstelle wie der Lesedienst. Er meldet Zeiten und erkannte Themen. Bei einem Zeitlimit oder einer ungültigen Antwort bricht die Serie ab. Dabei kann das Modell in den Arbeitsspeicher geladen werden. Der Test lädt keine Modelle herunter und liest keine Berichte.

Ist `REPORT_AUTH_ORIGIN` gesetzt, prüft das Programm zusätzlich die Gastantwort des bestehenden Info-Endpunkts ohne Sitzungscookie. Nur die eigene vertrauenswürdige Origin verwenden. Der Prozess endet mit Code 0 bei erfolgreicher Gast- und Modellprüfung, 2 bei erfolgreicher Modellprüfung ohne konfigurierte Gastprüfung und 1 bei einem Fehler. Auch Code 0 bestätigt keine Anmeldung. Für die Abnahme im Browser mit einem Testkonto einen freigegebenen Lauf öffnen, im Fallassistenten Qwen einschalten und eine Frage eintippen. Die Antwort muss „Themenwahl mit Qwen“ anzeigen. Mit einem getrennten Konto ohne Freigabe darf der Lauf nicht erscheinen.

## Verifikation und Grenzen

```bash
node --test scripts/robotics*.test.mjs
pnpm exec tsc -p tsconfig.robotics.json
```

Die Tests erzeugen temporäre SQLite-Dateien und einen lokalen Testdienst mit synthetischen Konten. Sie prüfen unter anderem Freigaben, kontenübergreifende Trennung, Ablauf, Widerruf, geänderte Berichtsstände, fehlende Rechte auf Vorgänger sowie den Ausschluss einer gemischten Archivdatei. Die Prüfsummen ersetzen keine Authentifizierung der Quelldaten. Das Archiv und die Freigabeverwaltung müssen vertrauenswürdig sein.

Die bisherige Browserprüfung verwendet nachgebildete Sitzungsantworten. Vor einem realen Einsatz mit zwei dafür vorgesehenen Konten im Zielsystem Cookie-Geltungsbereich, Instanzzuordnung, Login, Kontowechsel, Logout, Sperrung und Widerruf ohne sensible Produktivdaten abnehmen. Insbesondere muss die bestehende Anmeldeseite separat erreichbar bleiben. Dieser Branch ersetzt den ursprünglichen Frontend-Einstieg durch die Berichtssicht und stellt selbst keine Anmeldung bereit.

Die lokale Browserprüfung der optionalen Themenwahl nutzt eine simulierte Ollama-Schnittstelle. Sie prüft die übermittelten Daten, die Verarbeitung zweier Themen, das Verhalten bei ungültiger Antwort und den Sitzungsverlust. Die Qualität der Themenwahl und die Laufzeit mit einem echten Modell müssen auf dem Zielgerät separat geprüft werden.
