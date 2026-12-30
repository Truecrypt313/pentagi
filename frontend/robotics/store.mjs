// Offline publication is separate from the read-only request handler.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readReport } from '../src/robotics/report.ts';

const fields = ['id','hersteller','modell','stand','profil','umgebung','stichtag','konfiguration','vorgaenger'];
const digest = value => createHash('sha256').update(value).digest('hex');
const requireValid = condition => { if (!condition) throw Error('Ungültige Freigabedaten'); };

export function subject(issuer, id, hash) {
    requireValid(typeof issuer === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(issuer));
    requireValid(Number.isSafeInteger(id) && id > 0 && typeof hash === 'string' && /^[a-f0-9]{32}$/.test(hash));
    return digest(JSON.stringify([issuer,id,hash]));
}

// Publish only a reviewed projection of the Phase 2 archive. Never copy raw inputs.
export function fromArchive(path, id) {
    const source = new DatabaseSync(path, { readOnly: true });
    try {
        source.exec('PRAGMA trusted_schema=OFF; BEGIN');
        const row = source.prepare('SELECT eingabe,sha256,katalog,ergebnis FROM laeufe WHERE id=?').get(id);
        requireValid(row && digest(row.eingabe) === row.sha256);
        const {lauf} = JSON.parse(row.eingabe);
        requireValid(lauf.id === id);
        const cases = source.prepare('SELECT fall,status,grund FROM entscheidungen WHERE lauf=? ORDER BY fall').all(id);
        const faelle = Object.fromEntries(cases.map(c => [c.fall, {status:c.status,grund:c.grund}]));
        return readReport(JSON.stringify({
            lauf: Object.fromEntries(fields.map(k => [k,lauf[k]])),
            katalog: row.katalog, ergebnis: JSON.parse(row.ergebnis), faelle,
        }));
    } finally { source.close(); }
}

function checkStore(db) {
    // Refuse to mix a private Phase 2 archive or another application DB with the viewer.
    const extra = db.prepare(`SELECT 1 FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%'
        AND NOT (type='table' AND name IN ('reports','grants')) LIMIT 1`).get();
    requireValid(!extra);
}

function update(path, operation) {
    const db = new DatabaseSync(path);
    try {
        db.exec(`PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON;
            BEGIN IMMEDIATE;`);
        checkStore(db);
        db.exec(`CREATE TABLE IF NOT EXISTS reports (
                id TEXT PRIMARY KEY NOT NULL, snapshot TEXT NOT NULL, checksum TEXT NOT NULL
            ) STRICT;
            CREATE TABLE IF NOT EXISTS grants (
                subject TEXT NOT NULL, report TEXT NOT NULL REFERENCES reports(id),
                PRIMARY KEY (subject,report)
            ) STRICT;`);
        operation(db);
        db.exec('COMMIT');
    } finally { db.close(); }
}

export function grant(path, principal, archive, id) {
    const snapshot = JSON.stringify(fromArchive(archive,id));
    const hash = digest(snapshot);
    update(path, db => {
        db.prepare('INSERT OR IGNORE INTO reports VALUES (?,?,?)').run(id,snapshot,hash);
        requireValid(db.prepare('SELECT checksum FROM reports WHERE id=?').get(id).checksum === hash);
        db.prepare('INSERT OR IGNORE INTO grants VALUES (?,?)').run(principal,id);
    });
}

export function revoke(path, principal, id) {
    update(path, db => {
        const change = db.prepare('DELETE FROM grants WHERE subject=? AND report=?').run(principal,id);
        requireValid(change.changes === 1);
    });
}

export function openLibrary(path) {
    const db = new DatabaseSync(path, {readOnly:true});
    try {
        db.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON');
        checkStore(db);
        const select = db.prepare(`SELECT r.id, r.snapshot, r.checksum FROM grants g
            JOIN reports r ON r.id=g.report WHERE g.subject=? ORDER BY r.id`);
        return {
            close: () => db.close(),
            list(principal) {
                const rows = select.all(principal);
                const visible = new Set(rows.map(row => row.id));
                return rows.map(row => {
                    requireValid(digest(row.snapshot) === row.checksum);
                    const report = readReport(row.snapshot);
                    requireValid(row.id === report.lauf.id);
                    if (!visible.has(report.lauf.vorgaenger)) delete report.lauf.vorgaenger;
                    return report;
                });
            },
        };
    } catch (error) { db.close(); throw error; }
}
