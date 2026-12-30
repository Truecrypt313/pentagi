import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { demo } from '../src/robotics/report.ts';
import { grant, revoke, subject, openLibrary } from '../robotics/store.mjs';
import { createViewer, identity, sessionCheck } from '../robotics/service.mjs';

const user = (id,hash) => ({id,hash,status:'active',type:'local',password_change_required:false});
const A = user(41,'a'.repeat(32)), B = user(42,'b'.repeat(32));
const account = u => ({type:'user',user:u,expires_at:new Date(Date.now()+60000).toISOString()});
const key = u => subject('test',u.id,u.hash);
function stores(t) {
    const dir = mkdtempSync(join(tmpdir(),'report-test-'));
    t.after(() => rmSync(dir,{recursive:true,force:true}));
    const path = join(dir,'view.db'), src = join(dir,'source.db');
    const db = new DatabaseSync(src);
    db.exec('CREATE TABLE laeufe(id TEXT, eingabe TEXT, sha256 TEXT, katalog TEXT, ergebnis TEXT); CREATE TABLE entscheidungen(lauf TEXT,fall TEXT,status TEXT,grund TEXT)');
    for (const x of [demo(),demo(true)]) {
        const input = JSON.stringify({lauf:{...x.lauf,vorgaenger:x.lauf.id==='DEMO-02'?'DEMO-01':null,verantwortung:'PRIVATE'},befunde:{secret:'PRIVATE'}});
        db.prepare('INSERT INTO laeufe VALUES (?,?,?,?,?)').run(x.lauf.id,input,
            createHash('sha256').update(input).digest('hex'),x.katalog,JSON.stringify(x.ergebnis));
        for (const [k,v] of Object.entries(x.faelle))
            db.prepare('INSERT INTO entscheidungen VALUES (?,?,?,?)').run(x.lauf.id,k,v.status,v.grund);
    }
    db.close();
    grant(path,key(A),src,'DEMO-01');
    grant(path,key(B),src,'DEMO-02');
    const view = openLibrary(path);
    t.after(view.close);
    return {path,src,view};
}
async function listen(t, server) {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    t.after(() => {server.closeAllConnections();server.close();});
    return 'http://127.0.0.1:'+server.address().port;
}
test('active accounts only, bound to user hash and instance', () => {
    const data = account(A);
    assert.equal(identity(data,'test').principal,key(A));
    assert.notEqual(identity(data,'other').principal,key(A));
    assert.notEqual(key({...A,hash:B.hash}),key(A));
    for (const change of [{type:'guest'},{type:'api'},{expires_at:'2000-01-01T00:00:00Z'},{expires_at:null},
        {user:{...A,status:'blocked'}},{user:{...A,password_change_required:true}},{user:{...A,type:'api'}}])
        assert.equal(identity({...data,...change},'test'),null);
    assert.throws(() => sessionCheck('http://example.org','test'));
});
test('grant, same-run idempotency, selective revoke and no raw data', t => {
    const {path,src,view} = stores(t);
    const ids = u => view.list(key(u)).map(r => r.lauf.id);
    assert.deepEqual(ids(A),['DEMO-01']);
    assert.deepEqual(ids(B),['DEMO-02']);
    assert.deepEqual(view.list(subject('other',A.id,A.hash)),[]);
    grant(path,key(A),src,'DEMO-02');
    grant(path,key(A),src,'DEMO-02');
    assert.deepEqual(ids(A),['DEMO-01','DEMO-02']);
    assert.equal(view.list(key(A))[1].lauf.vorgaenger,'DEMO-01');
    assert.equal(view.list(key(B))[0].lauf.vorgaenger,undefined);
    assert.throws(() => grant(src,key(A),src,'DEMO-01'));
    assert.throws(() => openLibrary(src));
    revoke(path,key(A),'DEMO-02');
    assert.deepEqual(ids(A),['DEMO-01']);
    assert.deepEqual(ids(B),['DEMO-02']);
    assert.ok(!readFileSync(path).includes('PRIVATE'));
    assert.throws(() => grant(path,key(A),src,'missing'));
});
test('changed snapshots cannot inherit old grants', t => {
    const {path,src,view} = stores(t);
    const db = new DatabaseSync(src);
    db.exec("UPDATE entscheidungen SET grund='Changed' WHERE lauf='DEMO-01'");
    assert.throws(() => grant(path,key(B),src,'DEMO-01'));
    db.exec("UPDATE laeufe SET sha256='invalid'");
    assert.throws(() => grant(path,key(B),src,'DEMO-02'));
    db.close();
    assert.equal(view.list(key(B)).length,1);
    const release = new DatabaseSync(path);
    release.exec("UPDATE reports SET checksum='invalid' WHERE id='DEMO-01'");
    release.close();
    assert.throws(() => view.list(key(A)));
});
test('HTTP session contract, two separate readers, no delegated credentials or writes', async t => {
    const {path,view} = stores(t);
    const sent=[];
    const origin=await listen(t,createServer((req,res)=>{
        sent.push([req.method,req.url,req.headers.cookie,req.headers.authorization]);
        const cookie=req.headers.cookie;
        if(cookie==='tenant_auth=down') return res.writeHead(500).end();
        if(cookie==='tenant_auth=move') return res.writeHead(302,{Location:'/elsewhere'}).end();
        const data = cookie==='tenant_auth=testA' ? account(A) : cookie==='tenant_auth=testB' ? account(B) : {type:'guest'};
        res.end(JSON.stringify({status:'success',data}));
    }));
    const addr=await listen(t,createViewer(view,sessionCheck(origin,'test','tenant_auth'),new Map()));
    const url=addr+'/robotics/reports';
    const headers={'x-robotics-viewer':'1',cookie:'other=dummy; tenant_auth=testA'};
    const get = cookie => fetch(url,{headers:{...headers,cookie}});
    const first=await fetch(url,{headers});
    assert.match(first.headers.get('cache-control'),/no-store/);
    assert.deepEqual((await first.json()).reports.map(r=>r.lauf.id),['DEMO-01']);
    assert.deepEqual(sent[0],['GET','/api/v1/info?refresh_cookie=false','tenant_auth=testA',undefined]);
    assert.deepEqual((await (await get('tenant_auth=testB')).json()).reports.map(r=>r.lauf.id),['DEMO-02']);
    revoke(path,key(A),'DEMO-01');
    assert.deepEqual((await (await fetch(url,{headers})).json()).reports,[]);
    for (const cookie of ['','tenant_auth=guest','tenant_auth=testA; tenant_auth=testB'])
        assert.equal((await get(cookie)).status,401);
    for (const cookie of ['tenant_auth=down','tenant_auth=move']) assert.equal((await get(cookie)).status,503);
    assert.equal((await fetch(url,{method:'POST',headers})).status,405);
    assert.equal((await fetch(url+'?user=42',{headers})).status,404);
    assert.equal((await fetch(url)).status,403);
    assert.equal((await fetch(url,{headers:{...headers,authorization:'test'}})).status,403);
    assert.equal((await fetch(addr+'/api/v1/info',{headers})).status,404);
});
