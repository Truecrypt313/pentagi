import { CheckCircle2, CircleDashed, FileUp, LayoutDashboard, RefreshCw, Search, ShieldAlert, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AppHeader, AppHeaderAction, AppHeaderActions, AppHeaderContent, AppHeaderTitle } from '@/components/layouts/app/app-header';
import MainLayout from '@/components/layouts/main/main-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

import { CaseChat } from './case-chat';
import { DraftDialog } from './draft-dialog';
import { LocalCase05a } from './matrix-panel';
import { critical, demo, labels, readReport, type Report, type Status, title } from './report';
import { Retest } from './retest';
import { RunContext } from './sidebar';
import { useSharedReports } from './use-shared-reports';

const colors = { E: 'green', A: 'red', O: 'orange', NA: 'outline' } as const;
const order = ['A','O','E','NA'] as const;
const icons = { E: CheckCircle2, A: ShieldAlert, O: CircleDashed, NA: TriangleAlert };
const examples = [demo(), demo(true)];
const shared = ['http:', 'https:'].includes(location.protocol) && location.pathname === '/robotics/';

function Dashboard({ report, previous, onAccessDenied }: { report: Report; previous?: Report; onAccessDenied?: () => void }) {
    const [tab, setTab] = useState('overview');
    const [filter, setFilter] = useState<Status | ''>('');
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState('');
    const { lauf, ergebnis: s, faelle } = report;
    const finding = faelle[selected];
    const visible = Object.entries(faelle).filter(([id, f]) =>
        (!filter || f.status === filter) && [id, title(id), labels[f.status], f.grund].some(
            value => value.toLowerCase().includes(query.trim().toLowerCase())))
        .sort(([a,x],[b,y]) => order.indexOf(x.status)-order.indexOf(y.status) || a.localeCompare(b));
    const total = Object.keys(faelle).length;
    return <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
                <div className="text-muted-foreground mb-2 flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant={lauf.umgebung === 'Testdaten' ? 'purple' : 'blue'}>{lauf.umgebung}</Badge>
                    <span className="break-all">{lauf.id}</span><span>·</span>{lauf.profil}
                </div>
                <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{lauf.modell}</h1>
            </div>
            <Badge className="px-3 py-1 text-sm" variant={s.status === 'Gesperrt' ? 'red' : s.status === 'Im Umfang erfüllt' ? 'green' : 'orange'}>{s.status}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(['E','A','O','NA'] as const).map(code => {
                const Icon = icons[code];
                return <Card key={code} className="p-4">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-muted-foreground text-xs md:text-sm">{labels[code]}</span>
                        <Icon className={cn('size-4', {E:'text-emerald-600', A:'text-rose-500', O:'text-amber-500', NA:'text-muted-foreground'}[code])} />
                    </div>
                    <div className="mt-2 text-3xl font-semibold tabular-nums">{s[code]}</div>
                </Card>;
            })}
        </div>
        <div>
            <div className="mb-2 flex justify-between gap-3 text-sm">
                <span>Prüfabdeckung</span>
                <span className="font-medium tabular-nums">{s.N ? (s.E+s.A)+' von '+s.N+' anwendbaren Fällen' : 'Nicht auswertbar'}</span>
            </div>
            <div className="bg-muted flex h-2 gap-px overflow-hidden rounded-full" aria-hidden="true">
                {(['E','A','O'] as const).map(k => s[k] > 0 && <div key={k} style={{flex:s[k]}} className={{E:'bg-teal-600',A:'bg-rose-500',O:'bg-amber-400'}[k]} />)}
            </div>
        </div>
        <Tabs value={tab === 'retest' && !lauf.vorgaenger ? 'overview' : tab} onValueChange={setTab}>
            <TabsList className="max-w-full [&>button]:max-sm:px-2 [&>button]:max-sm:text-xs">
                <TabsTrigger value="overview">Prüffälle ({total})</TabsTrigger>
                <TabsTrigger value="details">Laufdaten</TabsTrigger>
                {lauf.vorgaenger && <TabsTrigger value="retest">Nachtest</TabsTrigger>}
            </TabsList>
            {lauf.vorgaenger && <TabsContent value="retest">
                <Retest report={report} previous={previous} shared={shared} select={setSelected} />
            </TabsContent>}
            <TabsContent value="overview">
                <Card className="overflow-hidden">
                    <div className="flex flex-wrap items-center gap-2 border-b p-3">
                        <div className="relative min-w-36 flex-1">
                            <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
                            <Input className="pl-9" aria-label="Prüffälle suchen" placeholder="ID oder Prüffall" value={query} onChange={e => setQuery(e.target.value)} />
                        </div>
                        <select aria-label="Status" className="bg-background h-9 rounded-md border px-2 text-sm" value={filter}
                            onChange={e => setFilter(e.target.value as Status | '')}>
                            <option value="">Alle Status</option>
                            {order.map(k => <option key={k} value={k}>{labels[k]}</option>)}
                        </select>
                    </div>
                    <Table aria-label="Prüffälle">
                        <TableHeader><TableRow><TableHead>Prüffall</TableHead><TableHead>Status</TableHead>
                            <TableHead className="hidden lg:table-cell">Begründung</TableHead></TableRow></TableHeader>
                        <TableBody>{visible.map(([id,f]) => <TableRow key={id}>
                            <TableCell className="max-w-72 py-2">
                                <Button variant="link" className="text-foreground h-auto max-w-full justify-start px-0 text-left whitespace-normal" onClick={() => setSelected(id)}>
                                    <span className="text-muted-foreground font-mono text-xs">{id}</span>{title(id)}
                                </Button>
                            </TableCell>
                            <TableCell className="py-2"><Badge variant={colors[f.status]}>{labels[f.status]}</Badge></TableCell>
                            <TableCell className="text-muted-foreground hidden max-w-64 truncate py-2 lg:table-cell">{f.grund}</TableCell>
                        </TableRow>)}</TableBody>
                    </Table>
                    {!visible.length && <p className="text-muted-foreground p-6 text-center text-sm">Keine passenden Prüffälle.</p>}
                </Card>
            </TabsContent>
            <TabsContent value="details">
                <Card className="grid gap-3 p-5 text-sm">
                    {lauf.vorgaenger && <div className="grid gap-1 sm:grid-cols-[150px_1fr]">
                        <span className="text-muted-foreground">Vorgängerlauf</span>
                        <span className="wrap-anywhere">{lauf.vorgaenger}</span>
                    </div>}
                    {(['hersteller','stand','konfiguration','stichtag','profil'] as const).map((k,i) =>
                        <div className="grid gap-1 sm:grid-cols-[150px_1fr]" key={k}>
                            <span className="text-muted-foreground">{['Hersteller','Softwarestand','Konfiguration','Stichtag','Prüfprofil'][i]}</span>
                            <span className="wrap-anywhere">{lauf[k]}</span>
                        </div>)}
                </Card>
            </TabsContent>
        </Tabs>
        <p className="text-muted-foreground text-xs">{shared ? 'Freigaben werden alle 30 Sekunden geprüft.' : 'Geöffnete Berichte werden beim Neuladen verworfen.'} Keine Betriebsfreigabe.</p>
        <Dialog open={!!finding} onOpenChange={open => { if (!open) setSelected(''); }}>
            {finding && <DialogContent className="flex max-h-[92dvh] flex-col overflow-y-auto p-4 sm:max-w-xl sm:p-6">
                <DialogHeader>
                    <DialogTitle>{selected} · {title(selected)}</DialogTitle>
                    <DialogDescription>{labels[finding.status]} · {critical(selected) ? 'Sperrrelevanter Prüffall' : 'Regulärer Prüffall'}</DialogDescription>
                </DialogHeader>
                <p className="max-h-[18dvh] shrink-0 overflow-y-auto text-sm leading-6 wrap-anywhere">{finding.grund}</p>
                {!shared && selected === '05a'
                    ? <LocalCase05a report={report} previous={previous} demo={examples.includes(report)} />
                    : <CaseChat key={selected} id={selected} report={report} onAccessDenied={onAccessDenied} />}
            </DialogContent>}
        </Dialog>
    </div>;
}

function SharedReports() {
    const { reports, message, refresh, loading, assistant } = useSharedReports();
    const [chosen, setChosen] = useState('');
    const names = reports.map(r => r.lauf.id);
    const active = Math.max(0, names.indexOf(chosen));
    const current = reports[active];
    return <RunContext.Provider value={{ names, active, shared: true, select: i => setChosen(names[i] ?? ''), clear: () => {} }}>
        <MemoryRouter><Routes><Route element={<MainLayout />}><Route index element={<>
            <AppHeader>
                <AppHeaderContent><AppHeaderTitle icon={<LayoutDashboard className="size-4" />}>Freigegebene Berichte</AppHeaderTitle></AppHeaderContent>
                <AppHeaderActions>
                    <AppHeaderAction label="Neu laden" icon={<RefreshCw />} loading={loading} onClick={refresh} />
                </AppHeaderActions>
            </AppHeader>
            {current ? <Dashboard key={current.lauf.id} report={current} previous={reports.find(r => r.lauf.id === current.lauf.vorgaenger)} onAccessDenied={assistant ? refresh : undefined} /> :
                <Card className="m-5 flex flex-col items-start gap-4 p-6">
                    <Badge variant="blue">Nur Leserechte</Badge>
                    <p role="status">{message}</p>
                    {!loading && <Button variant="outline" onClick={refresh}>Erneut prüfen</Button>}
                </Card>}
        </>} /></Route></Routes></MemoryRouter>
    </RunContext.Provider>;
}

export default function App() {
    return shared ? <SharedReports /> : <LocalReports />;
}

function LocalReports() {
    const [runs,setRuns] = useState(examples);
    const [active,setActive] = useState(0);
    const [error,setError] = useState('');
    const [loading,setLoading] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const previous = runs.find((r,i) => (i < examples.length) === (active < examples.length) && r.lauf.id === runs[active]?.lauf.vorgaenger);
    const names = ['Erstprüfung','Nachprüfung',...runs.slice(2).map(r => r.lauf.id)];
    const select = (i: number) => { setActive(i); setError(''); };
    async function openFile(file: File) {
        setLoading(true);
        try {
            if (file.size > 2_000_000) throw Error('Datei größer als 2 MB.');
            const report = readReport(await file.text());
            if (runs.some(r => r.lauf.id === report.lauf.id)) throw Error('Lauf-ID bereits geöffnet.');
            setRuns([...runs,report]);
            select(runs.length);
        } catch (e) {
            setError(e instanceof Error && !(e instanceof SyntaxError) ? e.message : 'Ungültige JSON-Datei.');
        } finally { setLoading(false); }
    }
    return <RunContext.Provider value={{ names, active, select, clear: () => { if (!loading) { setRuns(examples); select(0); } } }}>
        <MemoryRouter><Routes><Route element={<MainLayout />}><Route index element={<>
            <AppHeader>
                <AppHeaderContent><AppHeaderTitle icon={<LayoutDashboard className="size-4" />}>Prüfberichte</AppHeaderTitle></AppHeaderContent>
                <AppHeaderActions>
                    <input type="file" accept=".json,application/json" hidden ref={input} onChange={event => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) void openFile(file);
                    }} />
                    <DraftDialog key={active} report={runs[active]!} previous={previous} />
                    <AppHeaderAction label="Bericht öffnen" icon={<FileUp />} loading={loading} onClick={() => input.current?.click()} />
                </AppHeaderActions>
            </AppHeader>
            {error && <p role="alert" className="border-b bg-red-500/10 px-4 py-3 text-sm">{error}</p>}
            <Dashboard key={active} report={runs[active]!} previous={previous} />
        </>} /></Route></Routes></MemoryRouter>
    </RunContext.Provider>;
}
