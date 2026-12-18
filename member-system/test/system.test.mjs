import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createWorker} from '../src/index.mjs';
import {callAlipay,canonical,chinaTime,entitlement,catalog,PRODUCT,APP,signedEnvelope} from '../src/alipay.mjs';
const enc=new TextEncoder();
const rsa={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256',modulusLength:2048,publicExponent:new Uint8Array([1,0,1])};
const b64=buffer=>Buffer.from(buffer).toString('base64');
const now=new Date();
const valid={code:'10000',decision:'ALLOW',valid_from:chinaTime(new Date(+now-60000)),valid_until:chinaTime(new Date(+now+3600000)),capability_status:'ENABLED'};
const required={code:'10000',decision:'PURCHASE_REQUIRED',capability_status:'ENABLED',
  purchase_url:'alipays://platformapi/startapp?appId=123',purchase_qr_code:'https://mobilecodec.alipay.com/show.htm?code=TEST_ONLY'};
const product={code:'10000',product_name:'八步赶蝉工具会员',capability_status:'ENABLED',billing_mode:'ONE_TIME_DURATION',charging_options:[
  {sku_id:'week',display_name:'体验周卡',price:'4.90',duration_period:'WEEK'},
  {sku_id:'month',display_name:'标准月卡',price:'12.90',duration_period:'MONTH'},
]};
function db() {
  const database=new DatabaseSync(':memory:');
  database.exec(readFileSync(new URL('../migrations/0001_members.sql',import.meta.url),'utf8'));
  const binding={prepare(sql){
    const stmt=database.prepare(sql);
    return {bind(...args){
      return {async first(){return stmt.get(...args)??null;},async run(){return {meta:{changes:stmt.run(...args).changes}};}};
    }};
  },async batch(stmts){return Promise.all(stmts.map(s=>s.run()));}};
  return {binding,database};
}
function harness() {
  const {binding,database}=db();
  const env={DB:binding,ALIPAY_PUBLIC_KEY:'test-only',ALIPAY_PRIVATE_KEY:'test-only',PAYMENTS_ENABLED:'true',CLIENTS_JSON:JSON.stringify({tool:{name:'工具站',redirects:['https://tool.example/callback']}})};
  let decision=required;let productState=product;let unavailable=false;const calls=[];
  const worker=createWorker(async(_env,method,biz)=>{calls.push({method,biz});if(unavailable)throw Error('network');return method==='charge.query'?productState:decision;});
  const base='https://members.example';
  async function req(path,{method='GET',body,cookie,origin=base,headers={}}={}){
    const h={'CF-Connecting-IP':'192.0.2.1',...headers};if(origin)h.Origin=origin;if(cookie)h.Cookie=cookie;
    if(body!==undefined)h['Content-Type']='application/json';
    const r=await worker.fetch(new Request(base+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)}),env);
    const data=r.status===204?null:await r.json();
    return {r,data,cookie:r.headers.get('set-cookie')?.split(';')[0]};
  }
  const register=()=>req('/api/register',{method:'POST',body:{name:'测试会员'}});
  return {req,register,env,database,calls,setDecision(v){decision=v;},setProduct(v){productState=v;},down(){unavailable=true;}};
}
test('gateway RSA2 request signature + exact response verification + tamper refusal',async()=>{
  const merchant=await crypto.subtle.generateKey(rsa,true,['sign','verify']);
  const alipay=await crypto.subtle.generateKey(rsa,true,['sign','verify']);
  const env={ALIPAY_PRIVATE_KEY:b64(await crypto.subtle.exportKey('pkcs8',merchant.privateKey)),ALIPAY_PUBLIC_KEY:b64(await crypto.subtle.exportKey('spki',alipay.publicKey))};
  const fetcher=async(url,opts)=>{
    assert.equal(url,'https://openapi.alipay.com/gateway.do');assert.equal(opts.method,'POST');
    assert.equal(opts.redirect,'manual');
    const p=Object.fromEntries(opts.body);
    assert.equal(p.app_id,APP);assert.equal(JSON.parse(p.biz_content).out_product_id,PRODUCT);
    assert.equal(await crypto.subtle.verify(rsa,merchant.publicKey,Buffer.from(p.sign,'base64'),enc.encode(canonical(p))),true);
    const payload='{"code":"10000", "product_name":"商品\\u4f1a\\u5458", "charging_options": ["} ]", {"x":"{\\\"}"}]}';
    const sig=b64(await crypto.subtle.sign(rsa,alipay.privateKey,enc.encode(payload)));
    return new Response('{"alipay_aipay_nowpaydirect_charge_query_response":'+payload+',"sign":"'+sig+'"}');
  };
  const result=await callAlipay(env,'charge.query',{out_product_id:PRODUCT},fetcher);assert.equal(result.code,'10000');
  await assert.rejects(()=>callAlipay(env,'charge.query',{out_product_id:PRODUCT},async()=>Response.redirect('https://example.org',307)),{code:'GATEWAY_HTTP_307'});
  await assert.rejects(()=>callAlipay(env,'charge.query',{out_product_id:PRODUCT},async()=>{throw new DOMException('timeout','TimeoutError')}),{code:'GATEWAY_TIMEOUT'});
  await assert.rejects(()=>callAlipay(env,'charge.query',{out_product_id:PRODUCT},async(...args)=>new Response((await (await fetcher(...args)).text()).replace('10000','20000'))),/支付服务/);
  assert.throws(()=>signedEnvelope('{"x":{},"x":{},"sign":"a"}','x'));
});
test('plans and entitlement fail closed, respect signed effective times',()=>{
  assert.equal(catalog(product).enabled,true);
  assert.equal(catalog({...product,billing_mode:'QUANTITY'}).enabled,false);
  assert.equal(catalog({...product,capability_status:'DISABLED'}).enabled,false);
  assert.equal(entitlement(valid).active,true);
  assert.equal(entitlement({...valid,valid_until:chinaTime(new Date(+now-1000))}).active,false);
  assert.equal(entitlement({...valid,valid_until:'2026-02-31 00:00:00'}).active,false);
  assert.equal(entitlement({...valid,decision:'DENY'}).active,false);
  assert.equal(entitlement(required,Date.now(),false).purchaseUrl,null);
  assert.equal(entitlement({...required,purchase_url:'javascript:alert(1)',purchase_qr_code:'https://alipay.com.evil.test/x'},Date.now(),true).purchaseUrl,null);
  assert.equal(entitlement(required,Date.now(),true).qrUrl,required.purchase_qr_code);
});
test('registration, hashed credentials, sessions, login across devices, rate & origin protection',async()=>{
  const h=harness();const {r,data,cookie}=await h.register();
  assert.equal(r.status,201);assert.match(data.loginKey,/^bbm_/);assert.match(r.headers.get('set-cookie'),/HttpOnly.*Secure.*SameSite=Lax/);
  const saved=h.database.prepare('SELECT * FROM members').get();assert.notEqual(saved.login_hash,data.loginKey);assert.equal(saved.id,data.member.id);
  assert.equal((await h.req('/api/me',{cookie})).data.member.id,data.member.id);
  assert.equal((await h.req('/api/status')).r.status,401);
  assert.equal((await h.req('/api/login',{method:'POST',body:{key:'bad'}})).r.status,401);
  assert.equal((await h.req('/api/register',{method:'POST',body:{name:'evil'},origin:'https://evil.test'})).r.status,403);
  const login=await h.req('/api/login',{method:'POST',body:{key:data.loginKey}});assert.equal(login.data.member.id,data.member.id);
  const rotated=await h.req('/api/rotate',{method:'POST',cookie:login.cookie,body:{key:data.loginKey}});assert.equal(rotated.r.status,200);
  assert.equal((await h.req('/api/login',{method:'POST',body:{key:data.loginKey}})).r.status,401);
  assert.equal((await h.req('/api/me',{cookie})).data.member,null);
  assert.equal((await h.req('/api/login',{method:'POST',body:{key:rotated.data.loginKey}})).r.status,200);
  for(let i=0;i<4;i++)assert.equal((await h.register()).r.status,201);
  assert.equal((await h.register()).r.status,429);
});
test('live membership only, callback or tampered client ID cannot grant; disabled sales and active membership',async()=>{
  const h=harness();const {cookie,data}=await h.register();
  h.database.exec('UPDATE members SET created_at=unixepoch()-604800');
  assert.equal((await h.req('/api/catalog')).data.enabled,true);
  const status=await h.req('/api/status?paid=1&user_id=someone',{cookie});assert.equal(status.data.active,false);
  assert.equal(h.calls.at(-1).biz.external_buyer_id,data.member.id);
  const buy=await h.req('/api/buy',{method:'POST',body:{external_buyer_id:'someone',price:'0.01'},cookie});
  assert.equal(buy.data.purchaseUrl,required.purchase_url);assert.ok(h.calls.every(c=>!('price' in c.biz)));
  h.env.PAYMENTS_ENABLED='false';assert.equal((await h.req('/api/buy',{method:'POST',body:{},cookie})).r.status,503);
  h.env.PAYMENTS_ENABLED='true';h.setProduct({...product,capability_status:'DISABLED'});
  assert.equal((await h.req('/api/buy',{method:'POST',body:{},cookie})).data.purchaseUrl,null);
  h.setDecision(valid);assert.equal((await h.req('/api/status',{cookie})).data.active,true);
  assert.equal((await h.req('/api/buy',{method:'POST',body:{},cookie})).data.active,true);
  h.down();assert.equal((await h.req('/api/status',{cookie})).r.status,503);
});
test('registered application consent, PKCE, single-use code, live bearer entitlement and revoke',async()=>{
  const h=harness();const {cookie,data}=await h.register();
  const verifier='a'.repeat(43),challenge=Buffer.from(await crypto.subtle.digest('SHA-256',enc.encode(verifier))).toString('base64url');
  const params={client_id:'tool',redirect_uri:'https://tool.example/callback',state:'b'.repeat(43),code_challenge:challenge};
  assert.equal((await h.req('/api/connect',{method:'POST',cookie,body:{...params,redirect_uri:'https://evil.test'}})).r.status,400);
  const auth=await h.req('/api/connect',{method:'POST',cookie,body:params});
  const url=new URL(auth.data.redirect);assert.equal(url.searchParams.get('state'),params.state);
  const args={code:url.searchParams.get('code'),client_id:'tool',redirect_uri:params.redirect_uri,code_verifier:verifier};
  const ex=(body=args,origin='https://tool.example')=>h.req('/api/exchange',{method:'POST',body,origin});
  assert.equal((await ex({...args,code_verifier:'c'.repeat(43)})).r.status,401);
  assert.equal((await ex(args,'https://evil.test')).r.status,403);
  const exchange=await ex();assert.equal(exchange.r.status,200);
  assert.equal((await ex()).r.status,401);
  const headers={Authorization:'Bearer '+exchange.data.access_token};
  assert.equal((await h.req('/api/entitlement',{headers,origin:'https://tool.example'})).data.decision,'TRIAL');
  h.database.exec('UPDATE members SET created_at=unixepoch()-604800');
  h.setDecision(valid);
  const ent=await h.req('/api/entitlement',{headers,origin:'https://tool.example'});
  assert.equal(ent.data.member.id,data.member.id);assert.equal(ent.data.active,true);
  assert.equal((await h.req('/api/entitlement',{headers,origin:'https://evil.test'})).r.status,403);
  await h.req('/api/logout',{method:'POST',cookie,body:{}});
  assert.equal((await h.req('/api/entitlement',{headers,origin:'https://tool.example'})).r.status,401);
});
test('trial is 168 hours per account, no checkout or reset on login, access rechecked at export',async()=>{
  const h=harness(),{cookie,data}=await h.register();
  const request={method:'POST',body:{files:[{name:'甲.srt',text:'1\r\n00:00:01,100 --> 00:00:04,000\r\n<b>你好</b>'},{name:'乙.vtt',text:'WEBVTT\n\n00:02.000 --> 00:04.000 align:start\nHello &amp; bye'}]}};
  const exportText=(cookie)=>h.req('/api/transcripts',{...request,cookie});
  assert.equal((await exportText()).r.status,401);
  const trial=(await h.req('/api/status',{cookie})).data;
  assert.equal(trial.decision,'TRIAL');assert.ok(trial.remainingSeconds<=604800&&trial.remainingSeconds>604790);
  assert.equal((await h.req('/api/buy',{method:'POST',cookie,body:{skipTrialForTest:true}})).data.purchaseUrl,undefined);
  assert.deepEqual((await exportText(cookie)).data.documents,[{title:'甲',text:'你好'},{title:'乙',text:'Hello & bye'}]);
  assert.equal(h.calls.length,0);
  h.database.exec('UPDATE members SET created_at=unixepoch()-604500');
  const other=await h.req('/api/login',{method:'POST',body:{key:data.loginKey}});
  assert.ok((await h.req('/api/status',{cookie:other.cookie})).data.remainingSeconds<=300);
  h.database.exec('UPDATE members SET created_at=unixepoch()-604800');
  assert.equal((await exportText(cookie)).r.status,403);
  h.setDecision(valid);assert.equal((await exportText(cookie)).r.status,200);
  h.setDecision({...valid,valid_until:'2025-01-01 00:00:00'});assert.equal((await exportText(cookie)).r.status,403);
  h.down();assert.equal((await exportText(cookie)).r.status,503);
});
test('explicit real payment test signup skips trial but grants no access, no cross-account effects',async()=>{
  const h=harness(),normal=await h.register();
  const testAcc=await h.req('/api/register',{method:'POST',body:{name:'实测',skipTrialForTest:true}});
  const purchase=await h.req('/api/buy',{method:'POST',cookie:testAcc.cookie,body:{}});
  assert.equal(purchase.data.active,false);assert.ok(purchase.data.purchaseUrl);
  assert.equal((await h.req('/api/status',{cookie:normal.cookie})).data.decision,'TRIAL');
  assert.equal((await h.req('/api/transcripts',{method:'POST',cookie:testAcc.cookie,body:{}})).r.status,403);
  assert.equal((await h.req('/api/transcripts',{method:'POST',cookie:normal.cookie,body:{files:[{name:'bad.srt',text:'xxx'}]}})).r.status,400);
});
