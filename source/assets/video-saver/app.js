'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const input=$('#video-url'), form=$('#download-form'), result=$('#result'), note=$('#status'), submit=$('#submit-button'), modal=$('#details'), inside=$('#inside');
const origin=document.querySelector('meta[name=video-service]')?.content || (location.hostname==='niege9292.github.io'?'https://shizhen-studio.congenialledge4.chatgpt.site':'');
const sites={
 wx:['微信视频号','视频号','weixin.qq.com'], red:['小红书','小红书','xiaohongshu.com','xhslink.com'],dy:['抖音','抖音','douyin.com','iesdouyin.com'],ks:['快手','快手','kuaishou.com','gifshow.com'],bili:['B 站','B 站','bilibili.com','b23.tv','bili2233.cn'],zh:['知乎','知乎','zhihu.com'],tk:['TikTok','TikTok','tiktok.com'],web:['网页视频','公开网页']
};
let platform='wx', pending, generation=0;
function el(tag,text,cl){const item=document.createElement(tag);if(text)item.textContent=text;if(cl)item.className=cl;return item}
function button(label,fn,cl){const item=el('button',label,cl);item.type='button';item.onclick=fn;return item}
function anchor(label,url,cl,save=false){const a=el('a',label,cl);a.href=url;if(save)a.download='';else{a.target='_blank';a.rel='noopener noreferrer'}return a}
function message(text='',cl=''){note.replaceChildren();note.hidden=!text;note.textContent=text;note.className=cl}
function reset(){generation++;pending?.abort();result.hidden=true;result.replaceChildren();message();submit.disabled=false;submit.lastElementChild.textContent='解析作品';form.removeAttribute('aria-busy')}
function showGuide(){
 inside.replaceChildren(el('h2','视频号的链接在哪里？'),$('#guide .lesson').cloneNode(true));
 inside.querySelector('a').onclick=()=>{modal.close();input.focus()};
 changeDevice(inside.querySelector('.lesson'),matchMedia('(max-width:740px)').matches?'phone':'mac');
 modal.showModal()
}
function changeDevice(area,device){
 for(const tab of area.querySelectorAll('[data-device]'))tab.setAttribute('aria-pressed',String(tab.dataset.device===device));
 for(const item of area.querySelectorAll('.phone,.mac'))item.hidden=!item.classList.contains(device)
}
document.addEventListener('click',event=>{
 const tab=event.target.closest('button[data-device]');if(tab)changeDevice(tab.closest('.lesson'),tab.dataset.device);
 if(event.target.closest('.gethelp'))showGuide()
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
function select(key){
 platform=key;const [title,short]=sites[key],wx=key==='wx';
 const tab=$('[data-p="'+key+'"]');
 all('[data-p]').forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));
 $('#platform-name').replaceChildren(tab.firstElementChild.cloneNode(true),document.createTextNode(title));
 $('#headline').textContent=title+'下载工具';
 document.title=$('#headline').textContent+' · 八步赶蝉';
 $('#intro').textContent=wx?'粘贴分享链接，查看可保存的素材。部分作品只能在微信打开。':key==='web'?'粘贴视频文件链接或包含视频的公开网页地址。':key==='bili'?'粘贴 B 站公开视频链接，分 P 视频请复制对应分集的网址。':'粘贴'+short+'公开作品链接，查看可下载的文件。';
 $('#tutorials').hidden=!wx;$('#guide').hidden=!wx;$('.quick-links .gethelp').hidden=!wx;
 if($('#wx-provider'))$('#wx-provider').hidden=!wx;
 $('#resolver-notice').hidden=key==='web'||key==='bili';
 $('.guide-link').href=wx?'#guide':'#faq';
 $('.guide-link').lastChild.textContent=wx?'使用教程':'常见问题';
 input.placeholder=wx?'粘贴分享链接或整段文案':'粘贴'+short+'链接或分享文字';
}
all('[data-p]').forEach(t=>t.onclick=()=>{reset();input.value='';resize();select(t.dataset.p);input.focus()});
function extract(text){
 const raw=text.trim().replace(/[\u200b-\u200d\ufeff]/g,'');
 const matches=raw.match(/https?:\/\/[^\s<>"'，。！、；）】《》“”]+/gi)||[];
 if(!matches.length){const bare=raw.match(/(?:^|[\s（【：])((?:[a-z\d-]+\.)+[a-z]{2,}\/[^\s<>，。！；）】》]+)/i);if(bare)matches.push('https://'+bare[1])}
 for(const item of matches){
   try{const u=new URL(item.replace(/[),.!?;\]}]+$/,''));if(!u.hostname.includes('.')||u.username||u.password)continue;
   const key=Object.keys(sites).find(k=>sites[k].slice(2).some(d=>u.hostname===d||u.hostname.endsWith('.'+d)))||'web';
   if(key==='wx'){
     const id=u.hostname==='channels.weixin.qq.com'&&u.pathname==='/finder-preview/pages/sph'
       ? u.searchParams.get('id') : u.hostname==='weixin.qq.com'&&u.pathname.match(/^\/sph\/([a-z0-9_-]{4,60})\/?$/i)?.[1];
     if(!id||!/^[a-z0-9_-]{4,60}$/i.test(id))continue;
     return {key,url:'https://weixin.qq.com/sph/'+id}
   }
   return {key,url:u.href}
   }catch{}
 }
}
function resize(){$('#clear').hidden=!input.value;input.style.height='auto';input.style.height=Math.min(100,input.scrollHeight)+'px'}
input.oninput=()=>{reset();resize();const x=extract(input.value);if(x&&x.key!==platform)select(x.key)};
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}};
$('#clear').onclick=()=>{input.value='';input.oninput();input.focus()};
$('#paste').onclick=async()=>{try{const text=await navigator.clipboard.readText();if(!text)throw Error();input.value=text.slice(0,12000);input.oninput();input.focus()}catch{input.focus();message('请在输入框里长按粘贴，电脑可用 ⌘V 或 Ctrl+V。')}};
const path=v=>typeof v==='string'&&/^\/download\/(?:source|image|bilibili)\/[\w.=?&-]+$/.test(v)?origin+v:'';
function previewImage(url){const img=el('img');img.src=url+'?view';img.alt='图片预览';img.onerror=()=>{img.replaceWith(el('p','图片已经失效，请重新解析。'))};inside.replaceChildren(el('h2','图片预览'),img);modal.showModal()}
// A share code opens the original post. Never present it as a media download.
function originalPost(source,reason){
 message();
 const area=el('div',null,'post-help'),info=el('div'),actions=el('div',null,'result-buttons');
 info.append(el('h3','这次没有取得可下载的视频'),el('p',reason),
   el('p','用微信扫码或打开原帖，点分享，查看是否有「保存视频」。没有这个选项时，请向作者索取原片。'));
 actions.append(anchor('打开原帖',source,'primary'),button('重试解析',()=>form.requestSubmit(),'ghost'));
 info.append(actions);
 if(window.qrcode){
   const qr=window.qrcode(0,'M');qr.addData(source,'Byte');qr.make();
   const size=qr.getModuleCount(),canvas=el('canvas'),g=canvas.getContext('2d');
   canvas.width=canvas.height=(size+8)*6;
   canvas.setAttribute('aria-label','用微信扫码打开原帖');
   g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);
   g.fillStyle='#111';for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(qr.isDark(y,x))g.fillRect(6*(x+4),6*(y+4),6,6);
   area.append(canvas);
 }
 area.append(info);result.replaceChildren(area);result.hidden=false;
}
function render(data,source){
 const download=path(data.download),cover=path(data.cover),images=(data.images||[]).map(path).filter(Boolean);
 if(!download&&!cover&&!images.length&&!data.metadataOnly)throw Error('没有找到可以保存的文件。');
 const bar=el('div',null,'bar');bar.append(el('span',[sites[platform][0],data.author].filter(Boolean).join(' / ')),anchor('查看原帖',source));
 result.replaceChildren(bar);result.hidden=false;
 const title=el('h3',(data.title?.length>78?data.title.slice(0,76)+'…':data.title)||'解析结果');
 result.append(title);
 if(data.title)bar.append(button('复制文案',async e=>{
   const target=e.currentTarget;
   try{await navigator.clipboard.writeText(data.title);target.textContent='已复制'}
   catch{title.textContent=data.title;getSelection().selectAllChildren(title);message('已选中文案，请手动复制。')}
 }));
 if(data.title?.length>78){const full=button('展开全文',()=>{title.textContent=data.title;full.remove()});bar.insertBefore(full,bar.lastChild)}
 const media=el('div',null,'media'), info=el('div'),actions=el('div',null,'result-buttons');
 if(cover){const img=el('img');img.src=cover+'?view';img.alt='作品封面';img.onerror=()=>img.hidden=true;img.onclick=()=>previewImage(cover);media.append(img)}
 if(download){
   const meta=el('p'),facts=[data.format?.toUpperCase(),data.quality,data.size?(data.size/1e6).toFixed(2)+' MB':''].filter(Boolean);
   meta.textContent=facts.join(' · ');info.append(meta);
   actions.append(anchor('下载视频',download,'primary',true));
   if(data.format==='mp4'){
     const preview=button('预览视频',()=>{
       const video=el('video');if(origin)video.crossOrigin='anonymous';video.controls=true;video.playsInline=true;video.preload='metadata';
       video.onloadedmetadata=()=>{if(video.videoWidth)meta.textContent=[...facts,video.videoWidth+' × '+video.videoHeight].join(' · ')};
       video.onerror=()=>{video.replaceWith(el('p','当前浏览器无法预览。请尝试直接下载或重新解析。'))};
       video.src=download+'?view';inside.replaceChildren(el('h2','视频预览'),video);modal.showModal();
       modal.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();inside.replaceChildren()},{once:true})
     });actions.append(preview)
   }
 }else if(images.length)info.append(el('p','已找到 '+images.length+' 张图片'));
 else {
   info.append(el('p',cover?'已找到封面和文案，未取得可下载的视频。':'已找到文案，未取得可下载的视频或图片。'),
     el('p','请打开原帖查看是否有「保存视频」。如果没有，可向作者索取原片。'));
   if(platform==='wx')actions.append(anchor('在微信查看原帖',source,'ghost'))
 }
 if(cover)actions.append(anchor('下载封面',cover,download?'':'primary',true));
 info.append(actions);if(!data.metadataOnly)info.append(el('p','临时链接 10 分钟内有效。下载后可在浏览器下载记录中查看。'));media.append(info);result.append(media);
 if(images.length){
   if(images.length>1)actions.append(button('打包图集',e=>bundle(images,e.currentTarget),'ghost'));
   const grid=el('div',null,'gallery');images.forEach((url,i)=>{const cell=el('div'),img=el('img');img.loading='lazy';img.alt='图片 '+(i+1);img.src=url+'?view';img.onclick=()=>previewImage(url);cell.append(img,anchor('保存图片 '+(i+1),url,'',true));grid.append(cell)});
   result.append(grid)
 }
}
form.onsubmit=async e=>{
 e.preventDefault();if(submit.disabled)return;reset();
 const x=extract(input.value);
 if(!x){message('没有识别到作品链接，请粘贴完整网址或带网址的分享文字。','error');note.append(button('查看图解',showGuide));input.focus();return}
 if(!$('#rights').checked){message('请先阅读使用条款并确认授权。','error');return}
 if(platform!==x.key)select(x.key);
 const run=generation;pending=new AbortController();const controller=pending;
 const timer=setTimeout(()=>controller.abort(),x.key==='wx'?59000:39000);
 const waiting=setTimeout(()=>{if(run===generation&&x.key==='wx')message('正在核对视频文件，必要时会自动换用备用解析服务…','busy')},6500);
 submit.disabled=true;form.setAttribute('aria-busy','true');submit.lastElementChild.textContent='解析中';
 message('正在读取公开作品，请稍候…','busy');
 try{
   const r=await fetch(origin+'/api/prepare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:x.url,authorized:$('#rights').checked,channelsResolvers:x.key==='wx'&&$('#wx-provider')?'aiys-bugpk':undefined}),signal:controller.signal});
   const d=await r.json().catch(()=>({error:r.status===403?'当前网络无法连接下载服务，可直接打开原帖。':'下载服务暂时不可用，请稍后重试。'}));if(run!==generation)return;
   if(x.key==='wx'&&(r.status>=500||r.status===422)){
     originalPost(x.url,'已识别链接，但这次解析没有返回可用的视频。本次不计入免费天数。');return;
   }
   if(!r.ok||d.error)throw Error(d.error||'暂时无法读取作品。');
   message();render(d,x.url);if(d.download||d.images?.length)window.dispatchEvent(new Event('babu:used'))
 }catch(err){
   if(run!==generation)return;
   if(x.key==='wx'&&(err.name==='AbortError'||err instanceof TypeError)){
     originalPost(x.url,'当前网络未连上下载服务。可先回到微信查看原帖。');return;
   }
   message(err.name==='AbortError'?'来源响应超时，请稍后重试。':err instanceof TypeError?'网络连接失败，请检查网络后重试。':err.message,'error');
   note.append(button('重试',()=>form.requestSubmit()));
   if(x.key==='wx')note.append(anchor('打开微信原帖',x.url),button('复制原链接',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(x.url);b.textContent='已复制'}catch{input.select()}}));
   if(/停用/.test(err.message))note.append(anchor('版权投诉与申诉','#report'));
 }finally{clearTimeout(waiting);clearTimeout(timer);if(run===generation){submit.disabled=false;submit.lastElementChild.textContent='解析作品';form.removeAttribute('aria-busy')}}
};

if(!matchMedia('(max-width:740px)').matches)changeDevice($('#guide .lesson'),'mac');
select('wx');

// Store compressed photographs without recompressing them. The archive is built only on request.
function photoArchive(photos){
 const data=[],directory=[];let offset=0,centralSize=0;
 const now=new Date(),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
 const pack=(...fields)=>{const a=new Uint8Array(fields.reduce((n,f)=>n+(Array.isArray(f)?4:2),0));const view=new DataView(a.buffer);let k=0;
 for(const f of fields){if(Array.isArray(f)){view.setUint32(k,f[0],true);k+=4}else{view.setUint16(k,f,true);k+=2}}return a};
 const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n});
 for(const [i,file] of photos.entries()){
   const name=new TextEncoder().encode(String(i+1).padStart(2,'0')+'.'+file.ext);
   let crc=-1;for(const b of file.bytes)crc=(crc>>>8)^table[(crc^b)&255];crc=~crc;
   const fields=[20,0,0,time,date,[crc],[file.bytes.length],[file.bytes.length],name.length,0];
   const h=pack([0x04034b50],...fields),entry=pack([0x02014b50],20,...fields,0,0,0,[0],[offset]);
   data.push(h,name,file.bytes);directory.push(entry,name);offset+=h.length+name.length+file.bytes.length;centralSize+=entry.length+name.length;
 }
 return new Blob([...data,...directory,pack([0x06054b50],0,0,photos.length,photos.length,[centralSize],[offset],0)],{type:'application/zip'})
}
async function bundle(images,b){
 b.disabled=true;let total=0;
 try{
   const photos=[];
   for(const url of images){
     if(!b.isConnected)return;
     b.textContent='准备图片 '+(photos.length+1)+' / '+images.length;
     const r=await fetch(url,{signal:AbortSignal.timeout(20000)});
     const ext={'image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/webp':'webp'}[r.headers.get('content-type')];
     if(!r.ok||!ext)throw Error();
     const bytes=new Uint8Array(await r.arrayBuffer());total+=bytes.length;
     if(total>64*1024*1024)throw Error();
     photos.push({bytes,ext})
   }
   const url=URL.createObjectURL(photoArchive(photos)),a=anchor('',url,'',true);a.download='images.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);b.textContent='重新打包'
 }catch{b.textContent='重试打包';message('图片过大或已失效，请单张保存，或重新解析。','error')}finally{b.disabled=false}
}

function showCreator(open){
 $('#creator').hidden=!open;
 $('#open-creator').setAttribute('aria-expanded',String(open));
 if(open)$('#creator').scrollIntoView({block:'start'});
}
$('#open-creator').onclick=e=>{
 if(location.hash==='#creator'){e.preventDefault();showCreator(true)}
};
$('#close-creator').onclick=()=>{showCreator(false);input.focus({preventScroll:true})};
function revealPolicy(){
 const name=location.hash.slice(1);
 if(name==='creator'){showCreator(true);return}
 if(!name||name==='video-url')showCreator(false);
 if(['terms','privacy','report'].includes(name)){
   const panel=document.getElementById(name);panel.open=true;panel.scrollIntoView()
 }
}
window.addEventListener('hashchange',revealPolicy);
all('a[href="#terms"],a[href="#report"],a[href="#privacy"]').forEach(a=>a.onclick=()=>document.getElementById(a.hash.slice(1)).open=true);
revealPolicy();
$('#copy-report').onclick=async()=>{
 const template=['版权投诉','原作网址：','需停用的公开分享链接：','侵权情况：','权属或授权证明（请附上）：','姓名及联系方式：','我确认上述材料真实有效。'].join('\n');
 try{await navigator.clipboard.writeText(template);$('#report-note').textContent='已复制。请点「联系站长」，填写后通过微信发送。'}
 catch{$('#report-note').style.whiteSpace='pre-line';$('#report-note').textContent=template}
};
function metric(name){
 if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
 fetch(origin+'/api/event?name='+name,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{})
}
if(document.visibilityState==='visible')metric('visit');
else document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')metric('visit')},{once:true});
