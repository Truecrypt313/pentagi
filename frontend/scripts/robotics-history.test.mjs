import test from 'node:test';
import assert from 'node:assert/strict';
import { demo, readReport } from '../src/robotics/report.ts';
import { history } from '../src/robotics/history.ts';

test('retest pairs exact IDs and leaves both reports unchanged', () => {
    const current = demo(true), old = demo();
    old.faelle = Object.fromEntries(Object.entries(old.faelle).reverse());
    const snapshot = JSON.stringify([old,current]);
    const result = history(current,old,false);
    assert.deepEqual(result.changes.map(r => r.id).sort(),['01b','05a','12a']);
    assert.equal(result.rows.length,12);
    const gate = result.changes.find(r => r.id === '05a');
    assert.equal(gate.before.status,'A');
    assert.equal(gate.after.status,'E');
    assert.equal(JSON.stringify([old,current]),snapshot);
});
test('unrelated or backwards runs never form a retest', () => {
    const current = demo(true), old = demo();
    for (const change of [{vorgaenger:null},{vorgaenger:'other'}, {id:old.lauf.id},
        {hersteller:'Elsewhere'}, {modell:'Robot'}, {profil:'GESAMT-1'}, {umgebung:'Labor'},
        {stichtag:'2026-12-29T12:15:00+01:00'}, {stichtag:'2026-12-31T12:00:00'}, {stichtag:'invalid'}]) {
        assert.ok(history({...current,lauf:{...current.lauf,...change}},old,false).error);
    }
    assert.ok(history({...current,katalog:'other'},old,true).error);
    assert.ok(history(current,{...old,faelle:{}},true).error);
    old.lauf.vorgaenger = current.lauf.id;
    assert.ok(history(current,old,true).error);
});
test('local devices match in archive order, shared predecessor must be visible', () => {
    const current = demo(true), old = demo();
    for (const geraete of [null, [], ['robot1'], ['robot2','robot1','robot3'], ['robot1','robot1','robot3']])
        assert.ok(history({...current,lauf:{...current.lauf,geraete}},old,false).error);
    delete old.lauf.geraete;
    delete current.lauf.geraete;
    assert.ok(history(current,old,false).error);
    assert.equal(history(current,old,true).changes.length,3);
    assert.ok(history(current,undefined,true).error);
    delete current.lauf.vorgaenger;
    assert.ok(history(current,old,true).error);
});
test('NA and regressions are status changes, wording alone is not', () => {
    const old = demo(true), current = demo();
    old.lauf = {...demo().lauf};
    current.lauf = {...demo(true).lauf};
    current.faelle['01a'] = {status:'NA',grund:'Ausnahme'};
    current.ergebnis.N--;
    current.ergebnis.E--;
    current.ergebnis.NA++;
    current.faelle['02a'].grund = 'Neue Begründung';
    const result = history(readReport(JSON.stringify(current)),old,false);
    assert.equal(result.changes.length,4);
    assert.equal(result.changes.find(r => r.id === '01a').after.status,'NA');
    assert.equal(result.changes.find(r => r.id === '05a').after.status,'A');
    assert.equal(result.rows.find(r => r.id === '02a').changed,false);
});
