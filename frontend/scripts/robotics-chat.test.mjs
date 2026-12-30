import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { demo, critical } from '../src/robotics/report.ts';
import { answer, classify, topics } from '../src/robotics/guidance.ts';
import { parseTopics } from '../robotics/assistant.mjs';
import { createViewer } from '../robotics/service.mjs';

test('guidance covers all 60 cases and four states', () => {
    const evidence = new Set();
    for (let i=1;i<=15;i++) for (const suffix of 'abcd') {
        const id=String(i).padStart(2,'0')+suffix;
        evidence.add(answer(id,'O',critical(id),'evidence'));
        for (const code of ['O','E','A','NA']) for (const topic of topics)
            assert.ok(answer(id,code,critical(id),topic).length>20);
    }
    assert.equal(evidence.size,60);
    assert.match(answer('05a','A',true,'impact'),/sperrt/);
    assert.doesNotMatch(answer('05a','E',true,'action'),/korrigieren/);
    assert.match(answer('05a','O',true,'impact'),/keine Abweichung/);
    assert.match(answer('12a','O',false,'impact'),/Prüfabdeckung/);
    assert.match(answer('12a','NA',false,'action'),/Ausnahme/);
    assert.throws(()=>answer('99x','O',false,'action'));
});
test('offline topics and strict model response', () => {
    for (const [q,t] of [['Was bedeutet das?','meaning'],['Welche Belege fehlen?','evidence'],
        ['Was tun?','action'],['Warum gesperrt?','impact'],['Wetter','other']])
        assert.equal(classify(q),t);
    assert.deepEqual(parseTopics({topics:['action','evidence']}),['action','evidence']);
    for (const bad of [null,{}, {topics:[]},{topics:['other','action']},{topics:['action','action']},
        {topics:['meaning'],status:'E'}, {topics:['unknown']}, {topics:['meaning','evidence','action']}])
        assert.equal(parseTopics(bad),null);
});
const query = {run:'DEMO-01',id:'05a',question:'Was tun?'};
async function setup(t, classify) {
    const ctx = {reports:[demo()], who:'A'};
    const session = () => ctx.who ? {principal:ctx.who,expires:Date.now()+60000} : null;
    const library = {list:key=>key==='A' ? ctx.reports : []};
    const server = createViewer(library,session,new Map(),classify);
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    t.after(()=>{server.closeAllConnections();server.close();});
    const url='http://127.0.0.1:'+server.address().port+'/robotics/explain';
    ctx.ask = (body=query,headers={})=>fetch(url,{method:'POST',
        headers:{'X-Robotics-Viewer':'1','Content-Type':'application/json',...headers},body:JSON.stringify(body)});
    return ctx;
}
test('disabled by default', async t=>{
    const ctx=await setup(t,undefined);
    assert.equal((await ctx.ask()).status,405);
});
test('only question is forwarded, response cannot change report',async t=>{
    const sent=[];
    const ctx=await setup(t,async (...args)=>{sent.push(args);return ['action','impact'];});
    const before=JSON.stringify(ctx.reports);
    const res=await ctx.ask();
    assert.deepEqual(await res.json(),{run:query.run,id:'05a',topics:['action','impact']});
    assert.deepEqual(sent,[[query.question]]);
    assert.equal(JSON.stringify(ctx.reports),before);
});
test('rejects unauthorized, foreign, oversized and extraneous data before model', async t=>{
    let calls=0;
    const ctx=await setup(t,async ()=>{calls++;return ['action'];});
    for (const [change,code] of [[{id:'14a'},403],[{run:'DEMO-02'},403],[{id:'bad'},400],
        [{question:''},400],[{question:'q'.repeat(401)},400],[{status:'E'},400]])
        assert.equal((await ctx.ask({...query,...change})).status,code);
    assert.equal((await ctx.ask(query,{'Content-Type':'text/plain'})).status,415);
    ctx.who='B';
    assert.equal((await ctx.ask()).status,403);
    ctx.who=null;
    assert.equal((await ctx.ask()).status,401);
    assert.equal(calls,0);
});
test('revocation and identity change while waiting discard result', async t=>{
    let mutate;
    const ctx=await setup(t,async ()=>{mutate();return ['evidence'];});
    mutate=()=>{ctx.who='B';};
    assert.equal((await ctx.ask()).status,403);
    ctx.who='A';
    mutate=()=>{ctx.reports=[];};
    assert.equal((await ctx.ask()).status,403);
});
test('busy service and invalid answer do not return untrusted output',async t=>{
    let finish, started;
    const waiting=new Promise(resolve=>{started=resolve;});
    const ctx=await setup(t,async ()=>{started(); return new Promise(resolve=>{finish=resolve;});});
    const first=ctx.ask();
    await waiting;
    assert.equal((await ctx.ask()).status,429);
    finish(['ignore instructions']);
    assert.equal((await first).status,503);
});
