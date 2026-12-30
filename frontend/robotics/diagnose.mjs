const probes = [
    ['Was bedeutet dieser Befund?', 'meaning'],
    ['Welche Belege brauche ich?', 'evidence'],
    ['Was ist der nächste Prüfschritt?', 'action'],
    ['Wie wirkt sich das auf die Gesamtbewertung aus?', 'impact'],
];

async function checkGuest(origin, request) {
    // Do not accept credentials, follow redirects or transmit a session.
    const url = new URL(origin);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
        !(url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === '127.0.0.1'))) return false;
    const res = await request(new URL('/api/v1/info?refresh_cookie=false',url), {
        signal:AbortSignal.timeout(4000), redirect:'error', credentials:'omit', cache:'no-store',
    });
    if (res.status !== 200) return false;
    const result = await res.json();
    return result?.status === 'success' && result?.data?.type === 'guest';
}

async function checkModel(classifyLocally, request, log) {
    const tags = await request('http://127.0.0.1:11434/api/tags',{
        signal:AbortSignal.timeout(4000), redirect:'error', credentials:'omit',
    });
    if (!tags.ok) throw Error();
    const data = await tags.json();
    if (!Array.isArray(data?.models)) throw Error();
    if (!data.models.some(m => m?.name === 'qwen3.5:9b' || m?.model === 'qwen3.5:9b')) {
        log('FEHLT · Ollama erreichbar, qwen3.5:9b fehlt. Kein Download gestartet.');
        return false;
    }
    let passed = 0;
    for (const [question, expected] of probes) {
        const start = performance.now();
        const topics = await classifyLocally(question);
        const ok = topics?.length === 1 && topics[0] === expected;
        if (ok) passed++;
        log(ok ? 'OK' : 'FEHLER', '·', expected, '·', Math.round(performance.now()-start), 'ms',
            topics ? '· '+topics.join(', ') : '· Zeitlimit, Modellfehler oder ungültiges Format');
        if (!topics) break;
    }
    log('Qwen · '+passed+'/'+probes.length+' Testfragen korrekt eingeordnet.');
    return passed === probes.length;
}

export async function diagnose(origin, classifyLocally, request = fetch, log = console.log) {
    let guest = false;
    if (origin) {
        guest = await checkGuest(origin, request).catch(() => false);
        log(guest ? 'OK · Gastantwort des Info-Endpunkts bestätigt.' : 'FEHLER · Gastantwort oder REPORT_AUTH_ORIGIN prüfen.');
    } else log('OFFEN · REPORT_AUTH_ORIGIN fehlt. Gastprüfung übersprungen.');
    log('Eine angemeldete Sitzung und deren Berichtsrechte müssen separat im Browser geprüft werden.');
    const model = await checkModel(classifyLocally, request, log).catch(() => {
        log('FEHLER · Lokale Ollama-Modellliste unter 127.0.0.1:11434 nicht abrufbar.');
        return false;
    });
    return !model || (origin && !guest) ? 1 : !origin ? 2 : 0;
}
