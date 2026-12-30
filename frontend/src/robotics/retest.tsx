import { ArrowRight } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { history } from './history';
import { critical, labels, title, type Report } from './report';

const colors = { E: 'green', A: 'red', O: 'orange', NA: 'outline' } as const;

export function Retest({ report, previous, shared, select }: {
    report: Report; previous?: Report; shared: boolean; select: (id: string) => void;
}) {
    const [all, setAll] = useState(false);
    const diff = history(report,previous,shared);
    if ('error' in diff) return <Card className="p-5 text-sm" role="status">{diff.error}</Card>;
    const { rows, changes } = diff;
    const visible = [...(all ? rows : changes)].sort((a,b) =>
        Number(b.changed)-Number(a.changed) || Number(critical(b.id))-Number(critical(a.id)) || a.id.localeCompare(b.id));
    return <Card className="min-w-0 gap-0 overflow-hidden text-sm">
        <div className="grid gap-3 border-b p-4 sm:grid-cols-2">
            {[diff.previous, report].map((r,i) => <div key={r.lauf.id} className="min-w-0 space-y-1 wrap-anywhere">
                <p className="text-muted-foreground text-xs">{i ? 'Nachtest' : 'Vorgänger'} · {r.lauf.id}</p>
                <p className="font-semibold">{r.ergebnis.status}</p>
                <p className="text-muted-foreground text-xs">{r.lauf.stand} · {r.lauf.stichtag}</p>
            </div>)}
        </div>
        {shared && <p className="text-muted-foreground px-4 pt-3 text-xs">Zuordnung laut Archiv. Die freigegebenen Auszüge enthalten keine Gerätelisten.</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
            <strong>{changes.length} von {rows.length} Fällen mit Statuswechsel</strong>
            <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} />Alle Fälle anzeigen
            </label>
        </div>
        {!visible.length && <p className="px-4 pb-4">Alle Status sind unverändert. Die Begründungen können abweichen.</p>}
        {visible.map(({id,before,after,changed}) => <div key={id} className="space-y-2 border-t p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="link" className="text-foreground h-auto justify-start p-0 text-left whitespace-normal"
                    onClick={() => select(id)}>{id} · {title(id)}</Button>
                <div className="flex items-center gap-2">
                    <Badge variant={colors[before.status]}>{labels[before.status]}</Badge>
                    <ArrowRight className="text-muted-foreground size-3.5" aria-label="jetzt" />
                    <Badge variant={colors[after.status]}>{labels[after.status]}</Badge>
                </div>
            </div>
            <div className="flex flex-wrap gap-2">
                {critical(id) && <Badge variant="outline">Sperrrelevant</Badge>}
                {changed && [before.status,after.status].includes('NA') && <Badge variant="blue">Anwendbarkeit geändert</Badge>}
            </div>
            <div className="grid gap-2 text-sm sm:grid-cols-2">
                {[before,after].map((f,i) => <p key={i} className="min-w-0 wrap-anywhere">
                    <span className="text-muted-foreground mr-1 text-xs">{i ? 'Jetzt' : 'Zuvor'} ·</span>{f.grund}
                </p>)}
            </div>
        </div>)}
    </Card>;
}
