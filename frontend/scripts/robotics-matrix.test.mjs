import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { demo } from '../src/robotics/report.ts';
import { inspectMatrix, matrixLimit } from '../src/robotics/matrix.ts';

const header = 'lauf,stand,konfiguration,geraet,weg,rolle,schreiben';
const row = (device,role,right,way='Weg') =>
    ['DEMO-01','Teststand 1','K1',device,way,role,right].join(',');
const rows = ['robot1','robot2','robot3'].flatMap(device =>
    [row(device,'Beobachter',device==='robot2'?'ja':'nein'),row(device,'Steuerung','ja')]);
const csv = [header,...rows].join('\n');
const check = (text,report=demo()) => inspectMatrix(report,new TextEncoder().encode(text).buffer);

test('05a identifies the exact document and line without modifying the report', async () => {
    const report = demo();
    const before = JSON.stringify(report);
    const result = await check(csv,report);
    assert.deepEqual([result.count,result.covered,result.paths,result.hits,result.gaps],[3,3,3,1,0]);
    assert.equal(result.document,'sha256:'+createHash('sha256').update(csv).digest('hex'));
    assert.equal(result.proposals.length,1);
    const item = result.proposals[0];
    assert.deepEqual(Object.keys(item).sort(),['beobachtung','dokument','fall','fundstelle','lauf','offene_frage']);
    assert.equal(item.fall,'05a');
    assert.equal(item.lauf,'DEMO-01');
    assert.equal(item.dokument,result.document);
    assert.equal(item.fundstelle,'Zeile 4');
    assert.match(item.beobachtung,/robot2/);
    assert.equal(JSON.stringify(report),before);
});
test('missing devices, missing role and observer write are separate notes', async () => {
    const result = await check([header,...rows.slice(0,3)].join('\n'));
    assert.deepEqual([result.covered,result.hits,result.gaps,result.proposals.length],[2,1,1,3]);
    assert.match(result.proposals[1].beobachtung,/Steuerung fehlt/);
    assert.match(result.proposals[2].beobachtung,/robot3/);
    assert.equal((await check(header)).covered,0);
});
test('routes are distinct, missing or non-writing controls require review', async () => {
    const result = await check(csv+'\n'+row('robot1','Steuerung','nein','Weg 2'));
    assert.equal(result.paths,4);
    assert.equal(result.gaps,1);
    assert.match(result.proposals[1].beobachtung,/Beobachter fehlt.*ohne Schreibrecht/);
    const other = await check(csv.replace('Steuerung,ja','Steuerung,nein'));
    assert.equal(other.proposals[1].fundstelle,'Zeilen 2, 3');
});
test('clean matrix produces no decision, BOM, quoted commas and escaped quotes work', async () => {
    const text = '\uFEFF'+csv.replaceAll('Weg','"Weg, ""A"""').replace('Beobachter,ja','Beobachter,nein').replaceAll('\n','\r\n')+'\r\n';
    const result = await check(text);
    assert.equal(result.paths,3);
    assert.deepEqual(result.proposals,[]);
    assert.equal(result.document,'sha256:'+createHash('sha256').update(text).digest('hex'));
});
test('rejects wrong binding, extra device, duplicates and invalid role values', async () => {
    for (const key of ['DEMO-01','Teststand 1','K1','robot2','Steuerung','ja'])
        await assert.rejects(check(csv.replace(key,'other')),/Zeile/);
    await assert.rejects(check(csv+'\n'+rows[0]),/Doppelte/);
    for (const geraete of [null,[],['robot1','robot1'],[' '],[{}]]) {
        const report=demo();
        report.lauf.geraete=geraete;
        await assert.rejects(check(csv,report),/Geräteliste/);
    }
});
test('malformed CSV and oversized input never yield a partial result', async () => {
    for (const text of ['',csv+'\n\n',csv+',',csv+'\n,,',csv.replace('stand','Stand'),
        csv.replace('Weg','"Weg'),csv.replace('Weg','"Weg"x'),csv.replace('Weg','Weg\t'),
        csv.replace('Weg','x'.repeat(501)),csv.replace('Weg','A\u202EB')])
        await assert.rejects(check(text));
    await assert.rejects(inspectMatrix(demo(),new Uint8Array([0xff]).buffer),/UTF-8/);
    await assert.rejects(inspectMatrix(demo(),new ArrayBuffer(matrixLimit+1)),/2 MB/);
    await assert.rejects(check(header+'\n'+(rows[0]+'\n').repeat(10001)),/10.000/);
});
