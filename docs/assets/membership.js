(async function(){
  'use strict';
  const center='https://babuchan-members.allangkang92.workers.dev';
  const site=location.origin, redirect_uri=site+'/member/', client_id='site';
  const key='babuchan:access', pending='babuchan:pending';
  const base64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const random=()=>base64(crypto.getRandomValues(new Uint8Array(32)));
  const msg=document.getElementById('member-message'),btn=document.getElementById('member-start');
  const tool=document.body.dataset.tool, en=document.documentElement.lang==='en';
  const t=(zh,eng)=>en?eng:zh;
  function promptUser(message,label,action){
    msg.textContent=message;btn.textContent=label;btn.hidden=false;btn.onclick=action;
  }
  async function connect(){
    try{
      btn.disabled=true;
      const code_verifier=random(),state=random();
      const code_challenge=base64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code_verifier)));
      sessionStorage.setItem(pending,JSON.stringify({code_verifier,state,url:location.href}));
      location.assign(center+'/connect?'+new URLSearchParams({client_id,redirect_uri,state,code_challenge}));
    }catch{btn.disabled=false;msg.textContent=t('请允许浏览器保存本站数据后重试。','Allow site storage and try again.');}
  }
  const signin=()=>promptUser(t('新账号免费试用 7 天，9 款工具共用。到期后自愿购买，不自动扣费。','Try all nine tools free for seven days. No automatic billing.'),t('开始免费试用 / 登录','Start trial or sign in'),connect);
  try{
    if(!tool){
      const q=new URLSearchParams(location.search);
      history.replaceState(null,'','/member/');
      const saved=JSON.parse(sessionStorage.getItem(pending)||'null');
      if(!saved||saved.state!==q.get('state')||!q.get('code')||new URL(saved.url).origin!==site)throw Error();
      sessionStorage.removeItem(pending);
      const r=await fetch(center+'/api/exchange',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:q.get('code'),client_id,redirect_uri,code_verifier:saved.code_verifier}),signal:AbortSignal.timeout(15000)});
      if(!r.ok)throw Error();
      const result=await r.json();
      if(!result.access_token)throw Error();
      localStorage.setItem(key,result.access_token);
      location.replace(saved.url);return;
    }
    const token=localStorage.getItem(key);
    if(!token)return signin();
    const r=await fetch(center+'/api/entitlement?tool='+encodeURIComponent(tool),{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(r.status===401){localStorage.removeItem(key);return signin();}
    if(!r.ok)throw Error();
    const result=await r.json();
    if(result.decision==='PURCHASE_REQUIRED')return promptUser(t('试用或会员已到期。已付款可刷新本页。','Your access has expired. Refresh after payment.'),t('前往会员中心','Membership'),()=>location.assign(center));
    if(!result.active||!['TRIAL','ALLOW'].includes(result.decision)||!result.html)throw Error();
    // Only the trusted build served by the membership backend supplies HTML.
    document.open();document.write(result.html);document.close();
    window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  }catch{
    promptUser(t('暂时无法验证会员状态。请检查网络或重新连接，无需重复付费。','Could not verify access. Check your connection and retry.'),t('重新验证','Retry'),()=>tool?location.reload():location.replace('/'));
  }
})();
