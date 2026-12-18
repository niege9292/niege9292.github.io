const encoder = new TextEncoder();
const RSA = {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'};
const PREFIX = 'alipay.aipay.nowpaydirect.';
export const PRODUCT = 'DIRECT_e410df4eb01f3ca78b76b87a01e34876';
export const APP = '2021007135602193';
export class GatewayError extends Error {
  constructor(code) { super('支付服务暂不可用'); this.code = code; }
}
function bytes(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new GatewayError('MISSING_' + label);
  if (value.includes('RSA PRIVATE KEY')) throw new GatewayError('PRIVATE_KEY_MUST_BE_PKCS8');
  try {
    return Uint8Array.from(atob(value.replace(/-----BEGIN [^-]+-----|-----END [^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  } catch { throw new GatewayError('INVALID_' + label); }
}
export function canonical(params) {
  return Object.keys(params).sort().filter(k => k !== 'sign' && params[k] !== '' && params[k] != null)
    .map(k => k + '=' + params[k]).join('&');
}
export function chinaTime(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 19).replace('T',' ');
}
// Parse the exact original value bytes, not a reserialized JSON object. Reject duplicate top-level keys.
export function signedEnvelope(raw, key) {
  const ws = () => { while (/\s/.test(raw[i] ?? '') && i < raw.length) i++; };
  let i = 0;
  const str = () => {
    if (raw[i] !== '"') throw new GatewayError('INVALID_ENVELOPE');
    const start = i++;
    while (i < raw.length) {
      const c = raw[i++];
      if (c === '\\') i++;
      else if (c === '"') return JSON.parse(raw.slice(start, i));
    }
    throw new GatewayError('INVALID_ENVELOPE');
  };
  const val = () => {
    ws();
    const start = i;
    if (raw[i] === '"') str();
    else if (raw[i] === '{' || raw[i] === '[') {
      const stack = [raw[i++] === '{' ? '}' : ']'];
      while (stack.length && i < raw.length) {
        if (raw[i] === '"') { str(); continue; }
        const c = raw[i++];
        if (c === '{' || c === '[') stack.push(c === '{' ? '}' : ']');
        if (c === '}' || c === ']') {
          if (stack.pop() !== c) throw new GatewayError('INVALID_ENVELOPE');
        }
      }
      if (stack.length) throw new GatewayError('INVALID_ENVELOPE');
    } else {
      while (i < raw.length && !/[\s,}]/.test(raw[i])) i++;
    }
    const part = raw.slice(start, i);
    JSON.parse(part);
    return part;
  };
  ws();
  if (raw[i++] !== '{') throw new GatewayError('INVALID_ENVELOPE');
  const seen = new Map();
  ws();
  while (raw[i] !== '}') {
    ws(); const name = str(); ws();
    if (raw[i++] !== ':' || seen.has(name)) throw new GatewayError('INVALID_ENVELOPE');
    seen.set(name, val()); ws();
    if (raw[i] === '}') break;
    if (raw[i++] !== ',') throw new GatewayError('INVALID_ENVELOPE');
    ws(); if (raw[i] === '}') throw new GatewayError('INVALID_ENVELOPE');
  }
  i++; ws();
  if (i !== raw.length || !seen.has('sign')) throw new GatewayError('INVALID_ENVELOPE');
  const name = seen.has(key) ? key : 'error_response';
  if (!seen.has(name) || (seen.has(key) && seen.has('error_response'))) throw new GatewayError('INVALID_ENVELOPE');
  return { body: seen.get(name), signature: JSON.parse(seen.get('sign')), isError: name === 'error_response' };
}
export async function callAlipay(env, method, biz, fetcher = fetch) {
  if (!['charge.query','purchase.consult','purchase.create'].includes(method)) throw new GatewayError('UNSUPPORTED_METHOD');
  let privateKey, publicKey;
  try {
    privateKey = await crypto.subtle.importKey('pkcs8', bytes(env.ALIPAY_PRIVATE_KEY,'PRIVATE_KEY'), RSA, false, ['sign']);
    publicKey = await crypto.subtle.importKey('spki', bytes(env.ALIPAY_PUBLIC_KEY,'PUBLIC_KEY'), RSA, false, ['verify']);
  } catch(e) { throw new GatewayError(e instanceof GatewayError ? e.code : 'KEY_FORMAT'); }
  const p = {app_id: APP, method: PREFIX + method, charset:'utf-8', format:'JSON',
    sign_type:'RSA2', timestamp:chinaTime(), version:'1.0', biz_content:JSON.stringify(biz)};
  const signature = await crypto.subtle.sign(RSA, privateKey, encoder.encode(canonical(p)));
  p.sign = btoa(String.fromCharCode(...new Uint8Array(signature)));
  let raw;
  try {
    // Workers with this compatibility date only support manual/follow. Never forward signed data.
    const response = await fetcher('https://openapi.alipay.com/gateway.do', {
      method:'POST', redirect:'manual', body:new URLSearchParams(p),
      headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},
      signal:AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new GatewayError('GATEWAY_HTTP_' + response.status);
    raw = await response.text();
  } catch(e) {
    if (e instanceof GatewayError) throw e;
    throw new GatewayError(['TimeoutError','AbortError'].includes(e?.name) ? 'GATEWAY_TIMEOUT' : 'GATEWAY_UNREACHABLE');
  }
  if (raw.length > 250_000) throw new GatewayError('INVALID_ENVELOPE');
  let envl;
  try {
    envl = signedEnvelope(raw, p.method.replaceAll('.','_') + '_response');
    if (!await crypto.subtle.verify(RSA, publicKey, bytes(envl.signature,'SIGNATURE'), encoder.encode(envl.body))) {
      throw new GatewayError('SIGNATURE_INVALID');
    }
  } catch(e) { throw new GatewayError(e instanceof GatewayError ? e.code : 'SIGNATURE_INVALID'); }
  const body = JSON.parse(envl.body);
  if (envl.isError || body.code !== '10000') {
    const code = typeof body.sub_code === 'string' ? body.sub_code : String(body.code ?? 'UNKNOWN');
    throw new GatewayError(/^[a-zA-Z0-9._-]{1,128}$/.test(code) ? code : 'GATEWAY_ERROR');
  }
  return body;
}
const durations = {WEEK:'一周',MONTH:'一个月',QUARTER:'三个月',YEAR:'一年'};
export function catalog(body) {
  const options = Array.isArray(body.charging_options) ? body.charging_options.filter(o =>
    typeof o.sku_id === 'string' && typeof o.display_name === 'string' &&
    typeof o.price === 'string' && /^\d{1,8}(\.\d{1,2})?$/.test(o.price) &&
    Object.hasOwn(durations,o.duration_period)
  ).map(o => ({id:o.sku_id, name:o.display_name, price:o.price, period:durations[o.duration_period]})) : [];
  return {enabled:body.capability_status === 'ENABLED' && body.billing_mode === 'ONE_TIME_DURATION' && options.length > 0,
    name: typeof body.product_name === 'string' ? body.product_name : '八步赶蝉工具会员', options};
}
function shanghaiDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(v)) return NaN;
  const t = Date.parse(v.replace(' ','T')+'+08:00');
  return Number.isFinite(t) && chinaTime(new Date(t)) === v ? t : NaN;
}
function officialLink(value, type) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const u = new URL(value);
    const official = ['alipay.com','alipayobjects.com'].some(domain => u.hostname === domain || u.hostname.endsWith('.'+domain));
    if (u.protocol === 'https:' && official && !u.username && !u.password && !u.port) return value;
    if (type === 'purchase' && u.protocol === 'alipays:' && u.hostname === 'platformapi' && u.pathname === '/startapp' && !u.username && !u.password) return value;
  } catch {}
  return null;
}
export function entitlement(body, now = Date.now(), allowPurchase = false) {
  if (body.decision === 'ALLOW') {
    const start = shanghaiDate(body.valid_from), end = shanghaiDate(body.valid_until);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > now || end <= now || end <= start) {
      return {decision:'UNAVAILABLE', active:false};
    }
    return {decision:'ALLOW', active:true, validFrom:body.valid_from, validUntil:body.valid_until};
  }
  if (body.decision === 'PURCHASE_REQUIRED' && body.capability_status === 'ENABLED') {
    const purchaseUrl = allowPurchase ? officialLink(body.purchase_url,'purchase') : null;
    const qrUrl = allowPurchase ? officialLink(body.purchase_qr_code,'qr') : null;
    return {decision:'PURCHASE_REQUIRED', active:false, purchaseUrl, qrUrl};
  }
  return {decision:body.decision === 'DENY' ? 'DENY' : 'UNAVAILABLE', active:false};
}
