import { readFileSync } from 'node:fs';
import { classifyLocally } from './assistant.mjs';
import { openLibrary } from './store.mjs';
import { createViewer, sessionCheck } from './service.mjs';

const {REPORT_DB, REPORT_ISSUER, REPORT_AUTH_ORIGIN, REPORT_COOKIE, REPORT_PORT = '8765'} = process.env;
if (!REPORT_DB || !REPORT_ISSUER || !REPORT_AUTH_ORIGIN) throw Error('Berichtskonfiguration fehlt');
const dir = new URL('../dist-robotics/',import.meta.url);
const html = readFileSync(new URL('index.html',dir),'utf8');
const assets = new Map([['/robotics/',{content:html,type:'text/html; charset=utf-8'}]]);
for (const [,file,ext] of html.matchAll(/(?:src|href)="\.\/(assets\/[a-zA-Z0-9_-]+\.(js|css))"/g)) {
    assets.set('/robotics/'+file, {content:readFileSync(new URL(file,dir)),
        type:ext === 'css' ? 'text/css' : 'text/javascript'});
}
if (assets.size < 3) throw Error('Statische Dateien fehlen');
const check = sessionCheck(REPORT_AUTH_ORIGIN,REPORT_ISSUER,REPORT_COOKIE);
const library = openLibrary(REPORT_DB);
const server = createViewer(library,check,assets,process.env.REPORT_QWEN === '1' ? classifyLocally : null);
server.on('close',library.close);
server.listen(Number(REPORT_PORT),'127.0.0.1',() => console.log('Berichtsdienst auf Loopback bereit.'));
