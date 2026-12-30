import type { Report } from './report';

export const matrixLimit = 2_000_000;
const header = ['lauf','stand','konfiguration','geraet','weg','rolle','schreiben'];
type Entry = { line: number; right: string };
type Route = { device: string; path: string; observer?: Entry; control?: Entry };
type Note = { location: string; observation: string; question: string };
const printable = (s: unknown): s is string => typeof s === 'string' && s.length > 0 &&
    s.length <= 500 && s === s.trim() && !/[\p{C}\p{Zl}\p{Zp}]|[^\S ]/u.test(s);

// One physical line per record. Keep the line number identical to the redacted source.
function fields(line: string, number: number) {
    const parts: string[] = [];
    const fail = () => { throw Error('Zeile '+number+' enthält ungültige CSV-Felder.'); };
    for (let i=0; i<line.length;) {
        if (parts.length >= header.length) fail();
        let item = '';
        if (line[i] === '"') {
            i++;
            while (true) {
                if (i >= line.length) fail();
                const c = line[i++];
                if (c === '"') {
                    if (line[i] !== '"') break;
                    i++;
                }
                item += c;
                if (item.length > 500) fail();
            }
            if (i < line.length && line[i] !== ',') fail();
        } else {
            const start = i;
            while (i < line.length && line[i] !== ',') {
                if (line[i] === '"') fail();
                i++;
            }
            item = line.slice(start,i);
        }
        if (!printable(item)) fail();
        parts.push(item);
        if (i === line.length-1) fail();
        i++;
    }
    if (parts.length !== header.length) fail();
    return parts as [string,string,string,string,string,string,string];
}

export async function inspectMatrix(report: Report, bytes: ArrayBuffer) {
    const {lauf} = report;
    const devices = lauf.geraete;
    if (!Object.hasOwn(report.faelle,'05a') || !Array.isArray(devices) || !devices.length ||
        devices.length > 10000 || !devices.every(printable) || new Set(devices).size !== devices.length)
        throw Error('Für 05a ist eine eindeutige Geräteliste im Bericht erforderlich.');
    if (bytes.byteLength > matrixLimit) throw Error('Die Matrix darf höchstens 2 MB groß sein.');
    let text: string;
    try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
    catch { throw Error('Bitte die Matrix als UTF-8 speichern.'); }
    const lines = text.split(/\r\n|\n|\r/,10003);
    if (lines.at(-1) === '') lines.pop();
    if (lines.length > 10001) throw Error('Die Matrix darf höchstens 10.000 Datenzeilen enthalten.');
    if (!lines.length || fields(lines[0]!,1).some((field,i) => field !== header[i]))
        throw Error('CSV-Kopf prüfen. Erwartet wird '+header.join(',')+'.');
    const missing = new Set(devices);
    const known = new Set(devices);
    const routes = new Map<string,Route>();
    const hits: Note[] = [];
    for (let i=1;i<lines.length;i++) {
        const line = i+1;
        const [run,stand,config,device,path,role,right] = fields(lines[i]!,line);
        if (run !== lauf.id || stand !== lauf.stand || config !== lauf.konfiguration)
            throw Error('Zeile '+line+' passt nicht zu Lauf, Softwarestand oder Konfiguration.');
        if (!known.has(device) || !['Beobachter','Steuerung'].includes(role) || !['ja','nein'].includes(right))
            throw Error('Zeile '+line+' enthält ein unbekanntes Gerät, eine unzulässige Rolle oder ein ungültiges Schreibrecht.');
        const key = JSON.stringify([device,path]);
        const route: Route = routes.get(key) ?? {device,path};
        const field = role === 'Beobachter' ? 'observer' : 'control';
        if (route[field]) throw Error('Doppelte Rollenzuordnung in Zeile '+line+'.');
        route[field] = {line,right};
        routes.set(key,route);
        missing.delete(device);
        if (field === 'observer' && right === 'ja') hits.push({
            location:'Zeile '+line,
            observation:device+' · '+path+' · Beobachter · schreiben = ja',
            question:'Gilt dieses Schreibrecht im geprüften Stand tatsächlich für die Beobachterrolle?',
        });
    }
    const gaps: Note[] = [];
    for (const {device,path,control,observer} of routes.values()) {
        const problems = [];
        if (!observer) problems.push('Beobachter fehlt');
        if (!control) problems.push('Steuerung fehlt');
        else if (control.right !== 'ja') problems.push('Steuerung ohne Schreibrecht');
        if (problems.length) {
            const refs = [control?.line,observer?.line].filter(Boolean).sort((a,b) => a!-b!);
            gaps.push({
                location:(refs.length > 1 ? 'Zeilen ' : 'Zeile ')+refs.join(', '),
                observation:device+' · '+path+' · '+problems.join(', '),
                question:'Sind beide Rollen für diesen Weg vollständig und korrekt dokumentiert?',
            });
        }
    }
    const absent: Note[] = Array.from(missing, device => ({
        location:'Gesamte Matrix', observation:device+' · Kein Eintrag für dieses Gerät',
        question:'Wo ist die Rollenzuordnung für dieses Gerät belegt?',
    }));
    const hash = await crypto.subtle.digest('SHA-256',bytes);
    const document = 'sha256:'+Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
    const proposals = [...hits,...gaps,...absent].map(note => ({
        lauf:lauf.id, fall:'05a', dokument:document, fundstelle:note.location,
        beobachtung:note.observation, offene_frage:note.question,
    }));
    return { run:lauf.id, document, count:devices.length, covered:devices.length-missing.size, paths:routes.size,
        hits:hits.length, gaps:gaps.length, proposals };
}
