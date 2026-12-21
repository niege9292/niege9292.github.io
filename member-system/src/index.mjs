import pages from './pages.json' with {type:'json'};
import {APP, PRODUCT, callAlipay, catalog, entitlement, GatewayError} from './alipay.mjs';

const COOKIE = '__Host-bbm_session';
const encoder = new TextEncoder();
const SEC_HEADERS = {
  'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer', 'X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://mobilecodec.alipay.com; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'",
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
};
const sessionSeconds = 30 * 24 * 60 * 60;
const now = () => Math.floor(Date.now() / 1000);
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
// A recovery code is independent of the password. Store only its hash in
// members.login_hash, leaving the original buyer ID and payment history intact.
function recoveryCode(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>alphabet[b&31]).join('');
}
function recoveryKey(value){
  if(typeof value!=='string')return null;
  if(/^bbm_[A-Za-z0-9_-]{43}$/.test(value))return value;
  const normalized=value.replace(/[-\s]/g,'').toUpperCase();
  return /^[A-HJ-NP-Z2-9]{24}$/.test(normalized)?normalized:null;
}
function accountName(value){
  const name=typeof value==='string'?value.trim().normalize('NFKC').toLowerCase():'';
  if(!/^[a-z0-9_\-\u4e00-\u9fff]{2,32}$/.test(name))fail(400,'请用 2 至 32 个汉字、字母、数字、下划线或短横线作为账号。');
  return name;
}
// The browser uses Web Crypto PBKDF2 with a per-account random salt.
// Its output must be treated as a password, never logged or stored in clear.
async function passwordHash(proof){
  if(!tok(proof))fail(400,'请重新输入密码。');
  return digest('account-v1/'+proof);
}
const loginTable=`CREATE TABLE IF NOT EXISTS password_accounts(
  user_id TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  account TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL
)`;
async function accounts(db){
  await db.prepare(loginTable).run();
}
const digest = async value => b64url(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
const tok = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
function json(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value),{status,headers:{...SEC_HEADERS,'Content-Type':'application/json;charset=utf-8',...headers}});
}
class HttpError extends Error { constructor(status,message,code){super(message);this.status=status;this.code=code;} }
function fail(status, message, code) { throw new HttpError(status,message,code); }
function cookie(value, seconds) {return COOKIE+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+seconds;}
function sessionToken(req) {
  const match = (req.headers.get('Cookie') ?? '').split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='));
  const token = match?.slice(COOKIE.length+1);
  return tok(token) ? token : null;
}
async function query(db, sql, ...args) {return db.prepare(sql).bind(...args).first();}
async function run(db, sql, ...args) {return db.prepare(sql).bind(...args).run();}
async function limit(env, key, max, seconds) {
  const slot = Math.floor(now()/seconds);
  const bucket = await digest(key+'|'+slot+'|'+seconds);
  const res = await query(env.DB,
    'INSERT INTO rate_limits(bucket,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts',
    bucket,(slot+2)*seconds);
  if (!res || res.attempts > max) fail(429,'操作过于频繁，请稍后重试。','RATE_LIMIT');
}
const ip = req => req.headers.get('CF-Connecting-IP') || 'unknown';
async function body(req, maxBytes=8192) {
  if (!/^(application\/json)(;|$)/i.test(req.headers.get('Content-Type') || '')) fail(415,'仅支持 JSON 请求。');
  const reader = req.body?.getReader();
  const chunks = []; let total = 0;
  try {
    if (!reader) fail(400,'缺少请求数据。');
    for (;;) {
      const {value,done}=await reader.read(); if(done) break;
      total+=value.length;
      if(total>maxBytes){ await reader.cancel(); fail(413,'请求过长。');}
      chunks.push(value);
    }
    const bytes=new Uint8Array(total);let i=0;
    for(const c of chunks){bytes.set(c,i);i+=c.length;}
    const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') fail(400,'请求格式不正确。');
    return parsed;
  } catch(e){if(e instanceof HttpError) throw e; fail(400,'请求格式不正确。');}
}
function sameOrigin(req) {
  if (req.headers.get('Origin') !== new URL(req.url).origin) fail(403,'请求来源不正确。');
}
async function member(req, env, required = true) {
  const token = sessionToken(req);
  const record = token && await query(env.DB,
    'SELECT m.id,m.name,m.created_at FROM sessions s JOIN members m ON s.user_id=m.id WHERE s.token_hash=? AND s.expires_at>?',
    await digest(token),now());
  if (!record && required) fail(401,'请先登录会员中心。');
  return record || null;
}
async function newSession(env, id) {
  const token = random();
  await run(env.DB,'INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)',await digest(token),id,now()+sessionSeconds);
  return cookie(token,sessionSeconds);
}
function getClients(env) {
  const raw = JSON.parse(env.CLIENTS_JSON || '{}');
  const clients = new Map();
  for (const [id, cfg] of Object.entries(raw)) {
    if (!/^[a-z0-9_-]{1,48}$/.test(id) || typeof cfg?.name !== 'string' || !Array.isArray(cfg?.redirects)) continue;
    const urls = cfg.redirects.filter(v=>{
      try {const u=new URL(v);return u.protocol==='https:'&&!u.hash&&!u.username&&!u.password&&u.href===v;} catch{return false;}
    });
    if(urls.length) clients.set(id,{name:cfg.name,urls});
  }
  return clients;
}
function clientConfig(env,id,redirect) {
  const client=getClients(env).get(id);
  if(!client || !client.urls.includes(redirect)) fail(400,'该应用尚未获准接入会员中心。');
  return client;
}
function cors(req,env) {
  const origin=req.headers.get('Origin');
  if (!origin) return {};
  const allowed=[...getClients(env).values()].some(c=>c.urls.some(v=>new URL(v).origin===origin));
  if(!allowed) fail(403,'该应用未获授权。');
  return {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers':'Content-Type, Authorization','Vary':'Origin'};
}
function checkClientOrigin(req, client) {
  const origin=req.headers.get('Origin');
  if(origin && !client.urls.some(v=>new URL(v).origin === origin)) fail(403,'应用来源不匹配。');
}
function paymentEnabled(env) { return env.PAYMENTS_ENABLED === 'true'; }
function liveKeys(env) { return !!(env.ALIPAY_PUBLIC_KEY && env.ALIPAY_PRIVATE_KEY); }
async function liveCatalog(env, gateway) {
  if(!liveKeys(env)) fail(503,'支付服务尚未完成密钥配置。','PAYMENT_SETUP');
  return catalog(await gateway(env,'charge.query',{out_product_id:PRODUCT}));
}
async function liveEntitlement(env,req,user,gateway,includePurchase=false,choice={}) {
  // Free days belong to the browser, signing up never changes paid access.
  if(!liveKeys(env)) fail(503,'支付服务尚未完成密钥配置。','PAYMENT_SETUP');
  const result=await gateway(env,'purchase.consult',{out_product_id:PRODUCT,external_buyer_id:user.id,
    callback_url:new URL('/purchase-return',req.url).href});
  // An existing paid entitlement remains usable even after the product is taken off sale.
  const access=entitlement(result);
  if(!includePurchase || !paymentEnabled(env) || access.decision!=='PURCHASE_REQUIRED')return access;
  const plans=await liveCatalog(env,gateway);
  if(!plans.enabled)return access;
  if(choice.skuId===undefined)return entitlement(result,Date.now(),true);
  const plan=plans.options.find(p=>p.id===choice.skuId);
  if(!plan||plan.price!==choice.expectedPrice)fail(409,'套餐或价格有变化，请刷新套餐再选择。');
  if(typeof choice.requestId!=='string'||!/^[a-f0-9-]{36}$/.test(choice.requestId))fail(400,'无效购买请求。');
  const callback_url=new URL('/purchase-return',req.url).href;
  const id=await digest(JSON.stringify([user.id,PRODUCT,plan.id,callback_url,choice.requestId]));
  const biz={out_product_id:PRODUCT,external_buyer_id:user.id,callback_url,sku_id:plan.id,out_request_no:'plan_'+id};
  const link=await gateway(env,'purchase.create',biz);
  return {...entitlement({...result,purchase_url:link.purchase_url,purchase_qr_code:link.purchase_qr_code},Date.now(),true),skuId:plan.id};
}
async function api(req, env, gateway) {
  const path = new URL(req.url).pathname, method=req.method;
  const foreign = ['/api/exchange','/api/entitlement'].includes(path);
  if(foreign && method==='OPTIONS') return new Response(null,{status:204,headers:{...SEC_HEADERS,...cors(req,env)}});
  const headers=foreign?cors(req,env):{};
  if(method==='POST' && !foreign) sameOrigin(req);
  if(path==='/api/health' && method==='GET') return json({ok:true,version:'guest-password-v2',configured:liveKeys(env),salesEnabled:paymentEnabled(env),app:APP});
  if(path==='/api/catalog' && method==='GET') {
    await limit(env,'catalog:'+ip(req),30,60);
    const result=await liveCatalog(env,gateway);
    return json({...result,enabled:result.enabled&&paymentEnabled(env),live:result.enabled});
  }
  if(path==='/api/me' && method==='GET') return json({member:await member(req,env,false)});
  if(path==='/api/salt'&&method==='POST'){
    await limit(env,'salt:'+ip(req),40,900);
    const name=accountName((await body(req)).name);
    await accounts(env.DB);
    const row=await query(env.DB,'SELECT salt FROM password_accounts WHERE account=?',name);
    return json({salt:row?.salt||random()});
  }
  if((path==='/api/register'||path==='/api/recover') && method==='POST') {
    const recovery=path==='/api/recover';
    await limit(env,(recovery?'recover:':'register:')+ip(req),recovery?10:5,recovery?900:3600);
    const input=await body(req),name=accountName(input.name),verifier=await passwordHash(input.proof);
    if(!tok(input.salt))fail(400,'请刷新页面，重新设置密码。');
    await accounts(env.DB);
    const db=env.DB, key=recoveryCode(), keyHash=await digest(key);
    const stored=await query(db,'SELECT user_id FROM password_accounts WHERE account=?',name);
    let id=crypto.randomUUID();
    if(recovery){
      const oldKey=recoveryKey(input.recovery);
      const oldHash=oldKey&&await digest(oldKey);
      const user=oldHash&&await query(db,'SELECT id FROM members WHERE login_hash=?',oldHash);
      if(!user||stored&&stored.user_id!==user.id)fail(401,'账号或恢复码不正确。');
      id=user.id;
      const current=await query(db,'SELECT account FROM password_accounts WHERE user_id=?',id);
      if(current&&current.account!==name)fail(401,'账号或恢复码不正确。');
      // Rotate and revoke atomically. A concurrent request with the same
      // code cannot update a password after losing the compare-and-swap.
      const [updated]=await db.batch([
        db.prepare('UPDATE members SET login_hash=?,name=? WHERE id=? AND login_hash=?').bind(keyHash,name,id,oldHash),
        db.prepare('INSERT INTO password_accounts(user_id,account,salt,verifier) SELECT id,?,?,? FROM members WHERE id=? AND login_hash=? ON CONFLICT(user_id) DO UPDATE SET salt=excluded.salt,verifier=excluded.verifier').bind(name,input.salt,verifier,id,keyHash),
        ...['sessions','auth_codes','access_tokens'].map(table=>db.prepare('DELETE FROM '+table+' WHERE user_id=? AND EXISTS(SELECT 1 FROM members WHERE id=? AND login_hash=?)').bind(id,id,keyHash))
      ]);
      if(updated.meta.changes!==1)fail(401,'该恢复码已失效。');
    }else{
      if(stored)fail(409,'这个账号已被使用，请换一个或直接登录。');
      await db.batch([
        db.prepare('INSERT INTO members(id,name,login_hash,created_at) VALUES (?,?,?,?)').bind(id,name,keyHash,now()),
        db.prepare('INSERT INTO password_accounts(user_id,account,salt,verifier) VALUES (?,?,?,?)').bind(id,name,input.salt,verifier)
      ]);
    }
    return json({member:{id,name},recoveryCode:key},recovery?200:201,{'Set-Cookie':await newSession(env,id)});
  }
  if(path==='/api/login' && method==='POST') {
    await limit(env,'login:'+ip(req),15,900);
    const input=await body(req),name=accountName(input.name),hash=await passwordHash(input.proof);
    await accounts(env.DB);
    const user=await query(env.DB,'SELECT user_id AS id,account AS name FROM password_accounts WHERE account=? AND verifier=?',name,hash);
    if(!user)fail(401,'账号或密码不正确。');
    const old=sessionToken(req);if(old)await run(env.DB,'DELETE FROM sessions WHERE token_hash=?',await digest(old));
    return json({member:user},200,{'Set-Cookie':await newSession(env,user.id)});
  }
  if(path==='/api/logout' && method==='POST') {
    const user=await member(req,env,false),token=sessionToken(req);
    if(token) await run(env.DB,'DELETE FROM sessions WHERE token_hash=?',await digest(token));
    if(user) await env.DB.batch([env.DB.prepare('DELETE FROM access_tokens WHERE user_id=?').bind(user.id),env.DB.prepare('DELETE FROM auth_codes WHERE user_id=?').bind(user.id)]);
    return json({ok:true},200,{'Set-Cookie':cookie('',0)});
  }
  if(path==='/api/rotate'&&method==='POST'){
    const user=await member(req,env);
    await limit(env,'rotate:'+user.id,5,600);
    const hash=await passwordHash((await body(req)).proof);
    await accounts(env.DB);
    const code=recoveryCode();
    const changed=await run(env.DB,'UPDATE members SET login_hash=? WHERE id=? AND EXISTS(SELECT 1 FROM password_accounts WHERE user_id=? AND verifier=?)',await digest(code),user.id,user.id,hash);
    if(changed.meta.changes!==1)fail(401,'当前密码不正确。');
    return json({recoveryCode:code});
  }
  if(path==='/api/status' && method==='GET') {
    const user=await member(req,env);
    await limit(env,'status:'+user.id,20,60);
    return json(await liveEntitlement(env,req,user,gateway,false));
  }
  if(path==='/api/buy' && method==='POST') {
    const user=await member(req,env);
    await limit(env,'buy:'+user.id,6,60);
    if(!paymentEnabled(env))fail(503,'暂未开放购买，请稍后再试。','SALES_DISABLED');
    const result=await liveEntitlement(env,req,user,gateway,true,await body(req));
    return json(result);
  }
  if(path==='/api/client' && method==='GET') {
    const p=new URL(req.url).searchParams,client=clientConfig(env,p.get('client_id'),p.get('redirect_uri'));
    return json({name:client.name});
  }
  if(path==='/api/connect' && method==='POST') {
    const user=await member(req,env);
    await limit(env,'connect:'+user.id,10,60);
    const {client_id,redirect_uri,state,code_challenge}=await body(req);
    clientConfig(env,client_id,redirect_uri);
    if(!tok(code_challenge)||typeof state!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(state))fail(400,'连接参数有误。');
    const code=random();
    await run(env.DB,'INSERT INTO auth_codes(code_hash,user_id,client_id,redirect_uri,challenge,expires_at) VALUES (?,?,?,?,?,?)',
      await digest(code),user.id,client_id,redirect_uri,code_challenge,now()+120);
    const url=new URL(redirect_uri);url.searchParams.set('code',code);url.searchParams.set('state',state);
    return json({redirect:url.href});
  }
  if(path==='/api/exchange' && method==='POST') {
    await limit(env,'exchange:'+ip(req),30,60);
    const {code,client_id,redirect_uri,code_verifier}=await body(req);
    const client=clientConfig(env,client_id,redirect_uri);checkClientOrigin(req,client);
    if(!tok(code)||typeof code_verifier!=='string'||!/^[A-Za-z0-9._~-]{43,128}$/.test(code_verifier))fail(400,'连接凭证无效。');
    const row=await query(env.DB,'DELETE FROM auth_codes WHERE code_hash=? AND client_id=? AND redirect_uri=? AND challenge=? AND expires_at>? RETURNING user_id',
      await digest(code),client_id,redirect_uri,await digest(code_verifier),now());
    if(!row)fail(401,'连接凭证无效或已过期。');
    const token=random();
    await run(env.DB,'INSERT INTO access_tokens(token_hash,user_id,client_id,expires_at) VALUES (?,?,?,?)',await digest(token),row.user_id,client_id,now()+86400);
    return json({access_token:token,token_type:'Bearer',expires_in:86400},200,headers);
  }
  if(path==='/api/entitlement' && method==='GET') {
    const token=(req.headers.get('Authorization')||'').match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    if(!token)fail(401,'缺少应用访问凭证。');
    const row=await query(env.DB,'SELECT t.client_id,m.id,m.name,m.created_at FROM access_tokens t JOIN members m ON t.user_id=m.id WHERE t.token_hash=? AND t.expires_at>?',await digest(token),now());
    if(!row)fail(401,'应用访问凭证无效或过期。');
    const client=getClients(env).get(row.client_id);if(!client)fail(403,'应用已停止接入。');checkClientOrigin(req,client);
    await limit(env,'entitlement:'+row.id,30,60);
    const ent=await liveEntitlement(env,req,row,gateway,false);
    const tool=new URL(req.url).searchParams.get('tool');
    if(tool!==null){
      if(row.client_id!=='site'||!Object.hasOwn(pages,tool))fail(404,'未知工具。');
      if(ent.active && ent.decision==='ALLOW')return json({...ent,html:pages[tool]},200,headers);
    }
    return json({member:{id:row.id,name:row.name},...ent},200,headers);
  }
  return json({error:'接口不存在。'},404,headers);
}
// Test injection is a function argument; no HTTP route or environment flag can select mock payments.
export function createWorker(gateway=callAlipay) {
  return {
    async fetch(req,env) {
      const path=new URL(req.url).pathname;
      try {
        if(path.startsWith('/api/'))return await api(req,env,gateway);
        if(!['GET','HEAD'].includes(req.method))return json({error:'请求方法不支持。'},405);
        // Central login and provider return both render the same member center.
        const target=['/connect','/purchase-return'].includes(path)?new URL('/',req.url):new URL(req.url);
        const response=await env.ASSETS.fetch(new Request(target,req));
        const safe=new Headers(response.headers);for(const [name,value] of Object.entries(SEC_HEADERS))safe.set(name,value);
        return new Response(response.body,{status:response.status,headers:safe});
      } catch(e) {
        const errorHeaders=['/api/exchange','/api/entitlement'].includes(path)?(()=>{try{return cors(req,env);}catch{return {};}})():{};
        if(e instanceof HttpError)return json({error:e.message,code:e.code},e.status,errorHeaders);
        if(e instanceof GatewayError) {
          console.warn('Alipay gateway:',e.code);
          return json({error:'暂未取得支付宝签名验证通过的支付结果，请稍后刷新。',code:e.code},502,errorHeaders);
        }
        console.error('Member API failure:',e?.name || 'UnknownError');
        return json({error:'服务暂时不可用。',code:'SERVER_ERROR'},503,errorHeaders);
      }
    },
    async scheduled(_controller,env) {
      const t=now();
      await env.DB.batch(['rate_limits','sessions','auth_codes','access_tokens']
        .map(table=>env.DB.prepare('DELETE FROM '+table+' WHERE expires_at < ?').bind(t)));
    }
  };
}
export default createWorker();
