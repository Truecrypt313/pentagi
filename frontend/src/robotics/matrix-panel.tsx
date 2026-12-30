import { Download, FileUp, FlaskConical, RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { CaseChat } from './case-chat';
import type { DraftMatrix } from './draft';
import { download, DraftDialog } from './draft-dialog';
import { inspectMatrix, matrixLimit } from './matrix';
import type { Report } from './report';

function example(report: Report) {
    const {id,stand,konfiguration,geraete} = report.lauf;
    const rows = ['lauf,stand,konfiguration,geraet,weg,rolle,schreiben'];
    for (const device of geraete!) {
        const base = [id,stand,konfiguration,device,'Steuerpfad'].join(',');
        const right = id === 'DEMO-01' && device === 'robot2' ? 'ja' : 'nein';
        rows.push(base+',Beobachter,'+right,base+',Steuerung,ja');
    }
    return new File([rows.join('\n')+'\n'],'Beispiel-'+id+'.csv',{type:'text/csv'});
}

type Props = { report: Report; previous?: Report; demo: boolean };

function MatrixPanel({ report, previous, demo }: Props) {
    const input = useRef<HTMLInputElement>(null);
    const [result, setResult] = useState<DraftMatrix>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [page, setPage] = useState(0);
    const perPage = 5;
    async function inspect(file: File, source = 'Geöffnete CSV') {
        setBusy(true);
        setError('');
        setPage(0);
        setResult(undefined);
        try {
            if (file.size > matrixLimit) throw Error('Die Matrix darf höchstens 2 MB groß sein.');
            if (!globalThis.crypto?.subtle) throw Error('Für den Dateiabgleich bitte die HTML-Datei lokal im Browser öffnen.');
            setResult({ ...await inspectMatrix(report,await file.arrayBuffer()), source });
        } catch (e) {
            setError(e instanceof Error && !(e instanceof DOMException) ? e.message : 'Datei konnte nicht gelesen werden.');
        } finally { setBusy(false); }
    }
    return <section aria-label="Rollenmatrix" className="space-y-3 text-sm wrap-anywhere">
        <p>Vergleiche die Schreibrechte je Gerät und Befehlsweg in einer redigierten CSV-Datei mit den erwarteten Rollen.</p>
        <div className="flex flex-wrap gap-2">
            {demo && <Button size="sm" disabled={busy} onClick={() => void inspect(example(report),'Beispielmatrix')}>
                <FlaskConical />Beispiel prüfen
            </Button>}
            <input ref={input} hidden type="file" accept=".csv,text/csv" aria-label="Rollenmatrix auswählen"
                onChange={event => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) void inspect(file);
                }} />
            <Button size="sm" variant={demo ? 'outline' : 'default'} disabled={busy} onClick={() => input.current?.click()}>
                <FileUp />CSV öffnen
            </Button>
            {(result || error) && <Button size="sm" variant="ghost" onClick={() => {setResult(undefined); setError('');}}>
                <RotateCcw />Leeren
            </Button>}
        </div>
        <details className="text-muted-foreground space-y-2 text-xs">
            <summary className="cursor-pointer">CSV-Format und Laufbindung</summary>
            <code className="block break-all">lauf,stand,konfiguration,geraet,weg,rolle,schreiben</code>
            <p>{report.lauf.id} · {report.lauf.stand} · {report.lauf.konfiguration}</p>
            <p>UTF-8, maximal 2 MB und 10.000 Datenzeilen. Pro Weg je eine Zeile für Beobachter und Steuerung. Schreibrecht mit „ja“ oder „nein“ angeben.</p>
            {demo && <Button size="xs" variant="outline" onClick={() => download(example(report),'Beispiel-05a.csv')}>
                <Download />Beispiel-CSV speichern
            </Button>}
        </details>
        {busy && <p role="status">Matrix wird geprüft …</p>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {result && <>
            <div className="bg-muted space-y-2 rounded-lg p-3" role="status">
                <p className="text-muted-foreground text-xs">{result.source} · {report.lauf.id} · 05a</p>
                <strong>{result.covered} von {result.count} Geräten erfasst · {result.paths} {result.paths === 1 ? 'Weg' : 'Wege'}</strong>
                <div className="flex flex-wrap gap-1">
                    <Badge variant={result.hits ? 'orange' : 'outline'}>Schreibrechte für Beobachter · {result.hits}</Badge>
                    <Badge variant={result.gaps ? 'orange' : 'outline'}>Wege zu klären · {result.gaps}</Badge>
                    <Badge variant={result.covered < result.count ? 'orange' : 'outline'}>Fehlende Geräte · {result.count-result.covered}</Badge>
                </div>
            </div>
            {result.hits > 0 && report.faelle['05a']?.status === 'E' &&
                <p className="font-medium">Möglicher Widerspruch zum bestätigten Befund. Bitte Laufbindung und Originalbelege prüfen.</p>}
            {result.proposals.length === 0 && <p>Keine Auffälligkeit in der Matrix. Vollständigkeit und wirksame Rechte bleiben fachlich zu prüfen.</p>}
            {result.proposals.slice(page*perPage,(page+1)*perPage).map((item,i) =>
                <div key={i} className="space-y-1 border-l-2 border-amber-500 pl-3">
                    <p className="text-muted-foreground text-xs">{item.lauf} · {item.fall} · {item.fundstelle}</p>
                    <p className="font-medium">{item.beobachtung}</p>
                    <p>{item.offene_frage}</p>
                </div>)}
            {result.proposals.length > perPage && <div className="flex items-center justify-between gap-2 text-xs">
                <Button size="xs" variant="outline" disabled={!page} onClick={() => setPage(page-1)}>Zurück</Button>
                {page+1} / {Math.ceil(result.proposals.length/perPage)}
                <Button size="xs" variant="outline" disabled={(page+1)*perPage >= result.proposals.length} onClick={() => setPage(page+1)}>Weiter</Button>
            </div>}
            <details className="text-muted-foreground text-xs">
                <summary className="cursor-pointer">Dokument-ID anzeigen</summary>
                <code className="block break-all pt-1">{result.document}</code>
            </details>
            <div className="flex flex-wrap gap-2">
                <DraftDialog report={report} previous={previous} matrix={result} />
                {result.proposals.length > 0 && <Button size="sm" variant="outline" onClick={() =>
                    download(new Blob([JSON.stringify(result.proposals,null,2)],{type:'application/json'}),'Pruefvorschlaege-05a.json')}>
                    <Download />Prüfvorschläge speichern ({result.proposals.length})
                </Button>}
            </div>
        </>}
        <p className="text-muted-foreground text-xs">Nur lokal. Der Bericht bleibt unverändert. Beim Schließen wird die Sichtung verworfen.</p>
    </section>;
}

export function LocalCase05a({ report, previous, demo }: Props) {
    return <Tabs defaultValue="chat" className="flex min-h-0 flex-col">
        <TabsList className="shrink-0 self-start">
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="matrix">Rollenmatrix</TabsTrigger>
        </TabsList>
        <TabsContent forceMount value="chat" className="flex min-h-0 flex-col data-[state=inactive]:hidden">
            <CaseChat id="05a" report={report} />
        </TabsContent>
        <TabsContent forceMount value="matrix" className="overflow-y-auto data-[state=inactive]:hidden">
            <MatrixPanel report={report} previous={previous} demo={demo} />
        </TabsContent>
    </Tabs>;
}
