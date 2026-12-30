export const labels = { E: 'Erfüllt', A: 'Abweichung', O: 'Offen', NA: 'Entfällt' } as const;
export type Status = keyof typeof labels;
export type Finding = { status: Status; grund: string };
export type Report = {
    lauf: Record<'id' | 'hersteller' | 'modell' | 'stand' | 'profil' | 'umgebung' | 'stichtag' | 'konfiguration', string> & { vorgaenger?: string | null; geraete?: string[] };
    faelle: Record<string, Finding>;
    ergebnis: Record<Status | 'N', number> & { status: string };
    katalog: string;
};
const titles: Record<string, string> = {
    '01a': 'Gerätezuordnung', '01b': 'Versionsstand', '02a': 'Identitätsbindung',
    '03a': 'Beobachterrechte', '03b': 'Schutz der Sicherheitsparameter', '04a': 'Zonengrenze',
    '04b': 'Dienstumfang', '05a': 'Befehlsweg', '08a': 'Paketprüfung', '12a': 'Bedienereignis',
    '15a': 'Befehlspriorität', '15b': 'Verbindungsverlust',
};
const modules = ['Inventar', 'Geräteidentität', 'Zugriff', 'Netzwerk', 'ROS 2 und DDS', 'MQTT', 'Flotten-API',
    'Updates', 'Funk', 'Hardware', 'Datenschutz', 'Protokollierung', 'Sensoren', 'Autonomie', 'Schutzreaktionen'];
export const title = (id: string) => titles[id] ?? modules[Number(id.slice(0, 2)) - 1] ?? id;
const gates = new Set(['02c','03a','03b','04a','05a','05b','05d','06b','06d','07a','07d','08a','09d',
    '13a','13c','14b','14c','15a','15b','15c','15d']);
export const critical = (id: string) => gates.has(id);
const catalog = '8efbc2ff9d9bec4b83005035b487eb16082933143bf7ed647665a573e36193fd';
const text = (value: unknown) => typeof value === 'string' && value.trim().length && value.length <= 512;

function summarize(rows: Report['faelle']): Report['ergebnis'] {
    const n = { E: 0, A: 0, O: 0, NA: 0 };
    const blockers = new Set<Status>();
    for (const [id, row] of Object.entries(rows)) {
        n[row.status]++;
        if (critical(id)) blockers.add(row.status);
    }
    const N = n.E + n.A + n.O;
    const status = !N ? 'Kein anwendbarer Fall' : blockers.has('A') ? 'Gesperrt'
        : blockers.has('O') ? 'Kritischer Nachweis offen' : n.A ? 'Abweichungen'
        : n.O ? 'Unvollständig' : 'Im Umfang erfüllt';
    return { ...n, N, status };
}

// Accept only evaluated exports of the pinned catalog. Never render imported HTML.
export function readReport(raw: string): Report {
    const data: Report = JSON.parse(raw);
    if (data?.katalog !== catalog || !data.lauf || !data.faelle || !data.ergebnis)
        throw Error('Ausgewerteten JSON-Bericht aus Phase 2 auswählen.');
    const { lauf, faelle, ergebnis } = data;
    for (const k of ['id','hersteller','modell','stand','profil','umgebung','stichtag','konfiguration'] as const)
        if (!text(lauf[k])) throw Error('Laufdaten fehlen.');
    if (lauf.vorgaenger != null && !text(lauf.vorgaenger)) throw Error('Ungültiger Vorgänger.');
    const ids = lauf.profil === 'ROS2-LAB-1' ? Object.keys(titles)
        : lauf.profil === 'GESAMT-1' ? modules.flatMap((_, i) => [...'abcd'].map(x => String(i+1).padStart(2,'0')+x)) : [];
    if (!ids.length || ids.length !== Object.keys(faelle).length) throw Error('Profil oder Fallzahl unvollständig.');
    for (const id of ids) {
        const f = faelle[id];
        if (!f || typeof f.status !== 'string' || !Object.hasOwn(labels, f.status) || !text(f.grund))
            throw Error('Ungültiger Prüffall '+id);
    }
    const summary = summarize(faelle);
    for (const k of Object.keys(summary) as (keyof typeof summary)[])
        if (summary[k] !== ergebnis[k]) throw Error('Einzelfälle und Gesamtbefund widersprechen sich.');
    return { lauf, faelle, ergebnis: summary, katalog: catalog };
}

export function demo(after = false): Report {
    const faelle: Report['faelle'] = {};
    for (const id of Object.keys(titles)) faelle[id] = { status: 'E', grund: 'Synthetischer Positivfall.' };
    if (after) {
        faelle['05a'] = { status: 'E', grund: 'Die korrigierte Testmatrix weist der Beobachterrolle für alle drei Roboter nur Leserechte zu.' };
        faelle['12a'] = { status: 'E', grund: 'Das Testprotokoll ordnet die Bedienereignisse der jeweiligen Rolle und dem Zeitpunkt zu.' };
        faelle['01b'] = { status: 'E', grund: 'Der dokumentierte Teststand stimmt mit der Freigabeliste überein.' };
    } else {
        faelle['05a'] = { status: 'A', grund: 'In der Testmatrix besitzt die Beobachterrolle für robot2 Schreibrechte. Rollenbindung prüfen und nach der Korrektur neu bewerten.' };
        faelle['12a'] = { status: 'O', grund: 'Ein vollständiges Ereignisprotokoll fehlt.' };
        faelle['01b'] = { status: 'O', grund: 'Die Freigabe für den Softwarestand fehlt.' };
    }
    return {
        lauf: { id: after ? 'DEMO-02' : 'DEMO-01', profil: 'ROS2-LAB-1', hersteller: 'Demo',
            modell: 'ROS 2 · Testflotte', stand: after ? 'Teststand 2' : 'Teststand 1',
            umgebung: 'Testdaten', konfiguration: after ? 'K2' : 'K1', stichtag: after ? '2026-12-30T12:00:00Z' : '2026-12-29T12:00:00Z',
            geraete: ['robot1','robot2','robot3'], vorgaenger: after ? 'DEMO-01' : null },
        faelle, ergebnis: summarize(faelle), katalog: catalog,
    };
}
