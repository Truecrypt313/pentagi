import test from 'node:test';
import assert from 'node:assert/strict';
import * as catalog from '../src/robotics/report.ts';
import { history } from '../src/robotics/history.ts';
import { inspectMatrix } from '../src/robotics/matrix.ts';
import { buildDraft } from '../src/robotics/draft.ts';

const { demo, readReport } = catalog;
const draft = (report,options) => buildDraft(report,catalog,options);

test('summary includes the entire run, critical and open IDs without free text', () => {
    const report = demo();
    report.lauf.hersteller = 'private-vendor';
    report.lauf.konfiguration = 'private-configuration';
    const before = JSON.stringify(report);
    const html = draft(report);
    assert.match(html,/10 von 12 anwendbaren Fällen entschieden/);
    assert.match(html,/Sperrrelevante Abweichungen<\/b> · 05a/);
    assert.match(html,/Unzureichende Beleglage · 01b, 12a/);
    assert.equal(html.match(/<article>/g).length,3);
    assert.doesNotMatch(html,/robot2|private-|Synthetischer Positivfall/);
    assert.match(html,/TESTDATEN/);
    assert.equal(draft(report),html);
    assert.equal(JSON.stringify(report),before);
});

test('details render imported markup literally and exclude private root fields', () => {
    const report = demo();
    report.lauf.id = 'A&B</title><script>1</script>';
    report.faelle['05a'].grund = '<img src="bad">\nZeile 2';
    report.lauf.geraete = ['PRIVATE'];
    report.lauf.secret = 'PRIVATE';
    report.faelle['05a'].metadata = 'PRIVATE';
    const html = draft(readReport(JSON.stringify(report)),{details:true});
    assert.equal(html.match(/<article>/g).length,12);
    assert.match(html,/A&amp;B&lt;\/title&gt;/);
    assert.match(html,/&lt;img src=&quot;bad&quot;&gt;/);
    assert.doesNotMatch(html,/PRIVATE|<(script|img|iframe|form|link)\b/i);
    assert.match(html,/default-src 'none'/);
});

test('retest uses validated status changes only, never predecessor notes', () => {
    const old = demo(), now = demo(true);
    old.faelle['05a'].grund = 'PRIVATE';
    assert.doesNotMatch(draft(now),/DEMO-01/);
    const html = draft(now,{details:true,comparison:history(now,old,false)});
    assert.match(html,/3 von 12 Fällen mit Statuswechsel/);
    assert.match(html,/Vorgänger DEMO-01/);
    assert.doesNotMatch(html,/PRIVATE/);
    old.lauf.geraete.reverse();
    assert.doesNotMatch(draft(now,{comparison:history(now,old,false)}),/DEMO-01/);
});

test('all 60 excluded cases have no denominator or false positive statement', () => {
    const report = demo();
    report.lauf.profil = 'GESAMT-1';
    for (let i=1;i<=15;i++) for (const suffix of 'abcd')
        report.faelle[String(i).padStart(2,'0')+suffix] = {status:'NA',grund:'Ausnahme'};
    report.ergebnis = {E:0,A:0,NA:60,O:0,N:0,status:'Kein anwendbarer Fall'};
    const html=draft(readReport(JSON.stringify(report)));
    assert.equal(html.match(/<article>/g).length,60);
    assert.match(html,/Prüfabdeckung nicht auswertbar/);
    assert.doesNotMatch(html,/NaN|Infinity|Umfang erfüllt/);
});

test('open gate is separate from documented deviation', () => {
    const report = demo();
    report.faelle['05a'] = {status:'O',grund:'Beleg fehlt'};
    report.ergebnis = {E:9,A:0,O:3,NA:0,N:12,status:'Kritischer Nachweis offen'};
    const html = draft(readReport(JSON.stringify(report)));
    assert.match(html,/kritische Nachweise · 05a/);
    assert.doesNotMatch(html,/Sperrrelevante Abweichungen/);
});

test('matrix overview stays scoped to its run and includes no raw evidence', async () => {
    const report = demo(true);
    const text = 'lauf,stand,konfiguration,geraet,weg,rolle,schreiben\nDEMO-02,Teststand 2,K2,robot1,PRIVATE,Beobachter,ja';
    const matrix = {...await inspectMatrix(report,new TextEncoder().encode(text).buffer),source:'Geöffnete CSV'};
    const html = draft(report,{matrix});
    assert.match(html,/Zeile 2/);
    assert.match(html,/Möglicher Widerspruch/);
    assert.match(html,/Im Umfang erfüllt/);
    assert.doesNotMatch(html,/PRIVATE|robot1|sha256:/);
    assert.ok(draft(report,{matrix,details:true}).includes(matrix.document));
    assert.throws(()=>draft(demo(),{matrix}),/Falscher Lauf/);
});
