import { grant, revoke, subject } from './store.mjs';

process.umask(0o077);
const [action, report, ...rest] = process.argv.slice(2);
const {REPORT_DB, REPORT_ISSUER, REPORT_USER_ID, REPORT_USER_HASH, PHASE2_DB} = process.env;
if (!REPORT_DB || !report || rest.length || !['grant','revoke'].includes(action)) {
    throw Error('Aufruf: node robotics/access.mjs grant|revoke LAUF-ID');
}
const principal = subject(REPORT_ISSUER,Number(REPORT_USER_ID),REPORT_USER_HASH);
if (action === 'grant') {
    if (!PHASE2_DB) throw Error('PHASE2_DB fehlt');
    grant(REPORT_DB,principal,PHASE2_DB,report);
} else {
    revoke(REPORT_DB,principal,report);
}
console.log(action === 'grant' ? 'Freigabe gespeichert.' : 'Freigabe entfernt.');
