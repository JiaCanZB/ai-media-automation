// Dependency-free checks of the public reference's real embedded catalog.
// Run: node console/verify-reference.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(js);
const prefix = js.slice(0, js.indexOf('const repoinfo='));
const {catalog, baseTools, tools, roledefs, gates} = vm.runInNewContext(prefix + '\n({catalog,baseTools,tools,roledefs,gates:Object.fromEntries(Object.keys(catalog).map(k=>[k,required(k)]))})');
assert.equal(Object.keys(catalog).length, 14);
assert.equal(tools.length,16);
assert.equal(roledefs.length,4);
for (const [key, entry] of Object.entries(catalog)) {
  assert.equal(entry.steps[0],'framework-check',key);
  assert.equal(entry.steps.filter(s=>s==='framework-check').length,1,key);
  for(const tool of baseTools) assert.ok(gates[key].includes(tool), key+': '+tool);
}
assert.equal(catalog['full-loop'].steps.length,9);
assert.ok(html.includes("connect-src 'none'"));
assert.ok(html.includes("form-action 'none'"));
assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(/.test(js));
assert.ok(!/https?:\/\//.test(html));
assert.ok(!/\/api\//.test(js));
assert.ok(/configurePage\("framework"\)/.test(js));
assert.ok(/gate_status:"blocked"/.test(js));
console.log('PASS: 14 framework-first plans; six mandatory tools each; four roles and 16 slots; nine-step full loop; offline-only CSP and no network API');

// Exercise actual dispatch, replay and export handlers with a minimal offline DOM.
// Resolve the animation timers immediately so every catalog entry is cheap to test.
const elements = new Map();
function get(selector) {
  if (!elements.has(selector)) {
    elements.set(selector, {
      dataset: {}, style: {}, classList: { add() {}, toggle() {} }, focus() {},
    });
  }
  return elements.get(selector);
}
let download, blob, revoked;
const runtime = vm.runInNewContext(js.slice(0, js.lastIndexOf('init();')) + `
  initial = false;
  ({run, replay, resetView, copyRoles, required, auditPreview, getJob:()=>latest})
`, {
  window: {matchMedia:()=>({matches:true})},
  setTimeout: fn=>fn(), clearTimeout(){}, Blob,
  URL: {
    createObjectURL(b){blob=b;return 'blob:demo'},
    revokeObjectURL(url){revoked=url},
  },
  document:{
    querySelector:get, querySelectorAll:()=>[], addEventListener(){},
    createElement(tag){
      assert.equal(tag,'a');
      return {click(){download=this.download}};
    },
  },
});
const save = get('#exportAudit');
const panel = get('#audit');
const project = 'private-id-never-export';
get('#project').value=project;
for(const key of Object.keys(catalog)) {
  get('#task').value=key;
  runtime.copyRoles(runtime.required(key));
  for(const retry of [false,true]) for(const blocked of [false,true]){
    get('#fault').checked=retry;
    get('#hardFault').checked=blocked;
    const running=runtime.run();
    assert.equal(panel.hidden,true);
    assert.equal(save.disabled,true);
    await running;
    const job=runtime.getJob();
    const report=runtime.auditPreview(job);
    assert.equal(report.state,blocked?'blocked':'passed',key);
    assert.equal(panel.hidden,false);
    assert.equal(save.disabled,false);
    assert.equal(get('#auditBody').textContent,report.body);
    assert.equal(report.body.includes('重试 1 次'),retry);
    assert.equal(report.body.match(/未派发/g)?.length||0,blocked?job.total-1:0);
    assert.equal(report.body.match(/^\d+\. /gm).length,job.total);
    assert.ok(!report.body.includes(project));
  }
}

get('#task').value='full-loop';
runtime.copyRoles(runtime.required('full-loop'));
get('#hardFault').checked=false;
await runtime.run();
const job=runtime.getJob();
const good=runtime.auditPreview(job);
const replay=runtime.replay();
assert.equal(save.disabled,true);
assert.equal(panel.hidden,true);
await replay;
assert.equal(runtime.getJob(),job);
assert.equal(get('#auditBody').textContent,good.body);

// A later form edit or raw log must not change the downloaded receipt.
get('#project').value='later';
runtime.copyRoles([]);
job.events[0].message='private message';
job.logs.lead='private log';
save.onclick();
assert.equal(await blob.text(),good.body);
assert.equal(download,good.file);
assert.equal(revoked,'blob:demo');
assert.match(download,/^demo-\d+-passed\.md$/);

function reject(original, change) {
  const copy=structuredClone(original);
  change(copy);
  const report=runtime.auditPreview(copy);
  assert.equal(report.state,'invalid');
  assert.equal(report.file,undefined);
}
reject(job,j=>delete j.plan);
reject(job,j=>j.events[2]=null);
reject(job,j=>j.plan.loaded.pop());
reject(job,j=>j.plan.steps.reverse());
reject(job,j=>j.events[2].seq++);
reject(job,j=>j.events[1].runId='other');
reject(job,j=>j.events[3].state='run');
reject(job,j=>j.events[4].gate_status='blocked');
reject(job,j=>j.events[5].step_id='ops-tests');
reject(job,j=>j.events[7].role='build');
reject(job,j=>j.events.pop());
reject(job,j=>j.status='isolated');
runtime.copyRoles(runtime.required('full-loop'));
get('#hardFault').checked=true;
await runtime.run();
const isolated=runtime.getJob();
reject(isolated,j=>j.events.push({...job.events[5],runId:j.plan.id}));
save.onclick();
assert.match(download,/^demo-\d+-blocked\.md$/);
assert.match(await blob.text(),/下游派发 0 步/);
runtime.resetView();
assert.equal(panel.hidden,true);
assert.equal(save.disabled,true);
assert.equal(get('#auditBody').textContent,'');
console.log('PASS: 56 preview traces, replay, export, reset and 13 invalid receipt cases');
