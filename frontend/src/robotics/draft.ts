import type { Report, Status } from './report';
import type { history } from './history';
import type { inspectMatrix } from './matrix';

type Catalog = Pick<typeof import('./report'), 'labels' | 'critical' | 'title'>;
export type DraftMatrix = Awaited<ReturnType<typeof inspectMatrix>> & { source: string };
type Options = {
    details?: boolean;
    comparison?: ReturnType<typeof history>;
    matrix?: DraftMatrix;
};

// Dynamic report values only appear in HTML text nodes. No report data in CSS, URLs or attributes.
function escapeText(value: string) {
    return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
        .replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

const style = `
*{box-sizing:border-box}
body{margin:0 auto;padding:clamp(16px,4vw,36px);max-width:860px;background:white;color:#162739;
font:14px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
header,footer,.line{display:flex;align-items:baseline;justify-content:space-between;gap:6px 16px;flex-wrap:wrap}
header{border-top:4px solid #08786d;padding:12px 0;color:#00665d;font-size:12px;font-weight:700;letter-spacing:.06em}
h1{margin:6px 0 0;font-size:26px;line-height:1.2;letter-spacing:-.03em}
h2{font-size:16px;margin:20px 0 6px;break-after:avoid}
p{margin:4px 0}
small,footer,.muted{color:#4b6170;font-size:12px}
strong{font-variant-numeric:tabular-nums}
.result{font-size:17px}
.metrics{display:grid;grid-template-columns:repeat(4,1fr);margin:16px 0 8px;gap:8px}
.metrics div{border:1px solid #d6e0e5;border-radius:8px;padding:8px 12px}
.metrics strong{display:block;font-size:22px}
.E{color:#08685a}.A{color:#a32b22}.O{color:#8e5100}.NA{color:#485866}
article{border-top:1px solid #dce5eb;padding:8px 0}
article p{white-space:pre-line}
aside{margin-top:16px;background:#f2f7f8;border-left:3px solid #187569;padding:8px 14px}
aside h2{margin:0 0 4px}
code{font:12px ui-monospace,monospace}
footer{margin-top:22px;padding-top:10px;border-top:1px solid #c9d6dd}
article,aside,.metrics,footer{break-inside:avoid}
@media screen and (max-width:480px){.metrics{grid-template-columns:1fr 1fr}h1{font-size:21px}}
@media screen and (max-width:300px){body{padding:10px}.metrics div{padding:6px}.metrics small{font-size:11px}}
@page{size:A4;margin:16mm}
@media print{body{padding:0;max-width:none;font-size:10pt}h1{font-size:18pt}h2{font-size:12pt}header{padding:8px 0}}
`;

function matrixSummary(report: Report, matrix: DraftMatrix, details: boolean) {
    const { covered, count, paths, gaps, hits, proposals } = matrix;
    if (matrix.run !== report.lauf.id || !report.faelle['05a']) throw Error('Falscher Lauf für die Rollenmatrix.');
    const conflict = hits > 0 && report.faelle['05a'].status === 'E';
    const lines = proposals.slice(0,Math.min(hits,10)).map(p => escapeText(p.fundstelle)).join(', ');
    return `<aside><h2>05a · Rollenmatrix</h2>
        <p>${escapeText(matrix.source)} · ${covered} von ${count} Geräten erfasst · ${paths} Befehlswege</p>
        <p>Schreibrechte für Beobachter · <strong>${hits}</strong> &nbsp; Wege zu klären · <strong>${gaps}</strong> &nbsp; Fehlende Geräte · <strong>${count-covered}</strong></p>
        ${hits ? '<p>Fundstellen für Schreibrechte · '+lines+(hits>10?' und '+(hits-10)+' weitere':'')+'</p>' : ''}
        ${conflict ? '<strong class="A">Möglicher Widerspruch zum bestätigten Befund. Originalbelege prüfen.</strong>' : ''}
        <p class="muted">Die Sichtung der CSV-Datei ändert den Befund nicht. Wirksame Rechte und Vollständigkeit sind separat zu prüfen.</p>
        ${details ? '<code>'+escapeText(matrix.document)+'</code>' : ''}</aside>`;
}

export function buildDraft(report: Report, catalog: Catalog, options: Options = {}) {
    const { labels, critical, title } = catalog;
    const { lauf, ergebnis: score, faelle } = report;
    const { details = false, matrix, comparison } = options;
    const order: Status[] = ['A','O','NA','E'];
    const entries = Object.entries(faelle).sort(([a,x],[b,y]) =>
        order.indexOf(x.status)-order.indexOf(y.status) || Number(critical(b))-Number(critical(a)) || a.localeCompare(b));
    const rows = entries.filter(([,f]) => details || f.status !== 'E');
    const ids = (s: Status, gate: boolean) => entries.filter(([id,f]) => f.status === s && critical(id) === gate)
        .map(([id]) => escapeText(id)).join(', ');
    const blocked = ids('A',true);
    const pending = ids('O',true);
    const open = ids('O',false);
    const flag = (id: string) => critical(id) ? ' · Sperrrelevant' : '';
    const status = (s: Status) => '<strong class="'+s+'">'+escapeText(labels[s])+'</strong>';
    const metric = (s: Status, label: string) => '<div><small>'+label+'</small><strong class="'+s+'">'+score[s]+'</strong></div>';
    let changes = '';
    if (comparison && !('error' in comparison)) {
        const { previous, changes: diff } = comparison;
        if (previous.lauf.id !== lauf.vorgaenger) throw Error('Unpassender Vorgänger.');
        changes = `<h2>Nachtest · ${diff.length} von ${entries.length} Fällen mit Statuswechsel</h2>
            <p class="muted">Vorgänger ${escapeText(previous.lauf.id)} · ${escapeText(previous.ergebnis.status)}</p>
            ${diff.map(r => `<article class="line"><b>${escapeText(r.id)} · ${escapeText(title(r.id))}</b>
            <span>${status(r.before.status)} → ${status(r.after.status)}</span></article>`).join('')}`;
    }
    const show = escapeText;
    return `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Robotics Security AI · Prüfbericht</title><style>${style}</style></head><body>
<header><span>ROBOTICS SECURITY AI</span><span>${lauf.umgebung === 'Testdaten' ? 'TESTDATEN · ' : ''}ENTWURF</span></header>
<div class="line"><h1>Prüfbericht</h1><strong class="result ${!score.N ? 'NA' : score.A ? 'A' : score.O ? 'O' : 'E'}">${show(score.status)}</strong></div>
<p>Lauf ${show(lauf.id)} · ${show(lauf.profil)} · ${entries.length} Prüffälle</p>
${details ? `<p>${show(lauf.hersteller)} · ${show(lauf.modell)} · ${show(lauf.umgebung)}</p>
<p class="muted">Softwarestand ${show(lauf.stand)} · Konfiguration ${show(lauf.konfiguration)} · Stichtag ${show(lauf.stichtag)}</p>` : ''}
<div class="metrics">${metric('E','Erfüllt')}${metric('A','Abweichungen')}${metric('O','Offen')}${metric('NA','Entfällt')}</div>
<p>${score.N ? `Prüfabdeckung · ${score.E+score.A} von ${score.N} anwendbaren Fällen entschieden` : 'Prüfabdeckung nicht auswertbar. Kein Fall ist anwendbar.'}</p>
${blocked ? '<p><b>Sperrrelevante Abweichungen</b> · '+blocked+'. Diese Befunde verhindern eine positive Gesamtbewertung.</p>' : ''}
${pending ? '<p>Für eine positive Gesamtbewertung fehlen noch kritische Nachweise · '+pending+'</p>' : ''}
${open ? '<p>Unzureichende Beleglage · '+open+'</p>' : ''}
${matrix ? matrixSummary(report,matrix,details) : ''}
${changes}
<h2>${details ? 'Alle Prüffälle mit Begründungen' : 'Abweichungen, offene und ausgeschlossene Fälle'}</h2>
${rows.map(([id,f])=>`<article><div class="line"><b>${show(id)} · ${show(title(id))}<small>${flag(id)}</small></b>${status(f.status)}</div>
${details ? '<p>'+show(f.grund)+'</p>' : ''}</article>`).join('') || '<p>Alle Prüffälle sind im betrachteten Umfang erfüllt.</p>'}
<footer><span>${details?'Detailansicht':'Kurzfassung'} · Katalog 1.0</span><b>Keine Betriebsfreigabe</b></footer>
</body></html>`;
}
