'use strict';
const $=id=>document.getElementById(id);
let member=null, sales=false, status=null, pending=false, keyPending=false, clientReady=false;
const connecting=location.pathname==='/connect';
const params=new URLSearchParams(location.search);
const testing=params.get('test')==='1';
if(testing){
  set('testNotice',true);$('skipTrial').required=true;
  say('start','创建实测账号');
  say('lead','真实支付测试入口。只影响新建的测试账号，已有账号的试用期不变。');
}
let expiryTimer;
let returning=location.pathname==='/purchase-return';
async function api(path,body){
  const opts={credentials:'same-origin',cache:'no-store'};
  if(body!==undefined){opts.method='POST';opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(body);}
  const r=await fetch(path,opts);const data=await r.json();
  if(!r.ok)throw new Error(data.error||'操作未完成，请稍后重试。');
  return data;
}
function say(id,msg=''){ $(id).textContent=msg; }
function set(el,visible){$(el).hidden=!visible;}
function controls(){
  const active=!!member&&!!status?.active;
  const ready=active&&!keyPending;
  if(clientReady)say('connectMessage',ready?'':keyPending?'请先保存上方登录密钥。':!member?'请先登录或注册账号。':status?.decision==='PURCHASE_REQUIRED'?'请在下方购买会员后刷新权益。':'正在确认会员权益。');
  set('buy',!!member&&!active&&status?.decision==='PURCHASE_REQUIRED');
  $('buy').disabled=!member||!sales||pending||keyPending||status?.decision!=='PURCHASE_REQUIRED';
  $('buy').textContent=!member?'登录后购买':keyPending?'请先保存密钥':status?.active?'会员已生效':!sales?'暂未开放购买':status?.decision==='PURCHASE_REQUIRED'?'支付宝购买会员':'请先刷新会员状态';
  $('authorize').disabled=!ready||!clientReady||pending;
  $('refresh').disabled=!member||pending;
  $('checkAgain').disabled=!member||pending;
}
function renderMember(value){
  clearTimeout(expiryTimer);set('qrBackup',false);say('buyMessage','');
  $('payLink').removeAttribute('href');$('qrLink').removeAttribute('href');$('qrImage').removeAttribute('src');
  set('rotateForm',false);$('oldKey').value='';
  member=value;status=null;set('signedIn',!!value);set('signedOut',!value);
  say('accountBadge',value?'已登录':'未登录');
  if(value)say('memberName',value.name);
  say('statusBadge',value?'待查询':'待登录');say('statusHeading',value?'查询会员权益':'登录后查询权益');say('statusDetail','试用从注册时开始，付费有效期以支付宝为准。');
  set('dates',false);set('checkout',false);controls();
}
function showKey(key){
  keyPending=true;say('newKey',key);set('keyPanel',true);controls();
}
function displayStatus(result){
  status=result;set('dates',!!result.active);say('statusMessage','');
  clearTimeout(expiryTimer);
  if(result.decision==='TRIAL'){
    say('statusBadge','免费试用');say('statusHeading','试用还剩 '+Math.ceil(result.remainingSeconds/86400)+' 天');
    say('statusDetail','到期后可自行购买，不会自动扣费。');say('validFrom',result.validFrom);say('validUntil',result.validUntil);
    set('checkout',false);set('returnHint',false);
    expiryTimer=setTimeout(refresh,Math.min(3600,result.remainingSeconds)*1000+500);
  }else if(result.active){say('statusBadge','有效会员');say('statusHeading','会员权益已生效');say('statusDetail','你可使用已接入的会员服务。');say('validFrom',result.validFrom);say('validUntil',result.validUntil);set('checkout',false);set('returnHint',false);}
  else if(result.decision==='PURCHASE_REQUIRED'){say('statusBadge','未生效');say('statusHeading','暂无有效会员');say('statusDetail','可在下方选择支付宝购买。已付款请刷新状态，切勿重复付款。');}
  else {say('statusBadge','待确认');say('statusHeading','当前权益不可用');say('statusDetail','请稍后刷新，勿重复付款。');set('checkout',false);}
  controls();
}
async function refresh(){
  if(!member||pending)return;
  pending=true;controls();say('statusMessage','正在查询会员权益…');
  try{const data=await api('/api/status');displayStatus(data);return data;}
  catch(e){status=null;set('dates',false);set('checkout',false);say('statusBadge','待确认');say('statusHeading','支付状态暂未确认');say('statusDetail','请稍后刷新。');say('statusMessage',e.message);}
  finally{pending=false;controls();}
}
async function loadCatalog(){
  try{
    const data=await api('/api/catalog');sales=data.enabled;
    if(data.options.length){const root=$('tiers');root.replaceChildren();for(const option of data.options){
      const a=document.createElement('article');a.className='tier';
      const p=document.createElement('p');p.textContent=option.name;
      const price=document.createElement('div');price.className='price';price.textContent='¥'+option.price;
      const period=document.createElement('span');period.textContent=option.period;a.append(p,price,period);root.append(a);
    }say('catalogHint','当前档位由支付宝实时返回。');}
    if(sales){set('setupNotice',false);say('salesBadge','可购买');}
    else {say('setupNotice',data.live?'已连接支付宝，销售暂未开启。':'商品暂不可售。');say('salesBadge','尚未开放');}
  }catch(e){sales=false;say('catalogHint','当前展示已配置的参考档位，实时价格尚未确认。');say('setupNotice','暂未连接支付宝收款服务，购买功能未开放。');}
  controls();
}
function selectTab(login){
  set('registerForm',!login);set('loginForm',login);
  $('tabRegister').classList.toggle('active',!login);$('tabLogin').classList.toggle('active',login);say('accountMessage','');
}
$('tabLogin').addEventListener('click',()=>selectTab(true));
$('tabRegister').addEventListener('click',()=>selectTab(false));
async function submit(form,fn){
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;say('accountMessage','处理中…');
  try{await fn();say('accountMessage','');}catch(e){say('accountMessage',e.message);}
  finally{btn.disabled=false;}
}
$('registerForm').addEventListener('submit',e=>{e.preventDefault();submit(e.target,async()=>{const data=await api('/api/register',{name:$('name').value,skipTrialForTest:testing&&$('skipTrial').checked});renderMember(data.member);showKey(data.loginKey);$('name').value='';await refresh();});});
$('loginForm').addEventListener('submit',e=>{e.preventDefault();submit(e.target,async()=>{const data=await api('/api/login',{key:$('key').value.trim()});$('key').value='';renderMember(data.member);await refresh();});});
$('copyKey').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('newKey').textContent);say('accountMessage','已复制，请保存到安全的密码管理器。');}catch{say('accountMessage','请手动选中并复制密钥。');}});
$('confirmKey').addEventListener('click',()=>{keyPending=false;say('newKey','');set('keyPanel',false);say('accountMessage','');controls();});
window.addEventListener('beforeunload',e=>{if(keyPending){e.preventDefault();e.returnValue='';}});
$('logout').addEventListener('click',async()=>{if(keyPending){say('accountMessage','请先保存密钥。');return;}try{await api('/api/logout',{});renderMember(null);say('accountMessage','已退出登录。');}catch(e){say('accountMessage',e.message);}});
$('showRotate').addEventListener('click',()=>{set('rotateForm',$('rotateForm').hidden);});
$('rotateForm').addEventListener('submit',e=>{e.preventDefault();submit(e.target,async()=>{const r=await api('/api/rotate',{key:$('oldKey').value.trim()});$('oldKey').value='';set('rotateForm',false);showKey(r.loginKey);});});
$('refresh').addEventListener('click',refresh);$('checkAgain').addEventListener('click',refresh);
$('buy').addEventListener('click',async()=>{
  if(!member||!sales||pending||keyPending)return;pending=true;controls();say('buyMessage','正在获取支付宝购买入口…');
  try{
    const result=await api('/api/buy',{});displayStatus(result);
    if(result.active){say('buyMessage','你已拥有有效会员，无需重复购买。');return;}
    if(!result.purchaseUrl&&!result.qrUrl){say('buyMessage','暂时无法购买，请稍后刷新。');return;}
    set('checkout',true);
    set('payLink',!!result.purchaseUrl);$('payLink').removeAttribute('href');if(result.purchaseUrl)$('payLink').href=result.purchaseUrl;
    set('qrLink',!!result.qrUrl);$('qrLink').removeAttribute('href');if(result.qrUrl)$('qrLink').href=result.qrUrl;
    // Some official QR entries are images; if it is a landing page the link remains available.
    set('qrBackup',false);set('qrImage',false);$('qrImage').removeAttribute('src');
    if(result.qrUrl&&new URL(result.qrUrl).hostname==='mobilecodec.alipay.com'){$('qrImage').src=result.qrUrl;set('qrImage',true);}
    else showBackup();
    say('buyMessage','');$('checkout').scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(e){say('buyMessage',e.message);}
  finally{pending=false;controls();}
});
function showBackup(){
  set('qrImage',false);
  if(!status?.purchaseUrl||!window.qrcode)return;
  try{
    const qr=window.qrcode(0,'M');
    qr.addData(status.purchaseUrl,'Byte');qr.make();
    const count=qr.getModuleCount(),canvas=$('qrBackup'),scale=6;
    canvas.width=canvas.height=(count+8)*scale;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';
    for(let y=0;y<count;y++)for(let x=0;x<count;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
    set('qrBackup',true);
  }catch{say('buyMessage','请在手机上点击打开支付宝。');}
}
$('qrImage').addEventListener('error',showBackup);
$('authorize').addEventListener('click',async()=>{try{const data=await api('/api/connect',{client_id:params.get('client_id'),redirect_uri:params.get('redirect_uri'),state:params.get('state'),code_challenge:params.get('code_challenge')});location.assign(data.redirect);}catch(e){say('connectMessage',e.message);}});
async function boot(){
  const loading=loadCatalog();
  try{const result=await api('/api/me');renderMember(result.member);}catch(e){say('accountMessage',e.message);}
  await loading;
  if(connecting){
    set('connectPanel',true);
    try{const c=await api('/api/client?'+new URLSearchParams({client_id:params.get('client_id')||'',redirect_uri:params.get('redirect_uri')||''}));say('clientName',c.name+' 想要连接你的八步赶蝉会员账号。');clientReady=true;}catch(e){say('connectMessage',e.message);}
    controls();
  }
  if(member){
    if(returning){
      set('returnHint',true);
      for(const delay of [0,2500,5000,8000]){if(delay)await new Promise(r=>setTimeout(r,delay));if((await refresh())?.active)break;}
    }else await refresh();
  }else if(returning){say('accountMessage','请登录购买时使用的账号，再查询支付结果。');selectTab(true);}
}
boot();
