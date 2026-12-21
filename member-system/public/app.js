'use strict';
const $=id=>document.getElementById(id);
let member=null, sales=false, status=null, pending=false, clientReady=false;
const returning=location.pathname==='/purchase-return';
const continuation='babuchan:pending-connect';
let params=new URLSearchParams(location.search);
// Alipay can bring the same tab back to /purchase-return. Keep only the
// public connection arguments, never a session, verifier or payment link.
if(returning){
  try {
    const saved=JSON.parse(sessionStorage.getItem(continuation));
    if(saved && Date.now()-saved.at<1800000)params=new URLSearchParams(saved.query);
  } catch {}
}
const connecting=location.pathname==='/connect'||(returning&&params.has('code_challenge'));
let expiryTimer, plans=[], selected=null, planState='loading';
function drawPlans(){
  const active=status?.active;
  const eligible=member&&status?.decision==='PURCHASE_REQUIRED';
  const can=eligible&&sales;
  say('salesBadge',active?'会员有效':planState==='error'?'待刷新':planState==='loading'?'查询中':!sales?'暂停销售':eligible?'可选购':'套餐一览');
  const hint=active?'当前会员到 '+status.validUntil+'（北京时间），到期后可重新选购，不自动扣费。':can?'点击套餐选择时长，再点击下方按钮前往支付宝。':!member?'登录后可查看权益和选购。':'请确认当前会员状态。';
  say('catalogHint',hint+(planState==='error'?' 套餐价格加载失败，请重试。':planState==='closed'?' 暂停新购。':''));
  set('retryPlans',planState==='error'||planState==='closed'||(!$('genericBuy').hidden&&can));
  for(const card of $('tiers').children){
    card.disabled=!can||pending;
    card.setAttribute('aria-pressed',String(selected?.id===card.dataset.id));
  }
  set('buy',!!can);$('buy').disabled=!selected||pending;
  say('buy',selected?'支付宝购买 · '+selected.name+' ¥'+selected.price:'请先选择套餐');
  if(!can)set('genericBuy',false);
}


async function api(path,body){
  const opts={credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)};
  if(body!==undefined){opts.method='POST';opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(body);}
  const r=await fetch(path,opts);const data=await r.json();
  if(!r.ok)throw new Error(data.error||'操作未完成，请稍后重试。');
  return data;
}
function say(id,msg=''){ $(id).textContent=msg; }
function set(el,visible){$(el).hidden=!visible;}
function controls(){
  const ready=!!member;
  if(clientReady)say('connectMessage',!ready?'登录后即可连接。':status?.decision==='PURCHASE_REQUIRED'?'还有免费使用日可以直接返回，已用完可在下方选购。':'');
  drawPlans();
  $('authorize').disabled=!ready||!clientReady||pending;
  $('logout').disabled=pending; $('genericBuy').disabled=pending;
  $('refresh').disabled=!member||pending;
  $('checkAgain').disabled=!member||pending;
}
function renderMember(value){
  clearTimeout(expiryTimer);set('qrBackup',false);say('buyMessage','');
  $('payLink').removeAttribute('href');$('qrLink').removeAttribute('href');$('qrImage').removeAttribute('src');
  set('rotateForm',false);$('oldKey').value='';
  selected=null;member=value;status=null;set('signedIn',!!value);set('signedOut',!value);
  say('accountBadge',value?'已登录':'未登录');
  if(value)say('memberName',value.name);
  set('keyPanel',false);say('newKey','');
  say('statusBadge',value?'待查询':'待登录');say('statusHeading',value?'查询会员权益':'登录后查询权益');say('statusDetail','付费有效期以支付宝为准，不自动续费。');
  set('dates',false);set('checkout',false);controls();
}
function showKey(key){
  say('newKey',key.match(/.{1,6}/g).join('-'));set('keyPanel',true);controls();
}
$('saveKey').onclick=()=>{
  if(!member||!$('newKey').textContent)return;
  const contents='八步赶蝉 · 恢复文件 v1\n'+member.name+'\n'+$('newKey').textContent+'\n仅供本人重设密码，请勿分享。更新恢复码后这份备份失效。';
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([contents],{type:'text/plain;charset=utf-8'}));
  link.download='八步赶蝉-恢复文件-'+new Date().toISOString().slice(0,10)+'.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  say('accountMessage','请检查下载目录，在安全位置保管这份明文备份。');
};
$('importKey').onclick=()=>$('keyFile').click();
$('keyFile').onchange=async()=>{
  const file=$('keyFile').files[0];
  if(!file)return;
  $('keyFile').value='';
  try{
    if(file.size>2048)throw Error();
    const [header,name,code]=(await file.text()).split(/\r?\n/);
    if(header!=='八步赶蝉 · 恢复文件 v1'||!code||! /^(?:[A-HJ-NP-Z2-9]{6}-){3}[A-HJ-NP-Z2-9]{6}$|^bbm_[A-Za-z0-9_-]{43}$/.test(code))throw Error();
    $('name').value=name;$('recovery').value=code;say('accountMessage','已读取备份，请设置新密码。');
  }catch{$('recovery').value='';say('accountMessage','未识别到恢复码，请选择本站下载的 TXT 备份。');}
};
function displayStatus(result){
  if(result.active){selected=null;say('buyMessage','');}
  status=result;set('dates',!!result.active);say('statusMessage','');
  clearTimeout(expiryTimer);
  if(result.active){
    const delay=Date.parse(result.validUntil.replace(' ','T')+'+08:00')-Date.now();
    if(delay>0&&delay<2147483000)expiryTimer=setTimeout(refresh,delay+1000);
    say('statusBadge','有效会员');say('statusHeading','会员权益已生效');say('statusDetail','你可使用已接入的会员服务。');say('validFrom',result.validFrom);say('validUntil',result.validUntil);set('checkout',false);set('returnHint',false);}
  else if(result.decision==='PURCHASE_REQUIRED'){say('statusBadge','未生效');say('statusHeading','暂无有效会员');say('statusDetail','可在下方选择支付宝购买。已付款请刷新状态，切勿重复付款。');}
  else {say('statusBadge','待确认');say('statusHeading','当前权益不可用');say('statusDetail','请稍后刷新，勿重复付款。');set('checkout',false);}
  controls();
}
async function refresh(){
  if(!member||pending)return;
  if(planState==='error')void loadCatalog();
  pending=true;controls();say('statusMessage','正在查询会员权益…');
  try{const data=await api('/api/status');displayStatus(data);return data;}
  catch(e){status=null;set('dates',false);set('checkout',false);say('statusBadge','待确认');say('statusHeading','支付状态暂未确认');say('statusDetail','请稍后刷新。');say('statusMessage',e.message);}
  finally{pending=false;controls();}
}
async function loadCatalog(){
  planState='loading';sales=false;selected=null;set('checkout',false);set('setupNotice',false);
  $('tiers').replaceChildren();controls();
  try{
    const data=await api('/api/catalog');plans=data.options;
    sales=data.enabled&&plans.length>0;planState=sales?'open':'closed';
    for(const option of plans){
      const card=document.createElement('button');card.type='button';card.className='tier';card.dataset.id=option.id;
      for(const [cls,text] of [['label',option.name],['price','¥'+option.price],['period',option.period]]){
        const span=document.createElement('span');span.className=cls;span.textContent=text;card.append(span);
      }
      card.onclick=()=>{selected=option;set('checkout',false);say('buyMessage','');controls();};
      $('tiers').append(card);
    }
  }catch{sales=false;planState='error';}
  controls();
}
$('retryPlans').onclick=loadCatalog;
function selectTab(login,restore=false){
  set('registerForm',!login);set('loginForm',login);set('restore',restore);
  $('recovery').required=restore;
  $('reveal').checked=false;$('password').type='password';
  $('registerForm').reset();$('key').value='';
  say('start',restore?'重设密码并登录':'创建账号');
  $('tabRegister').classList.toggle('active',!login);$('tabLogin').classList.toggle('active',login);say('accountMessage','');
}
$('tabLogin').onclick=()=>selectTab(true);
$('tabRegister').onclick=()=>selectTab(false);
$('forgot').onclick=()=>{selectTab(false,true);$('name').value=$('loginName').value};
$('reveal').onchange=()=>$('password').type=$('reveal').checked?'text':'password';
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
async function credential(name,password,creating=false){
  const enc=new TextEncoder();
  if(creating&&Array.from(password.normalize('NFC')).length<15)throw Error('请至少输入 15 个字符，可使用一句话。');
  const salt=creating?encode(crypto.getRandomValues(new Uint8Array(32))):(await api('/api/salt',{name})).salt;
  const key=await crypto.subtle.importKey('raw',enc.encode(password.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  const proof=encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:600000,hash:'SHA-256'},key,256));
  return {name,salt,proof};
}
async function submit(form,fn){
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;say('accountMessage','处理中…');
  try{await fn();say('accountMessage','');}catch(e){say('accountMessage',e.message);}
  finally{btn.disabled=false;}
}
$('registerForm').onsubmit=e=>{
  e.preventDefault();
  submit(e.target,async()=>{
    const restoring=!$('restore').hidden;
    const input=await credential($('name').value,$('password').value,true);
    if(restoring)input.recovery=$('recovery').value.trim();
    const data=await api(restoring?'/api/recover':'/api/register',input);
    e.target.reset();renderMember(data.member);showKey(data.recoveryCode);await refresh();
  });
};
$('loginForm').onsubmit=e=>{
  e.preventDefault();
  submit(e.target,async()=>{
    const data=await api('/api/login',await credential($('loginName').value,$('key').value));
    e.target.reset();renderMember(data.member);await refresh();
  });
};
$('copyKey').onclick=async()=>{try{await navigator.clipboard.writeText($('newKey').textContent);say('accountMessage','已复制，请存入密码管理器。');}catch{say('accountMessage','请手动选中并复制恢复码。');}};
$('confirmKey').onclick=()=>{say('newKey','');set('keyPanel',false);say('accountMessage','')};
$('logout').onclick=async()=>{try{await api('/api/logout',{});renderMember(null);selectTab(true);say('accountMessage','已退出登录。');}catch(e){say('accountMessage',e.message);}};
$('showRotate').onclick=()=>set('rotateForm',$('rotateForm').hidden);
$('rotateForm').onsubmit=e=>{
  e.preventDefault();
  submit(e.target,async()=>{
    const r=await api('/api/rotate',await credential(member.name,$('oldKey').value));
    e.target.reset();set('rotateForm',false);showKey(r.recoveryCode);
  });
};
$('refresh').addEventListener('click',refresh);$('checkAgain').addEventListener('click',refresh);
$('buy').onclick=()=>checkout(selected);
$('genericBuy').onclick=()=>checkout(null);
async function checkout(plan){
  if(!member||!sales||pending)return;pending=true;controls();say('buyMessage','正在获取支付宝购买入口…');
  try{
    set('checkout',false);set('genericBuy',false);
    let payload={},storage;
    if(plan){
      storage='planReq:'+member.id+':'+plan.id;
      const old=JSON.parse(localStorage.getItem(storage)||'null');
      const requestId=old&&Date.now()-old.at<300000?old.id:crypto.randomUUID();
      localStorage.setItem(storage,JSON.stringify({id:requestId,at:Date.now()}));
      payload={skuId:plan.id,expectedPrice:plan.price,requestId};
    }
    const result=await api('/api/buy',payload);
    if(storage)localStorage.removeItem(storage);
    displayStatus(result);
    if(plan&&!result.active&&result.skuId!==plan.id)throw Error('未能确认指定套餐，请刷新后重试。');
    say('payTitle',plan?'请在支付宝确认 '+plan.name+' ¥'+plan.price:'请在支付宝选择档位并确认金额');
    if(result.active){say('buyMessage','你已拥有有效会员，无需重复购买。');return;}
    if(!result.purchaseUrl&&!result.qrUrl){set('genericBuy',!!plan);say('buyMessage','暂时无法购买，请稍后刷新。');return;}
    set('checkout',true);
    set('payLink',!!result.purchaseUrl);$('payLink').removeAttribute('href');if(result.purchaseUrl)$('payLink').href=result.purchaseUrl;
    set('qrLink',!!result.qrUrl);$('qrLink').removeAttribute('href');if(result.qrUrl)$('qrLink').href=result.qrUrl;
    // Some official QR entries are images; if it is a landing page the link remains available.
    set('qrBackup',false);set('qrImage',false);$('qrImage').removeAttribute('src');
    if(result.qrUrl&&new URL(result.qrUrl).hostname==='mobilecodec.alipay.com'){$('qrImage').src=result.qrUrl;set('qrImage',true);}
    else showBackup();
    say('buyMessage','');$('checkout').scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(e){say('buyMessage',e.message);set('genericBuy',!!plan);set('retryPlans',true);}
  finally{pending=false;controls();}
}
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
$('authorize').addEventListener('click',async()=>{try{const data=await api('/api/connect',{client_id:params.get('client_id'),redirect_uri:params.get('redirect_uri'),state:params.get('state'),code_challenge:params.get('code_challenge')});try{sessionStorage.removeItem(continuation)}catch{}location.assign(data.redirect);}catch(e){say('connectMessage',e.message);}});
async function boot(){
  void loadCatalog();
  try{const result=await api('/api/me');renderMember(result.member);}catch(e){say('accountMessage',e.message);}

  if(connecting){

    set('connectPanel',true);
    try{const c=await api('/api/client?'+new URLSearchParams({client_id:params.get('client_id')||'',redirect_uri:params.get('redirect_uri')||''}));say('clientName',c.name+' 想要连接你的八步赶蝉会员账号。');clientReady=true;
      if(!returning){
        const query=new URLSearchParams();
        for(const key of ['client_id','redirect_uri','state','code_challenge'])query.set(key,params.get(key)||'');
        try{sessionStorage.setItem(continuation,JSON.stringify({query:query.toString(),at:Date.now()}));}catch{}
      }}catch(e){say('connectMessage',e.message);}
    controls();
  }
  if(member){
    if(returning){
      set('returnHint',true);
      for(const delay of [0,2500,5000,8000]){if(delay)await new Promise(r=>setTimeout(r,delay));if((await refresh())?.active)break;}
    }else await refresh();
  }else if(returning){selectTab(true);say('accountMessage','请登录购买时使用的账号，再查询支付结果。');}
}
boot();
