import { ArrowDown, ArrowUp, MessagesSquare, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { useAutoScroll } from '@/hooks/use-auto-scroll';
import { isComposingKey } from '@/lib/send-key';

import { answer, classify, topics, type Topic } from './guidance';
import { critical, labels, type Report } from './report';

const questions = [
    ['meaning','Bedeutung','Was bedeutet der Befund?'],
    ['evidence','Nachweise','Welche Belege brauche ich?'],
    ['action','Nächster Schritt','Was ist der nächste Prüfschritt?'],
    ['impact','Auswirkung','Was bedeutet das für die Gesamtbewertung?'],
] as const;
type Exchange = { id: string; question: string; response: string; mode: string };

export function CaseChat({ report, id, onAccessDenied }: { report: Report; id: string; onAccessDenied?: () => void }) {
    const run = report.lauf.id;
    const finding = report.faelle[id]!;
    const [items,setItems] = useState<Exchange[]>([]);
    const [question,setQuestion] = useState('');
    const [pending,setPending] = useState(false);
    const [useModel,setUseModel] = useState(false);
    const seq = useRef(0);
    const active = useRef<AbortController | null>(null);
    const { containerRef, endRef, isScrolledToBottom, scrollToEnd } = useAutoScroll(items,id);
    useEffect(() => () => active.current?.abort(),[]);

    async function ask(raw: string, shortcut?: Topic) {
        const q = raw.trim();
        if (!q || active.current) return;
        const controller = new AbortController();
        active.current = controller;
        setPending(true);
        if (!shortcut) setQuestion('');
        let selected = [shortcut ?? classify(q)];
        let mode = 'Regelbasiert';
        try {
            if (onAccessDenied && useModel && !shortcut) {
                const response = await fetch('/robotics/explain',{
                    method:'POST', cache:'no-store', credentials:'same-origin', redirect:'error',
                    headers:{ 'Content-Type':'application/json', 'X-Robotics-Viewer':'1' },
                    body:JSON.stringify({run,id,question:q}),
                    signal:AbortSignal.any([controller.signal,AbortSignal.timeout(30000)]),
                });
                if ([401,403].includes(response.status)) {
                    if (!controller.signal.aborted) {
                        setItems([]);
                        onAccessDenied();
                    }
                    return;
                }
                if (!response.ok) throw Error();
                const data = await response.json();
                if (data.run !== run || data.id !== id || !Array.isArray(data.topics) ||
                    !data.topics.length || data.topics.length > 2 || !data.topics.every((t: Topic) => topics.includes(t))) throw Error();
                selected = data.topics;
                mode = 'Themenwahl mit Qwen';
            }
        } catch {
            if (controller.signal.aborted) return;
            mode = 'Regelbasiert · Qwen nicht verfügbar';
        } finally {
            active.current = null;
            if (!controller.signal.aborted) setPending(false);
        }
        if (controller.signal.aborted) return;
        const response = selected.map(topic => answer(id, finding.status, critical(id), topic)).join('\n\n');
        const exchange = {id:String(++seq.current),question:q,response,mode};
        setItems(old => [...old.slice(-9),exchange]);
        scrollToEnd('instant');
    }

    return <section aria-label="Fallassistent" className="flex min-h-0 flex-col gap-3 border-t pt-3">
        <div className="flex items-center gap-2">
            <MessagesSquare className="size-4 text-teal-600" />
            <strong className="text-sm">Fallassistent</strong>
            <span className="text-muted-foreground text-xs">· {id}</span>
            {items.length > 0 && <Button className="ml-auto" variant="ghost" size="xs" disabled={pending}
                onClick={() => {setItems([]);setQuestion('');}}>
                <RotateCcw />Leeren
            </Button>}
        </div>
        <div ref={containerRef} role="log" aria-label="Fragen und Antworten"
            className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain text-sm leading-5">
            {!items.length && <p className="text-muted-foreground">Wähle ein Thema oder frag mich zu diesem Prüffall.</p>}
            {items.map(item => <div key={item.id} className="flex flex-col gap-2 px-0.5">
                <p className="max-w-[94%] self-end rounded-xl rounded-br-sm bg-teal-700 px-3 py-2 text-white wrap-anywhere">{item.question}</p>
                <div className="bg-muted mr-3 rounded-xl rounded-bl-sm p-3">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1 text-xs font-semibold wrap-anywhere">
                        <span>{run}</span> · {id} · {labels[finding.status]}
                    </div>
                    <p className="whitespace-pre-line">{item.response}</p>
                    <p className="text-muted-foreground mt-2 text-xs">{item.mode}</p>
                </div>
            </div>)}
            <div ref={endRef} />
        </div>
        {!isScrolledToBottom && <Button size="xs" variant="outline" className="self-center" onClick={() => scrollToEnd()}><ArrowDown />Zur letzten Antwort</Button>}
        <div className="flex flex-wrap gap-1.5">
            {questions.map(([topic, label, full]) => <Button key={topic} size="xs" variant="outline" disabled={pending}
                onClick={() => void ask(full,topic)}>{label}</Button>)}
        </div>
        {onAccessDenied && <label className="text-muted-foreground flex items-center gap-2 text-xs">
            <input type="checkbox" checked={useModel} disabled={pending} onChange={e => setUseModel(e.target.checked)} />
            Fragetext mit lokalem Qwen einordnen · Keine vertraulichen Angaben eingeben
        </label>}
        <form onSubmit={e => {e.preventDefault(); void ask(question);}}>
            <InputGroup>
                <InputGroupInput autoComplete="off" maxLength={400} aria-label="Frage zum Prüffall"
                    placeholder={pending ? 'Frage wird eingeordnet …' : 'Frage zu '+id+' eingeben'}
                    onKeyDown={e => {if (e.key === 'Enter' && isComposingKey(e)) e.preventDefault();}}
                    value={question} onChange={e => setQuestion(e.target.value)} />
                <InputGroupAddon align="inline-end">
                    <InputGroupButton type="submit" variant="default" size="icon-xs" aria-label="Frage senden"
                        disabled={pending || !question.trim()}><ArrowUp /></InputGroupButton>
                </InputGroupAddon>
            </InputGroup>
        </form>
    </section>;
}
