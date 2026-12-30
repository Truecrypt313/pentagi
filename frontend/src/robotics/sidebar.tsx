import { Bot, FileCheck2, FlaskConical, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { createContext, useContext, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader,
    SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarSeparator, SidebarTrigger,
} from '@/components/ui/sidebar';

export const RunContext = createContext<{
    shared?: boolean; names: string[]; active: number; select: (i: number) => void; clear: () => void;
}>({ names: [], active: 0, select: () => {}, clear: () => {} });

export function MainSidebar() {
    const { names, active, select, clear, shared } = useContext(RunContext);
    const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
    const entry = (i: number) => (
        <SidebarMenuItem key={i}>
            <SidebarMenuButton isActive={active === i} onClick={() => select(i)} title={names[i]}>
                {!shared && i < 2 ? <FlaskConical /> : <FileCheck2 />}<span>{names[i]}</span>
            </SidebarMenuButton>
        </SidebarMenuItem>
    );
    return <Sidebar>
        <SidebarHeader className="flex-row items-center gap-2 p-4">
            <span className="rounded-lg bg-teal-700 p-2 text-white"><ShieldCheck className="size-5" /></span>
            <strong className="text-sm tracking-tight">Robotics Security AI</strong>
            <SidebarTrigger aria-label="Menü schließen" className="ml-auto md:hidden" />
        </SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
            <SidebarGroup>
                <SidebarGroupLabel>{shared ? 'Für mich freigegeben' : 'Lokale Berichte'}</SidebarGroupLabel>
                {!shared && names.length === 2 ? <p className="text-muted-foreground px-2 py-1 text-xs">Noch keine Datei geöffnet.</p> :
                    <SidebarMenu>{names.map((_, i) => (shared || i >= 2) && entry(i))}</SidebarMenu>}
            </SidebarGroup>
            {!shared && <SidebarGroup>
                <SidebarGroupLabel>Beispieldaten</SidebarGroupLabel>
                <SidebarMenu>{entry(0)}{entry(1)}</SidebarMenu>
            </SidebarGroup>}
        </SidebarContent>
        <SidebarFooter className="gap-2 p-3">
            {!shared && names.length > 2 && <Button onClick={clear} variant="outline" size="sm"><Trash2 />Berichte schließen</Button>}
            <Button className="justify-start" size="sm" variant="ghost" onClick={() => {
                document.documentElement.classList.toggle('dark', !dark);
                setDark(!dark);
            }}>{dark ? <Sun /> : <Moon />}{dark ? 'Heller Modus' : 'Dunkler Modus'}</Button>
            <div className="text-muted-foreground flex items-center gap-2 px-2 text-xs"><Bot className="size-4" /> {shared ? 'Nur Leserechte' : 'Lokale Auswertung'}</div>
        </SidebarFooter>
    </Sidebar>;
}
