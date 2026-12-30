// Short operator guidance, independent of the private catalog and its evaluation rules.
const prompts: Record<string, [string, string]> = {
    '01a': ['Geräteliste und Zuordnung der Steuerungen', 'Ordne jede Steuerung genau einem Gerät und einer verantwortlichen Stelle zu.'],
    '01b': ['Versionsauszug und freigegebener Sollstand', 'Vergleiche den installierten Stand mit der Freigabe und dokumentiere die Unterschiede.'],
    '01c': ['Stückliste und Herstellerbelege', 'Kläre die Herkunft jeder nicht zugeordneten Komponente.'],
    '01d': ['Konfigurationsvergleich und Änderungsfreigaben', 'Ordne die Änderungen den genehmigten Aufträgen zu.'],
    '02a': ['Geräteregister und aktive Identitäten', 'Kläre Mehrfachzuordnungen und verwaiste Einträge.'],
    '02b': ['Gültigkeitsdaten und Wechselplan', 'Prüfe die Fälligkeiten und benenne Verantwortliche für die Erneuerung.'],
    '02c': ['Abmeldebeleg und dokumentierter Entzugstest', 'Vergleiche den tatsächlichen Entzug mit der festgelegten Frist.'],
    '02d': ['Liste der aktiven und der zugelassenen Aussteller', 'Lass unbekannte Aussteller vom zuständigen Team prüfen.'],
    '03a': ['Wirksame Lese- und Gruppenrechte', 'Prüfe, ob reine Beobachter über Gruppen zusätzliche Rechte erhalten.'],
    '03b': ['Freigabeliste für Schutzparameter und aktueller Rechteauszug', 'Lass Änderungsrechte für Schutzgrenzen durch die zuständige Fachstelle prüfen.'],
    '03c': ['Kontenliste und Zuständigkeiten', 'Kläre Konten ohne aktuellen Verantwortlichen.'],
    '03d': ['Redigiertes Inbetriebnahmeprotokoll', 'Lass den Austausch werkseitiger Zugangsdaten bestätigen. Keine Geheimnisse eintragen.'],
    '04a': ['Kommunikationsmatrix und dokumentierte Verbindungsprüfungen', 'Vergleiche erlaubte und gesperrte Wege mit der Zonenvorgabe.'],
    '04b': ['Diensteliste mit Zweck und Freigabe', 'Kläre bei jedem zusätzlichen Dienst den betrieblichen Bedarf.'],
    '04c': ['Schutzprofil und redigierte Sitzungsnachweise', 'Vergleiche den wirksamen Kommunikationsschutz mit dem Sollprofil.'],
    '04d': ['Wartungsauftrag und Sitzungszeitraum', 'Gleiche die Zugangszeiten mit dem genehmigten Wartungsfenster ab.'],
    '05a': ['Rollenplan, aufgelöster Befehlsweg und wirksame DDS-Rechte je Roboter', 'Prüfe auch Gruppen und Weiterleitungen. Die Liste aktiver Sender allein zeigt nicht, wer schreiben darf. Lass unzulässige Schreibrechte der Beobachterrolle korrigieren.'],
    '05b': ['Dokumentierte Startparameter und geladene Sicherheitsprofile', 'Prüfe je Prozess, ob das vorgesehene Sicherheitsprofil verbindlich ist.'],
    '05c': ['Freigabestand und Metadaten der aktiven Rechteprofile', 'Gleiche Identität, Gültigkeit und Kanalzuordnung ab.'],
    '05d': ['Abnahmeprotokoll für getrennte Roboterbereiche', 'Vergleiche zugelassene und abgewiesene Quellen mit der Flottenzuordnung.'],
    '06a': ['Clientregister und Anmelderichtlinie', 'Kläre nicht zugeordnete Teilnehmer mit dem Plattformteam.'],
    '06b': ['Freigegebene Kanäle und effektive Senderechte', 'Gleiche den Schreibumfang mit der Gerätezuordnung ab.'],
    '06c': ['Empfängerliste und Leseregeln', 'Prüfe die Zuordnung der Telemetrie zu den vorgesehenen Empfängern.'],
    '06d': ['Wiederanlaufprotokoll mit Gültigkeitszeiten', 'Kontrolliere die Behandlung veralteter Aufträge bei Wiederverbindung.'],
    '07a': ['Rollenzuordnung und protokollierte Zugriffstests', 'Vergleiche die Ergebnisse für zugeordnete und fremde Ziele.'],
    '07b': ['Freigaben je API-Funktion und Rolle', 'Trenne Leserechte von Bedien- und Verwaltungsrechten.'],
    '07c': ['Zeitvorgabe und protokolliertes Sitzungsende', 'Prüfe die Wirksamkeit des Sitzungsendes gegen die Sollfrist.'],
    '07d': ['Auftragsprotokoll mit eindeutigen Kennungen', 'Gleiche Mehrfachzustellungen mit der dokumentierten Ausführung ab.'],
    '08a': ['Abnahmebericht zur Prüfung signierter Updatepakete', 'Lass die Annahme gültiger und die Ablehnung ungültiger Pakete belegen.'],
    '08b': ['Änderungsauftrag und Installationsbeleg', 'Vergleiche freigegebene Zielversion und installierte Version.'],
    '08c': ['Wiederherstellungsbericht und Zielzustand', 'Prüfe den erreichten Stand und die Wiederherstellungsdauer.'],
    '08d': ['Herstellerhinweise und Wartungsplan', 'Ordne offene Korrekturen und genehmigte Übergangsmaßnahmen den Fristen zu.'],
    '09a': ['Aktive Funkprofile und Betriebsfreigabe', 'Gleiche die aktiven Funkdienste mit dem vorgesehenen Einsatz ab.'],
    '09b': ['Zuordnung gekoppelter Geräte', 'Kläre die aktuelle Berechtigung jeder Gegenstelle.'],
    '09c': ['Sitzungsprotokoll und Schutzprofil der Funkverbindung', 'Vergleiche den ausgehandelten Schutz mit der Vorgabe.'],
    '09d': ['Freigabeverlauf nach Funkunterbrechung', 'Prüfe die zeitliche Reihenfolge von Freigabe und Wiederanlauf.'],
    '10a': ['Zutrittsliste und Standortprotokoll', 'Prüfe die Zugangsregelung für die betroffenen Steuerungen.'],
    '10b': ['Abnahme des Produktionsprofils', 'Lass den vorgesehenen Schutz der Diagnoseschnittstellen bestätigen.'],
    '10c': ['Medienrichtlinie und aktive Importregeln', 'Prüfe den erlaubten Umfang des Medienimports.'],
    '10d': ['Serviceauftrag und dokumentierte Rückgabe', 'Lass die Rücknahme vorübergehender Wartungsrechte bestätigen.'],
    '11a': ['Datenflussplan und aktive Exportziele', 'Ordne jeder Datenart den freigegebenen Zweck und Empfängerkreis zu.'],
    '11b': ['Rollenplan und wirksame Speicherrechte', 'Prüfe, wer auf Aufzeichnungen zugreifen darf.'],
    '11c': ['Löschbericht und Aufbewahrungsplan', 'Beziehe Kopien und dokumentierte Ausnahmen in den Abgleich ein.'],
    '11d': ['Redigierter Beispielauszug und Empfängerfreigabe', 'Vergleiche die enthaltenen Felder mit dem notwendigen Supportumfang.'],
    '12a': ['Je ein redigierter erlaubter und abgelehnter Bedienvorgang', 'Prüfe Zeit, Identität, Ziel, Aktion und Ergebnis. Ein erfolgreicher Fahrbefehl allein belegt keine vollständige Protokollierung.'],
    '12b': ['Zeitvergleich der beteiligten Systeme', 'Bewerte die größte Abweichung anhand der festgelegten Toleranz.'],
    '12c': ['Rollen- und Speicherrechte für Protokolle', 'Kläre die Trennung von Bedienung und Protokollverwaltung.'],
    '12d': ['Alarmzeitpunkt und zugehöriger Bearbeitungsnachweis', 'Vergleiche die Übernahmezeit mit der Reaktionsfrist.'],
    '13a': ['Messzeitreihe und Altersgrenze', 'Prüfe die dokumentierte Reaktion auf veraltete Messwerte.'],
    '13b': ['Kalibrierbeleg und geladener Parametersatz', 'Gleiche Sensorkennung und Kalibrierstand ab.'],
    '13c': ['Abnahmebericht zu widersprüchlichen Sensordaten', 'Vergleiche die protokollierte Reaktion mit der Entscheidungsregel.'],
    '13d': ['Grenzfallprotokoll und Messbereich', 'Prüfe die Kennzeichnung ungültiger Messungen.'],
    '14a': ['Modell- oder Planerversion und Parametrierung', 'Vergleiche den geladenen Stand mit der Einsatzfreigabe.'],
    '14b': ['Entscheidungsprotokoll und zulässige Aktionsgrenzen', 'Lass für zulässige und unzulässige Vorschläge die unabhängige Prüfung belegen.'],
    '14c': ['Protokoll eines unklaren Entscheidungsfalls', 'Prüfe die dokumentierte Rückfrage oder Rückfallreaktion.'],
    '14d': ['Vergleich der Pflichtszenarien vor und nach der Änderung', 'Ordne Abweichungen den vorab festgelegten Akzeptanzkriterien zu.'],
    '15a': ['Prioritätstabelle und dokumentierter Konflikt zweier Steuerquellen', 'Vergleiche die tatsächlich wirksame Quelle mit dem Vorrang je Betriebsart.'],
    '15b': ['Zeitreihe vom letzten gültigen Befehl bis zum vorgesehenen Zustand', 'Vergleiche die Reaktionszeit mit der anlagenspezifischen Vorgabe. Eine allgemeine Stoppzeit lässt sich daraus nicht ableiten.'],
    '15c': ['Wiederanlaufkonzept und Abnahmeprotokoll', 'Lass den Zeitpunkt der erneuten Freigabe fachlich prüfen.'],
    '15d': ['Validierter Bericht zum Vorrang der Schutzfunktion', 'Lass die zuständige Safety-Fachstelle die freigegebenen Betriebsarten abgleichen.'],
};

export const topics = ['meaning', 'evidence', 'action', 'impact', 'other'] as const;
export type Topic = typeof topics[number];

export function classify(question: string): Topic {
    const q = question.toLowerCase();
    if (/sperr|gesamt|auswirkung|kritisch|freigabe|blockier/.test(q)) return 'impact';
    if (/nachweis|beleg|unterlag|dokument|evidenz|protokoll|fehlt|fehlend/.test(q)) return 'evidence';
    if (/schritt|tun|mach|beheb|korrigier|maßnahme|empfehl|weiter|abstell|verbesser|lösen/.test(q)) return 'action';
    if (/erklär|bedeut|befund|status|warum|wieso|weshalb|ergebnis|offen|erfüllt/.test(q)) return 'meaning';
    return 'other';
}

export function answer(id: string, status: 'E'|'A'|'O'|'NA', gate: boolean, topic: Topic) {
    const pair = prompts[id];
    if (!pair) throw Error('Fall fehlt');
    const [evidence, action] = pair;
    if (topic === 'other') return 'Ich kann hier den Befund, den benötigten Nachweis, die Auswirkung oder den nächsten Prüfschritt erklären.';
    if (topic === 'impact') {
        if (status === 'NA') return 'Dieser ausgeschlossene Fall zählt nicht zur Abdeckung. Andere Fälle behalten ihren Status.';
        if (status === 'E') return 'Der Fall zählt als bestätigt. Daraus allein ergibt sich keine Freigabe für die Anlage.';
        if (gate) return status === 'A' ? 'Diese Abweichung sperrt die positive Gesamtbewertung, auch wenn alle anderen Fälle erfüllt sind.' :
            'Dieser offene Nachweis verhindert eine positive Gesamtbewertung. Er belegt noch keine Abweichung.';
        return status === 'O' ? 'Der Fall senkt die Prüfabdeckung. Er zählt weder als erfüllt noch als Abweichung.' :
            'Die Abweichung zählt als entschiedener Fall. Sie senkt den Erfüllungsanteil und bleibt im Gesamtbefund sichtbar.';
    }
    if (status === 'NA') return topic === 'meaning' ? 'Der Fall wurde für diesen Umfang als nicht anwendbar eingestuft.' :
        'Prüfe die Begründung und die unabhängige Bestätigung der Ausnahme. Bei verändertem Einsatzprofil die Anwendbarkeit neu bewerten.';
    if (topic === 'evidence') return 'Passende Belege für diesen Fall: ' + evidence + '. Ordne sie dem geprüften Lauf und den betroffenen Geräten zu.';
    if (topic === 'action') return status === 'E' ?
        'Halte den bestätigten Stand fest. Bei relevanten Änderungen erneut prüfen. Nutze dafür den bisherigen Nachweis (' + evidence + ') als Vergleichsgrundlage.' :
        action + (status === 'A' ? ' Dokumentiere die Korrektur und vergleiche sie in einem neuen Lauf.' : ' Halte den Fall bis zur Klärung offen.');
    return {
        E:'Der Bericht bestätigt das Prüfkriterium für diesen Stand. Das Ergebnis gilt nur im geprüften Umfang.',
        A:'Der Bericht weist eine Abweichung vom Soll aus. Die konkrete Begründung steht im Befund oben.',
        O:'Die Beleglage reicht für eine Entscheidung noch nicht aus. Daraus lässt sich weder ein Fehler noch die Erfüllung ableiten.',
    }[status];
}
