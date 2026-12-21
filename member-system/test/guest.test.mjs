import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../../source/assets/membership.js',import.meta.url),'utf8');
const meter='babuchan:guest-days:v1';
async function openTool(storage,utc,tool='tools/url-to-qr/index.html'){
  const events={},gate={hidden:true},button={},message={};
  const ids={'guest-page':{textContent:'"tool opened"'},'member-start':button,'member-message':message};
  let rendered=false;
  const document={
    body:{dataset:{tool}},documentElement:{lang:'zh-CN'},
    getElementById:id=>ids[id],querySelector:()=>gate,addEventListener(){},
    open(){},close(){},write:html=>{rendered=html==='tool opened'}
  };
  const window={addEventListener:(key,cb)=>{events[key]=cb}};
  const Clock=class extends Date{static now(){return Date.parse(utc)}};
  await runInNewContext(source,{window,document,location:{origin:'https://example.org'},Date:Clock,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  return {rendered,used:events['babu:used'],message:message.textContent};
}
test('free dates are shared across tools, inclusive all day and renewed at Beijing midnight',async()=>{
  const storage=new Map();
  const visit=await openTool(storage,'2026-12-01T01:00Z','tools/video-file-saver/index.html');
  assert.equal(visit.rendered,true);
  assert.equal(storage.size,0);
  for(const d of ['02','05','31']){
    const page=await openTool(storage,'2026-12-'+d+'T01:00Z');
    assert.ok(page.rendered);
    page.used();page.used();
  }
  assert.equal(JSON.parse(storage.get(meter)).length,3);
  assert.ok((await openTool(storage,'2026-12-31T15:59Z','apps/dispatch/index.html')).rendered);
  assert.ok((await openTool(storage,'2026-12-31T16:00Z')).rendered);
});
test('fourth distinct date shows sign-in, unavailable storage does not lock out a new visitor',async()=>{
  const storage=new Map([[meter,JSON.stringify(['2026-12-01','2026-12-02','2026-12-03'])]]);
  const page=await openTool(storage,'2026-12-03T16:00Z');
  assert.equal(page.rendered,false);
  assert.match(page.message,/下月自动恢复/);
  const blocked={get(){throw Error('storage disabled')},set(){throw Error('storage disabled')}};
  const guest=await openTool(blocked,'2026-12-03T16:00Z');
  assert.ok(guest.rendered);
  guest.used();
});
