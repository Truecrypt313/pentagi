import type { Report } from './report';

function sameDevices(a: unknown, b: unknown) {
    return Array.isArray(a) && Array.isArray(b) && a.length > 0 && a.length === b.length &&
        new Set(a).size === a.length && a.every((device, i) =>
            typeof device === 'string' && device.trim() && device === b[i]);
}

// A retest follows an explicit archive link. Never infer one from sorting or a model name.
export function history(report: Report, previous: Report | undefined, shared: boolean) {
    const now = report.lauf;
    if (!previous) return { error: 'Der zugehörige Vorgängerlauf ist nicht geöffnet oder nicht freigegeben.' } as const;
    const old = previous.lauf;
    const instant = (s: string) => /T.*(?:Z|[+-]\d\d:\d\d)$/.test(s) ? Date.parse(s) : NaN;
    if (now.vorgaenger !== old.id || old.id === now.id || old.vorgaenger === now.id ||
        report.katalog !== previous.katalog || !(instant(now.stichtag) >= instant(old.stichtag)) ||
        (['hersteller','modell','umgebung','profil'] as const).some(k => now[k] !== old[k]) ||
        (!shared && !sameDevices(old.geraete,now.geraete)) ||
        Object.keys(report.faelle).length !== Object.keys(previous.faelle).length ||
        Object.keys(report.faelle).some(id => !Object.hasOwn(previous.faelle,id)))
        return { error: 'Die Läufe passen nicht zusammen. Bitte Laufbezug, Prüfprofil, Geräte und Stichtage prüfen.' } as const;
    const rows = Object.entries(report.faelle).map(([id, after]) => {
        const before = previous.faelle[id]!;
        return { id, before, after, changed: before.status !== after.status };
    });
    const changes = rows.filter(r => r.changed);
    return { previous, rows, changes };
}
