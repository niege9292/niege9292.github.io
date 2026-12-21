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
  const gate=document.querySelector('main');
  const meterKey='babuchan:guest-days:v1';
  // Browser-local courtesy allowance. Do not store tool names or user input.
  // Use the same calendar as the membership center, never slide a day forward
  // for a reload, a different tool or a tab left open overnight.
  const day=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  function days(){
    try{
      const list=JSON.parse(localStorage.getItem(meterKey)||'[]');
      return [...new Set(list.filter(v=>typeof v==='string'&&v.slice(0,7)===day().slice(0,7)))];
    }catch{return []}
  }
  const available=()=>days().length<3||days().includes(day());
  function record(){
    try{
      const used=days();
      if(!used.includes(day())&&used.length<3)localStorage.setItem(meterKey,JSON.stringify([...used,day()]));
    }catch{/* A blocked storage preference must not break the tool. */}
  }
  function render(html,guest){
    document.open();
    if(guest){
      window.addEventListener('babu:used',record);
      document.addEventListener('click',e=>{
        const target=e.target.closest('a[download],button,input,select,a[href]');
        if(!target||target.closest('header.top,footer.footer,[data-account]'))return;
        if(target.matches('a[download][href]'))return record();
        if(!e.isTrusted)return;
        if(tool.includes('quota-returned/')||/^apps\/(inkloom|time-into-story|suishou-studio)\//.test(tool)){
          if(target.matches('button,select,input[type=submit]')||target.closest('main'))record();
        }
      },true);
      document.addEventListener('input',e=>{
        if(e.isTrusted&&tool.startsWith('apps/'))record();
      },true);
    }
    document.write(html);document.close();
    window.addEventListener('pageshow',e=>{if(e.persisted&&!guest)location.reload();});
  }
  function promptUser(message,label,action){
    if(tool.includes('video-file-saver/'))message+=t(' 会员无法解除视频来源的下载限制。',' Membership does not override source restrictions.');
    gate.hidden=false;msg.textContent=message;btn.textContent=label;btn.hidden=false;btn.onclick=action;
  }
  async function connect(back){
    try{
      btn.disabled=true;
      const code_verifier=random(),state=random();
      const code_challenge=base64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code_verifier)));
      sessionStorage.setItem(pending,JSON.stringify({code_verifier,state,url:typeof back==='string'?back:(tool?location.href:site+'/')}));
      location.assign(center+'/connect?'+new URLSearchParams({client_id,redirect_uri,state,code_challenge}));
    }catch{btn.disabled=false;msg.textContent=t('请允许浏览器保存本站数据后重试。','Allow site storage and try again.');}
  }
  const signin=()=>promptUser(t('本月已用满 3 个免费使用日，下月自动恢复。现在想继续用，可以登录后开通会员，不自动续费。','Your three free days are used up for this month. Sign in to use a membership or choose a plan. No automatic billing.'),t('登录或开通会员','Sign in or view plans'),connect);
  try{
    if(!tool){
      const q=new URLSearchParams(location.search);
      history.replaceState(null,'','/member/');
      if(q.has('start')){
        const back=new URL(q.get('back')||'/',site);
        if(back.origin!==site||back.pathname.startsWith('/member/'))throw Error();
        await connect(back.href);return;
      }
      const saved=JSON.parse(sessionStorage.getItem(pending)||'null');
      if(!saved||saved.state!==q.get('state')||!q.get('code')||new URL(saved.url).origin!==site)throw Error();
      sessionStorage.removeItem(pending);
      const r=await fetch(center+'/api/exchange',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:q.get('code'),client_id,redirect_uri,code_verifier:saved.code_verifier}),signal:AbortSignal.timeout(15000)});
      if(!r.ok)throw Error();
      const result=await r.json();
      if(!result.access_token)throw Error();
      localStorage.setItem(key,result.access_token);
      localStorage.setItem("babuchan:expires",String(Date.now()+result.expires_in*1000));
      location.replace(saved.url);return;
    }
    const guestPage=document.getElementById('guest-page');
    const guest=guestPage&&available();
    let token;
    try{token=localStorage.getItem(key)}catch{}
    if(guest)return render(JSON.parse(guestPage.textContent),true);
    gate.hidden=false;
    if(!token)return signin();
    const r=await fetch(center+'/api/entitlement?tool='+encodeURIComponent(tool),{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(r.status===401){localStorage.removeItem(key);localStorage.removeItem('babuchan:expires');return signin();}
    if(!r.ok)throw Error();
    const result=await r.json();
    if(result.decision==='PURCHASE_REQUIRED')return promptUser(t('本月免费使用日已用完。开通会员后即可继续，已付款可刷新本页。','Free days used up. Choose a membership or refresh after payment.'),t('前往会员中心','Membership'),connect);
    if(!result.active||result.decision!=='ALLOW'||!result.html)throw Error();
    // Only the trusted build served by the membership backend supplies HTML.
    render(result.html,false);
  }catch{
    promptUser(t('暂时无法验证会员状态。请检查网络或重新连接，无需重复付费。','Could not verify access. Check your connection and retry.'),t('重新连接','Reconnect'),connect);
  }
})();
