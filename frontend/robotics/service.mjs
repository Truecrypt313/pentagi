import { createServer } from 'node:http';
import { createAssistant } from './assistant.mjs';
import { subject } from './store.mjs';

export function identity(data, issuer) {
    const u = data?.user;
    const expires = typeof data?.expires_at === 'string' ? Date.parse(data.expires_at) : NaN;
    if (data?.type !== 'user' || u?.status !== 'active' || !['local','oauth'].includes(u.type) ||
        u.password_change_required !== false || !(expires > Date.now())) return null;
    return { principal: subject(issuer,u.id,u.hash), expires };
}

// No arbitrary proxying. Only validate the named session at the configured authority.
export function sessionCheck(origin, issuer, cookieName = 'auth') {
    const base = new URL(origin);
    if (!['https:','http:'].includes(base.protocol) || base.username || base.password ||
        base.pathname !== '/' || base.search || base.hash ||
        (base.protocol === 'http:' && base.hostname !== '127.0.0.1') ||
        !/^[A-Za-z0-9_.-]+$/.test(cookieName)) throw Error('Ungültige Auth-Konfiguration');
    const info = new URL('/api/v1/info?refresh_cookie=false',base);
    return async header => {
        const matches = (header ?? '').split(';').map(c => c.trim()).filter(c => c.startsWith(cookieName+'='));
        if (matches.length !== 1 || matches[0] === cookieName+'=') return null;
        const response = await fetch(info, {
            method:'GET', redirect:'error', signal:AbortSignal.timeout(4000),
            headers:{cookie:matches[0],accept:'application/json'}, cache:'no-store',
        });
        if (response.status === 401 || response.status === 403) return null;
        if (!response.ok) throw Error('Sitzungsdienst nicht erreichbar');
        const json = await response.json();
        if (json?.status !== 'success') return null;
        return identity(json.data,issuer);
    };
}

export function createViewer(library, check, assets, classify = null) {
    const assistant = classify ? createAssistant(library, check, classify) : null;
    return createServer(async (req,res) => {
        res.setHeader('Cache-Control','private, no-store');
        res.setHeader('X-Content-Type-Options','nosniff');
        res.setHeader('Referrer-Policy','no-referrer');
        res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
        res.setHeader('Cross-Origin-Resource-Policy','same-origin');
        const send = (code, body='', type='text/plain; charset=utf-8') => {
            res.writeHead(code,{'Content-Type':type});
            res.end(body);
        };
        const query = assistant && req.url === '/robotics/explain';
        if (req.method !== (query ? 'POST' : 'GET')) return send(405);
        const asset = assets.get(req.url);
        if (asset) return send(200,asset.content,asset.type);
        if (!query && req.url !== '/robotics/reports') return send(404);
        if (req.headers['x-robotics-viewer'] !== '1' ||
            (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return send(403);
        if (req.headers.authorization) return send(403);
        try {
            const session = await check(req.headers.cookie);
            if (!session) return send(401);
            if (query) return await assistant(req,session,send);
            const reports = library.list(session.principal);
            if (session.expires <= Date.now()) return send(401);
            return send(200,JSON.stringify({ reports, assistant:!!assistant, expires:session.expires }),'application/json; charset=utf-8');
        } catch { return send(503); }
    });
}
