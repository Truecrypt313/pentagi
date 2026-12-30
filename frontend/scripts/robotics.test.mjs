import test from 'node:test';
import assert from 'node:assert/strict';
import { demo, readReport } from '../src/robotics/report.ts';

const parse = x => readReport(JSON.stringify(x));
test('both synthetic runs are consistent', () => {
    for (const flag of [false,true]) assert.deepEqual(parse(demo(flag)),demo(flag));
});
test('rejects missing evidence rows and unknown profiles', () => {
    const data = demo();
    delete data.faelle['05a'];
    assert.throws(() => parse(data));
    assert.throws(() => parse({ ...data, lauf: { ...data.lauf, profil: 'Other' } }));
    assert.throws(() => parse({ lauf: {}, befunde: {} }));
});
test('rejects manipulated status, unknown code, catalog or count', () => {
    const data = demo();
    assert.throws(() => parse({ ...data, katalog:'other' }));
    assert.throws(() => parse({ ...data, ergebnis: {...data.ergebnis, E:12} }));
    assert.throws(() => parse({ ...data, ergebnis: {...data.ergebnis, status:'Im Umfang erfüllt'} }));
    data.faelle['05a'].status='constructor';
    assert.throws(() => parse(data));
});
test('60 cases and NA denominator', () => {
    const data = demo();
    data.lauf.profil = 'GESAMT-1';
    for (let i=1;i<=15;i++) for (const suffix of 'abcd')
        data.faelle[String(i).padStart(2,'0')+suffix] = {status:'NA',grund:'Fixture'};
    data.ergebnis = {E:0,A:0,NA:60,O:0,N:0,status:'Kein anwendbarer Fall'};
    assert.deepEqual(parse(data),data);
});
