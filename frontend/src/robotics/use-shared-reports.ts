import { useCallback, useEffect, useRef, useState } from 'react';

import { readReport, type Report } from './report';

export function useSharedReports() {
    const [assistant, setAssistant] = useState(false);
    const [reports, setReports] = useState<Report[]>([]);
    const [message, setMessage] = useState('Freigaben werden geladen …');
    const [loading, setLoading] = useState(false);
    const [revision, setRevision] = useState(0);
    const refresh = useCallback(() => setRevision(n => n + 1), []);
    const request = useRef<AbortController | null>(null);

    useEffect(() => {
        let expiry: number | undefined;
        function forget() {
            request.current?.abort();
            window.clearTimeout(expiry);
            setAssistant(false);
            setReports([]);
            setMessage('Sitzung erneut prüfen.');
            setLoading(false);
        }
        async function reload() {
            if (document.hidden) return;
            request.current?.abort();
            const controller = new AbortController();
            request.current = controller;
            setLoading(true);
            const timeout = window.setTimeout(() => controller.abort(), 8000);
            try {
                const response = await fetch('/robotics/reports', {
                    headers: { 'X-Robotics-Viewer': '1' }, credentials: 'same-origin',
                    cache: 'no-store', redirect: 'error', signal: controller.signal,
                });
                if (request.current !== controller || controller.signal.aborted) return;
                if (response.status === 401) {
                    forget();
                    setMessage('Keine gültige Sitzung. Bitte zuerst im bestehenden Konto anmelden.');
                    return;
                }
                if (!response.ok) throw Error();
                const data = await response.json();
                if (request.current !== controller || controller.signal.aborted) return;
                if (!Array.isArray(data.reports) || !Number.isFinite(data.expires) || data.expires <= Date.now()) throw Error();
                const next = data.reports.map((r: unknown) => readReport(JSON.stringify(r)));
                window.clearTimeout(expiry);
                expiry = window.setTimeout(forget, Math.min(2147483647, data.expires - Date.now()));
                setAssistant(data.assistant === true);
                setReports(next);
                setMessage(next.length ? '' : 'Für dieses Konto liegen keine freigegebenen Berichte vor.');
            } catch {
                if (request.current === controller) {
                    forget();
                    setMessage('Freigaben konnten nicht geprüft werden. Keine Berichte sichtbar.');
                }
            } finally {
                window.clearTimeout(timeout);
                if (request.current === controller) setLoading(false);
            }
        }
        function hide() {
            request.current?.abort();
            request.current = null;
            forget();
        }
        function onVisibility() {
            if (document.hidden) hide();
            else void reload();
        }
        hide();
        void reload();
        const interval = window.setInterval(reload, 30000);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', hide);
        return () => {
            hide();
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', hide);
        };
    }, [revision]);

    return { reports, message, loading, refresh, assistant };
}
