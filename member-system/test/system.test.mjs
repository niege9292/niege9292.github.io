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
    return {async run(){return {meta:{changes:stmt.run().changes}};},bind(...args){
      return {async first(){return stmt.get(...args)??null;},async run(){return {meta:{changes:stmt.run(...args).changes}};}};
    }};
  },async batch(stmts){return Promise.all(stmts.map(s=>s.run()));}};
  return {binding,database};
}
function harness() {
  const {binding,database}=db();
  const env={DB:binding,ALIPAY_PUBLIC_KEY:'test-only',ALIPAY_PRIVATE_KEY:'test-only',PAYMENTS_ENABLED:'true',CLIENTS_JSON:JSON.stringify({site:{name:'工具站',redirects:['https://tool.example/callback']}})};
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
  let counter=0;
  const register=()=>req('/api/register',{method:'POST',body:{name:'测试会员'+(++counter),salt:'s'.repeat(43),proof:'p'.repeat(43)}});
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
test('unique account, hashed backup, rotation, recovery, rate limit and session revocation',async()=>{
  const h=harness(),{r,data,cookie}=await h.register();
  const name=data.member.name,proof='p'.repeat(43),salt='s'.repeat(43);
  const post=(path,body,cookie)=>h.req('/api/'+path,{method:'POST',body,cookie});
  const login=proof=>post('login',{name,proof});
  assert.equal(r.status,201);assert.match(data.recoveryCode,/^[A-HJ-NP-Z2-9]{24}$/);
  assert.match(r.headers.get('set-cookie'),/HttpOnly.*Secure.*SameSite=Lax/);
  assert.notEqual(h.database.prepare('SELECT login_hash FROM members').get().login_hash,data.recoveryCode);
  assert.notEqual(h.database.prepare('SELECT verifier FROM password_accounts').get().verifier,proof);
  assert.equal((await post('register',{name,salt,proof})).r.status,409);
  assert.equal((await post('salt',{name})).data.salt,salt);
  assert.equal((await login('q'.repeat(43))).r.status,401);
  const other=await login(proof);assert.equal(other.data.member.id,data.member.id);
  assert.equal((await h.req('/api/status')).r.status,401);
  assert.equal((await h.req('/api/register',{method:'POST',body:{name,salt,proof},origin:'https://evil.test'})).r.status,403);
  assert.equal((await post('rotate',{proof:'q'.repeat(43)},cookie)).r.status,401);
  const rotated=await post('rotate',{proof},cookie);
  const recover=recovery=>post('recover',{name,proof:'q'.repeat(43),salt:'n'.repeat(43),recovery});
  assert.equal((await recover(data.recoveryCode)).r.status,401);
  const code=rotated.data.recoveryCode.match(/.{6}/g).join('-').toLowerCase();
  assert.equal((await recover(code)).data.member.id,data.member.id);
  assert.equal((await recover(code)).r.status,401);
  assert.equal((await login(proof)).r.status,401);
  assert.equal((await login('q'.repeat(43))).data.member.id,data.member.id);
  assert.equal((await h.req('/api/me',{cookie:other.cookie})).data.member,null);
  for(let i=0;i<3;i++)assert.equal((await h.register()).r.status,201);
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
  const params={client_id:'site',redirect_uri:'https://tool.example/callback',state:'b'.repeat(43),code_challenge:challenge};
  assert.equal((await h.req('/api/connect',{method:'POST',cookie,body:{...params,redirect_uri:'https://evil.test'}})).r.status,400);
  const auth=await h.req('/api/connect',{method:'POST',cookie,body:params});
  const url=new URL(auth.data.redirect);assert.equal(url.searchParams.get('state'),params.state);
  const args={code:url.searchParams.get('code'),client_id:'site',redirect_uri:params.redirect_uri,code_verifier:verifier};
  const ex=(body=args,origin='https://tool.example')=>h.req('/api/exchange',{method:'POST',body,origin});
  assert.equal((await ex({...args,code_verifier:'c'.repeat(43)})).r.status,401);
  assert.equal((await ex(args,'https://evil.test')).r.status,403);
  const exchange=await ex();assert.equal(exchange.r.status,200);
  assert.equal((await ex()).r.status,401);
  const headers={Authorization:'Bearer '+exchange.data.access_token};
  assert.equal((await h.req('/api/entitlement',{headers,origin:'https://tool.example'})).data.decision,'PURCHASE_REQUIRED');
  const pages=JSON.parse(readFileSync(new URL('../src/pages.json',import.meta.url)));
  assert.ok(Object.keys(pages).length>=14);
  async function checkTools(expected){
    h.database.exec('DELETE FROM rate_limits'); // Independent time window for each scenario.
    for(const [key,html] of Object.entries(pages)){
      const resp=await h.req('/api/entitlement?tool='+encodeURIComponent(key),{headers,origin:'https://tool.example'});
      assert.equal(resp.data.decision,expected,key);
      assert.equal(resp.data.html,expected==='PURCHASE_REQUIRED'?undefined:html,key);
    }
  }
  await checkTools('PURCHASE_REQUIRED');
  h.database.exec('UPDATE members SET created_at=unixepoch()-604800');
  await checkTools('PURCHASE_REQUIRED');
  h.setDecision(valid);
  await checkTools('ALLOW');
  const ent=await h.req('/api/entitlement',{headers,origin:'https://tool.example'});
  assert.equal(ent.data.member.id,data.member.id);assert.equal(ent.data.active,true);
  assert.equal((await h.req('/api/entitlement',{headers,origin:'https://evil.test'})).r.status,403);
  await h.req('/api/logout',{method:'POST',cookie,body:{}});
  assert.equal((await h.req('/api/entitlement',{headers,origin:'https://tool.example'})).r.status,401);
});
test('signup does not restart free days and cannot create paid access',async()=>{
 const h=harness(),{cookie}=await h.register();
 const status=await h.req('/api/status',{cookie});
 assert.equal(status.data.decision,'PURCHASE_REQUIRED');
 assert.equal(status.data.active,false);
});
test('selected plans use verified price, stable buyer and repeatable request, block active members',async()=>{
 const h=harness(),{cookie}=await h.register();
 const requestId=crypto.randomUUID();
 const buy=extra=>h.req('/api/buy',{method:'POST',cookie,body:{requestId,skuId:'month',expectedPrice:'12.90',...extra}});
 assert.equal((await buy({skuId:'fake'})).r.status,409);
 assert.equal((await buy({expectedPrice:'0.01'})).r.status,409);
 assert.equal((await buy()).data.skuId,'month');
 const first=h.calls.at(-1);assert.equal(first.method,'purchase.create');assert.equal(first.biz.sku_id,'month');assert.ok(!('price' in first.biz));
 await buy();assert.deepEqual(h.calls.at(-1),first);
 h.setDecision(valid);assert.equal((await buy()).data.active,true);
 assert.equal(h.calls.at(-1).method,'purchase.consult');
});

test('recover original test buyer using a pre-launch key exactly once',async()=>{
 const h=harness(),old='bbm_'+Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',enc.encode(old))).toString('base64url');
 h.database.prepare('INSERT INTO members VALUES (?,?,?,0)').run('test_buyer','test',hash);
 const recover=()=>h.req('/api/recover',{method:'POST',body:{name:'new_name',proof:'p'.repeat(43),salt:'s'.repeat(43),recovery:old}});
 assert.equal((await recover()).data.member.id,'test_buyer');
 assert.equal((await recover()).r.status,401);
});
