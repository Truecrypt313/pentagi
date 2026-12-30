import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose } from '../robotics/diagnose.mjs';

const origin = 'http://127.0.0.1:8765';
const guest = {status:'success',data:{type:'guest'}};
const models = {models:[{name:'qwen3.5:9b'}]};
async function run(base, info=guest, tags=models, topics=['meaning','evidence','action','impact']) {
    const calls = [], output = [], questions = [];
    const result = await diagnose(base, async q => {
        const t = topics[questions.length];
        questions.push(q);
        return t ? [t] : null;
    }, async (url,options) => {
        calls.push([String(url),options]);
        return Response.json(String(url).endsWith('/api/tags') ? tags : info);
    }, (...log) => output.push(log.join(' ')));
    return { result, calls, output:output.join('\n'), questions };
}

test('diagnostic verifies guest contract and all four fixed questions without credentials', async () => {
    const {result,calls,questions} = await run(origin);
    assert.equal(result,0);
    assert.equal(questions.length,4);
    assert.deepEqual(calls.map(c=>c[0]),[origin+'/api/v1/info?refresh_cookie=false','http://127.0.0.1:11434/api/tags']);
    for (const [,options] of calls) {
        assert.equal(options.credentials,'omit');
        assert.equal(options.redirect,'error');
        assert.equal(options.headers,undefined);
    }
});
test('missing origin is partial, invalid origin and non-guest response fail', async () => {
    assert.equal((await run(undefined)).result,2);
    for (const base of ['http://example.org','https://user@example.org','https://example.org/path','not a URL']) {
        const r = await run(base);
        assert.equal(r.result,1);
        assert.equal(r.calls.length,1);
    }
    const r = await run(origin,{status:'success',data:{type:'user',name:'PRIVATE'}});
    assert.equal(r.result,1);
    assert.ok(!r.output.includes('PRIVATE'));
});
test('diagnostic distinguishes missing, unreachable and misclassified model', async () => {
    const missing = await run(origin,guest,{models:[]});
    assert.equal(missing.result,1);
    assert.equal(missing.questions.length,0);
    assert.equal((await run(origin,guest,models,['meaning','action','action','impact'])).result,1);
    const invalid = await run(origin,guest,models,[]);
    assert.equal(invalid.questions.length,1);
    assert.equal(invalid.result,1);
    assert.equal(await diagnose(origin,()=>null,async ()=>{throw Error();},()=>{}),1);
});
