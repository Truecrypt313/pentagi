import { Download, FileText } from 'lucide-react';
import { useState } from 'react';

import { AppHeaderAction } from '@/components/layouts/app/app-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { buildDraft, type DraftMatrix } from './draft';
import { history } from './history';
import * as catalog from './report';

export function download(blob: Blob, name: string) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
}

type Props = {
    report: catalog.Report;
    previous?: catalog.Report;
    matrix?: DraftMatrix;
};

function Preview({ report, previous, matrix }: Props) {
    const [details,setDetails] = useState(false);
    const [compare,setCompare] = useState(false);
    const comparison = previous && history(report,previous,false);
    const valid = comparison && !('error' in comparison);
    const html = buildDraft(report,catalog,{details,matrix,comparison:valid && compare ? comparison : undefined});
    return <DialogContent className="flex h-[92dvh] flex-col gap-3 overflow-y-auto p-4 sm:max-w-4xl sm:p-6">
        <DialogHeader className="pr-5">
            <DialogTitle>Berichtsentwurf</DialogTitle>
            <DialogDescription>Die Vorschau enthält den gesamten Lauf, unabhängig von Suchbegriff und Statusfilter.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
                <input type="checkbox" checked={details} onChange={e => setDetails(e.target.checked)} />
                Laufdaten und Begründungen
            </label>
            {valid && <label className="flex items-center gap-2">
                <input type="checkbox" checked={compare} onChange={e => setCompare(e.target.checked)} />
                Nachtest einbeziehen
            </label>}
        </div>
        <iframe className="min-h-48 w-full flex-1 rounded-lg border bg-white" title="Vorschau des Prüfberichts"
            sandbox="" referrerPolicy="no-referrer" srcDoc={html} />
        <div className="flex flex-wrap items-center gap-3">
            <p className="text-muted-foreground min-w-36 flex-1 text-xs">
                {details ? 'Freitexte und Laufdaten vor der Weitergabe auf vertrauliche Angaben prüfen.' :
                    'Die Kurzfassung enthält die Lauf-ID. Prüfe sie vor der Weitergabe.'}
                {' '}Zum Drucken die gespeicherte HTML-Datei öffnen.
            </p>
            <Button size="sm" onClick={() => download(new Blob([html],{type:'text/html;charset=utf-8'}),'Pruefbericht.html')}>
                <Download />HTML speichern
            </Button>
        </div>
    </DialogContent>;
}

export function DraftDialog(props: Props) {
    const [open,setOpen] = useState(false);
    return <>
        {props.matrix
            ? <Button size="sm" variant="outline" onClick={() => setOpen(true)}><FileText />Bericht mit Matrix</Button>
            : <AppHeaderAction label="Bericht erstellen" variant="outline" icon={<FileText />} onClick={() => setOpen(true)} />}
        <Dialog open={open} onOpenChange={setOpen}>
            {open && <Preview {...props} />}
        </Dialog>
    </>;
}
