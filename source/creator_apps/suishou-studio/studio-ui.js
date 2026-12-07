'use strict';
const CONTACT='m644003222', SHORT_URL='https://tu.congenialledge4.chatgpt.site/';
function sourcePath(){const m=Studio.models.find(m=>m.id===store.modelId);return store.source==='model'?m.image:store.source==='own'?store.pickRef:null}
function sourceName(){return store.source==='model'?Studio.models.find(m=>m.id===store.modelId).name:store.source==='own'?store.refName:''}
function modelGrid(){
  return '<div class="model-grid">'+Studio.models.map(m=>'<button type="button" class="model-card" data-act="model" data-model="'+m.id+'" aria-label="选择虚构 AI 模特'+e(m.name)+'，'+e(m.look)+'" aria-pressed="'+(store.source==='model'&&store.modelId===m.id)+'"><img src="'+e(M.src(m.image))+'" alt="'+e(m.look)+'的虚构成年模特'+e(m.name)+'"><span class="chosen">'+ic('check')+'</span><span class="model-label"><strong>'+e(m.name)+'</strong><small>'+e(m.look)+'</small></span></button>').join('')+'</div>';
}
function form(){
  const video=store.format==='video',p=Studio.provider[store.provider],own=store.source==='own';
  if(store.source==='random'&&video)store.source='model';
  store.mode=store.custom&&!video?'custom':store.source==='random'?'random':'series';
  document.querySelectorAll('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===store.format)));
  document.querySelectorAll('[data-source]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.source===store.source));b.hidden=video&&b.dataset.source==='random'});
  $('engine-label').textContent=video?'即梦视频':store.engine==='codex'?'本机 Codex':p.name+'出图';
  $('create-label').textContent=video?'准备视频脚本':store.engine==='codex'?'生成 '+store.count+' 张照片':'准备 '+store.count+' 张拍摄单';
  const custom=document.querySelector('[data-act="toggle-custom"]');custom.hidden=video;custom.classList.toggle('on',store.custom);custom.setAttribute('aria-pressed',String(store.custom));
  $('counts').innerHTML=[2,3,4,6].map(n=>'<button type="button" data-count="'+n+'" aria-pressed="'+(store.count===n)+'" class="'+(store.count===n?'on':'')+'">'+n+' 张</button>').join('');
  $('count-control').hidden=$('look-control').hidden=video;$('look').value=store.style;
  $('scene-heading').textContent=video?'选动作和场景':'选场景';
  $('promptlabel').textContent=store.custom&&!video?'写下完整的镜头指令':'场景或想加的细节';
  $('theme').value=store.theme;$('theme').placeholder=video?'比如，从老街转身，走进傍晚的海边。':'比如，傍晚的深圳湾，风把发梢吹乱，转身看一眼镜头。';
  $('wordcount').textContent=store.theme.length+' / 800';
  $('chips').parentElement.hidden=store.custom&&!video;
  $('chips').innerHTML=store.preset.map(t=>'<button class="chip '+(store.topic===t.tag?'on':'')+'" data-topic="'+e(t.tag)+'" aria-pressed="'+(store.topic===t.tag)+'">'+e(t.tag)+'</button>').join('');
  if(store.source==='model')$('refrow').innerHTML=modelGrid();
  else if(own){const ready=store.pickRef&&store.rights;
    $('refrow').innerHTML='<div class="uploadpanel">'+(ready?'<img src="'+e(M.src(store.pickRef))+'" alt="已选参考照"><div><b>'+e(store.refName||'我的自拍')+'</b><p>拍摄时将使用此人物作为参考。</p></div>':'<div><b>用一张清晰、正面、光线均匀的成年人自拍</b><p>照片保存在此浏览器，由你决定是否交给生图平台。</p></div>')+'<div class="spacer actions">'+btn('choose-ref',ready?'更换自拍':'选择自拍','upload','','btn tint')+(ready?btn('clear-ref','移除','','','btn small'):'')+'</div></div>';
  }else $('refrow').innerHTML='<p class="formhint">每张照片各用一位虚构成年主角，适合试不同人物和穿搭。</p>';
  $('vidcontrols').hidden=!video;
  if(video)$('vidcontrols').innerHTML='<div class="video-fields"><div class="video-choices">'+Object.entries(Studio.styles).map(([key,t])=>'<button data-act="video-style" data-style="'+key+'" aria-pressed="'+(store.videoStyle===key)+'">'+e(t.title)+'</button>').join('')+'</div><label>时长 <select id="video-length" class="dialoginput">'+[5,8,10].map(n=>'<option '+(store.seconds===n?'selected':'')+' value="'+n+'">'+n+' 秒</option>').join('')+'</select></label></div><label class="fieldlabel" for="video-notes">服装、动作或下一个地点</label><input class="dialoginput" id="video-notes" maxlength="300" value="'+e(store.videoNotes)+'" placeholder="比如，米白衬衫换成深蓝风衣，或走两步回头挥手"><div class="quick-motion">'+Studio.videoExamples[store.videoStyle].map(v=>btn('video-example',v,'','data-value="'+e(v)+'"','chip')).join('')+'</div>';
  if($('library-models'))$('library-models').innerHTML=modelGrid();themeFeedback();
}
function themeFeedback(){const warn=Guard.reason(store.theme)||Guard.reason(store.format==='video'?store.videoNotes:'');$('theme-warning').hidden=!warn;$('theme-warning').textContent=warn?'请调整描述，涉及'+warn+'。':'';$('theme').setAttribute('aria-invalid',String(!!Guard.reason(store.theme)))}
function openSettings(){
  const local=store.local;
  show('settings','选择生图方式','<div class="dialogbody">'+Object.entries(Studio.provider).map(([key,p])=>'<div class="settingsrow"><strong>'+ic('image')+e(p.name)+'</strong><p>'+e(key==='jimeng'?'使用自己的即梦账号，粘贴拍摄单、上传参考图，在即梦生成。':'使用自己的 ChatGPT 账号生成照片。')+'</p>'+btn('set-provider',store.engine==='manual'&&store.provider===key?'当前使用':'选用'+p.name,'check','data-provider="'+key+'"','btn tint small')+'</div>').join('')+'<div class="settingsrow"><strong>'+ic('monitor')+'Mac 本机 Codex</strong><p>'+(local?.login?'已检测到可用的本机引擎。':'在 Mac 上解压并打开本机版，可调用已登录的 Codex。')+'</p>'+(local?(local.login?btn('engine-codex','使用本机引擎','bolt','','btn small'):btn('check-engine','重新检测','rotate','','btn small')):globalThis.FILM_OFFLINE?'': '<a class="btn small" href="./suishou-mac.zip" download>下载 Mac 本机版</a>')+'</div><p class="hint">第三方平台由你登录并确认用量；短片在即梦视频工作台生成。</p></div>');
}
function rightsCheck(){return '<label class="licensebox"><input type="checkbox" id="material-rights"><span>'+e(Studio.groupConsent())+' 用作人物参考的真人均为成年人。</span></label>'}
function requireRights(){if(!$('material-rights')?.checked)throw Error('请先确认素材和人物肖像的使用授权。')}
function openRef(){
  const saved=store.people.map(p=>btn('choose-person',p.name,'people','data-p="'+e(p.id)+'"','btn small')).join('');
  show('ref','选择已授权的主角','<div class="dialogbody"><p>建议用正面、无遮挡的单人照。上传后在设备上检查格式和成人露骨画面。</p>'+rightsCheck()+'<label class="btn importline">'+ic('upload')+'选择本机照片<input id="ref-file" type="file" accept="image/jpeg,image/png,image/webp" hidden></label>'+(saved?'<div><div class="fieldlabel">我的人物库</div><div class="actions">'+saved+'</div></div>':'')+'<button class="consent-help" data-act="terms">查看素材授权和数据说明</button></div>');
}
function setRef(image,name,authorized=false){
  if(!authorized){show('authorize','使用这张人物参考照','<div class="dialogbody">'+rightsCheck()+'</div><div class="modalacts">'+btn('confirm-reference','使用这张照片','check','','primary')+'</div>',{ref:image,refName:name});return}
  store.source='own';store.pickRef=image;store.refName=name;store.rights=true;store.custom=false;go('studio');form();closeModal();window.scrollTo({top:0,behavior:'smooth'});
}
function handoff(g,shot){
  Guard.group(g);
  const provider=Studio.provider[g.provider]||Studio.provider.chatgpt;
  const prompt=manualPrompt(g,shot),ref=g.ref||(g.mode==='series'?g.shots[0]?.src:null);
  show('handoff',provider.name+'出图','<div class="dialogbody"><section class="relay-step"><h3>1 · 准备参考图和拍摄单</h3>'+(ref?'<div class="displayref"><span class="personthumb"><img src="'+e(M.src(ref))+'" alt="本次主角"></span><span>'+e(g.refName||'主角参考')+'</span>'+btn('download-ref','保存参考图','download','','btn small')+'</div>':'<p>本组采用随机人物，无需上传参考图。</p>')+'<details><summary>查看和手动复制拍摄单</summary><div class="promptbox">'+e(prompt)+'</div></details></section><section class="relay-step"><h3>2 · 在'+e(provider.name)+'生成</h3><p>登录自己的账号，'+(ref?'上传刚保存的参考图，':'')+'粘贴拍摄单，确认用量后生成。若平台每次只出一张，可从作品台逐张取用镜头。</p><div class="actions"><a data-relay-link class="primary" href="'+provider.url+'" target="_blank" rel="noopener noreferrer">'+ic('external')+'复制并打开'+e(provider.name)+'</a>'+btn('copy-prompt','只复制','copy','','btn small')+'</div></section><section class="relay-step"><h3>3 · 把成品放回作品台</h3><p>在生成平台下载原文件，保留 AI 标识。回来导入，就能选图、改配文和打包。</p><label class="btn importline">'+ic('upload')+'导入生成好的照片<input id="shots-file" type="file" accept="image/png,image/jpeg,image/webp" '+(shot?'':'multiple')+' hidden></label></section></div>',{g:g.id,s:shot?.id,prompt,ref,service:provider.name});
}
function caption(g,p='wechat',variant=0,working=null){
  let cache=working||{},c=cache[p]||Studio.draft(g,p,variant),mark=Studio.stamp(g);
  show('caption','四个平台的发布配文','<div class="dialogbody"><div class="caption-tabs" role="group" aria-label="发布平台">'+Object.entries(Studio.platforms).map(([k,v])=>'<button data-act="cap-platform" data-platform="'+k+'" aria-pressed="'+(k===p)+'">'+v+'</button>').join('')+'</div><div '+(['moments','weibo'].includes(p)?'hidden':'')+'><label class="fieldlabel" for="cap-title">标题</label><input id="cap-title" maxlength="120" class="dialoginput" value="'+e(c.title)+'"></div><div><label class="fieldlabel" for="cap-body">正文</label><textarea id="cap-body" maxlength="2000" class="dialogtext" rows="4">'+e(c.body)+'</textarea></div><div class="actions">'+btn('next-caption','换个写法','rotate','','btn small')+(store.local?.login&&p==='wechat'&&g.mode!=='video'?btn('ai-caption','本机看图起草','spark','','btn small'):'')+'</div>'+(mark?'<div class="caption-note">'+e(mark)+'<br>复制和导出会附上这行说明。发布时请勾选平台的 AI 声明，虚构剧情另作标注。</div>':g.engine==='imported'&&(!g.origin||g.origin==='unknown')?'<div class="caption-note">本组旧素材来源待确认。若含 AI 画面，请'+btn('mark-album-ai','标注为含 AI','','','consent-help')+'。</div>':'')+(p==='wechat'?'<p class="hint">请亲自选题、选片、改稿后发布。虚构人物适合写成角色作品，避免写成真人见证。</p>':'')+'</div><div class="modalacts">'+btn('copy-caption','复制'+Studio.platforms[p]+'文案','copy')+btn('save-caption','保存配文','check','','primary')+'</div>',{g:g.id,p,variant,cache});
}
function business(){show('business','商业合作','<div class="dialogbody"><p class="business-copy">想为自己的店或项目定制内容？可以聊海报设计、微信小程序和网站开发。</p><div class="settingsrow"><span class="fieldlabel">合作微信</span><div class="contact-number">'+CONTACT+'</div></div><p class="hint">加好友时备注「随手片场」，附上你想做的东西、使用场景和预计上线时间。</p></div><div class="modalacts">'+btn('copy-contact','复制微信号','copy','','primary')+'</div>')}
function terms(){show('terms','使用须知与反馈','<div class="dialogbody"><section class="terms-block"><h3>素材与肖像</h3><p>提交你自己拍摄或已获授权的素材。用真人作参考须取得本人对相应用途的同意，本工具的人像创作面向成年人物。商业合作还须确认服装图样、品牌、音乐等素材的授权范围。</p></section><section class="terms-block"><h3>作品存放在哪里</h3><p>参考照、导入的作品、文案保存在此浏览器。网页在设备内做初筛。打开第三方工具仅会跳转，由你亲自上传素材。选择本机 Codex 才会通过本机服务把参考图交给该引擎。清除站点数据会移除浏览器作品。</p></section><section class="terms-block"><h3>AI 标识与虚构人物</h3><p>AI 图片、视频公开发布时要主动声明并使用平台提供的标识功能。保留生成平台的原始标识。虚构模特请标明身份，剧情演绎按平台要求声明。请勿冒充真人、伪造经历、代言或求助信息。公众号作品由创作者实际参与选题、编辑和发布。</p></section><section class="terms-block"><h3>筛查与责任</h3><p>前端会检查文字、导入图片及视频抽样帧。机器可能漏判或误判，不能核验肖像授权、真实身份或全部影像。请逐张、逐段复核。创作者对其素材和发布行为依法负责，本站依法承担自身责任。</p></section><section class="terms-block"><h3>权利申诉与误判反馈</h3><p>微信 '+CONTACT+'。请说明作品位置、问题和联系方式，无需发送身份证件或私密原图。</p></section></div><div class="modalacts">'+btn('copy-contact','复制反馈微信','copy','','btn')+btn('close','知道了','check','','primary')+'</div>')}
async function createFromForm(){
  Guard.text(store.theme,store.format==='video'?store.videoNotes:'',sourceName());
  if(store.source==='own'&&(!store.pickRef||!store.rights)){openRef();return}
  const ref=sourcePath(),name=sourceName();
  if(store.format==='video'){
    await screenReference(ref);const style=Studio.styles[store.videoStyle],prompt=Studio.videoPrompt(name,store.videoStyle,store.theme,store.videoNotes,store.seconds);
    const g={id:Core.uuid(),mode:'video',engine:'video',provider:'jimeng',style:'竖屏 9:16',topic:style.title,title:name+' · '+style.title,brief:store.theme||style.title,created:Date.now(),ref,refName:name,virtual:store.source==='model'||!!store.referenceVirtual,seconds:store.seconds,shots:[{id:Core.uuid(),title:style.title,prompt,src:null,status:'waiting',picked:true}]};
    Guard.group(g);await saveGroup(g);go('studio');store.filter='all';renderGroups();videoDialog(g);return;
  }
  if(store.mode==='custom'&&!store.theme.trim())throw Error('先写下你想用的镜头指令。');
  const g=Core.make({mode:store.mode,style:store.style,count:store.count,theme:store.theme,topic:store.topic,ref,refName:name});
  g.provider=store.provider;g.virtual=store.source!=='own'||!!store.referenceVirtual;g.refKind=store.source;
  if(ref&&g.mode==='custom')for(const s of g.shots)s.prompt+='\n按随附参考保持同一成年人物的五官、脸型与发型。';
  await submit(g);
}
function videoCard(g){
  const at=data(g),ready=!!g.shots[0].clip;
  return '<article class="album" id="g-'+e(g.id)+'"><div class="albumhead"><div><div class="albumtitle"><h3>'+e(g.title)+'</h3><span class="tag '+(ready?'':'wait')+'">'+(ready?'短片已导入':'待导入短片')+'</span></div><div class="groupmeta">'+e(g.seconds)+' 秒目标 · 即梦图生视频</div></div><div class="albumacts">'+(ready?btn('caption','配文','pen',at,'btn small')+btn('export','发布包','download',at,'btn tint small'):'')+btn('delete-group','删除','trash',at,'btn small')+'</div></div><div class="video-tile"><img src="'+e(M.src(g.ref))+'" alt="短片人物参考"><div><p>'+e(g.brief)+'</p><div class="actions">'+btn('open-video',ready?'播放 / 更换成片':'查看脚本和导入短片',ready?'film':'upload',at,'btn tint small')+'</div></div></div></article>';
}
function videoDialog(g){
  Guard.group(g);const s=g.shots[0],clip=s.clip;
  show('video','图生视频 · '+g.topic,'<div class="dialogbody">'+(clip?'<video class="video-preview" controls playsinline preload="metadata" src="'+e(M.src(clip))+'"></video>':'')+'<section class="relay-step"><h3>1 · 保存人物参考</h3><div class="displayref"><span class="personthumb"><img src="'+e(M.src(g.ref))+'" alt="短片参考"></span><span>'+e(g.refName)+'</span>'+btn('download-ref','保存参考图','download','','btn small')+'</div></section><section class="relay-step"><h3>2 · 去即梦做'+e(g.topic)+'</h3><p>在自己的即梦账号中选择视频生成、上传参考，粘贴下面的脚本，确认积分后生成。平台可能限制真人参考，请按其授权流程操作。</p><details><summary>查看镜头脚本</summary><div class="promptbox">'+e(s.prompt)+'</div></details><div class="actions"><a class="primary" href="'+e(Studio.videoURL)+'" data-relay-link target="_blank" rel="noopener noreferrer">'+ic('external')+'复制脚本并打开即梦</a>'+btn('copy-prompt','只复制','copy','','btn small')+'</div></section><section class="relay-step"><h3>3 · 导入最终短片</h3><p>选择可在此设备播放的 MP4 或 WebM，最多 60 秒、50 MB。导入后可预览、改配文和下载发布包。</p><label class="btn importline">'+ic('upload')+(clip?'更换成片':'导入生成好的视频')+'<input type="file" id="clip-file" accept="video/mp4,video/webm,.mp4,.webm" hidden></label><p class="hint" id="clip-status" aria-live="polite"></p></section></div>',{g:g.id,ref:g.ref,prompt:s.prompt,service:'即梦'});
}
async function checkClip(file){
  if(!file||file.size>50*1024*1024)throw Error('请选择 50 MB 以内的视频。');
  const h=new Uint8Array(await file.slice(0,12).arrayBuffer()),webm=h[0]===26&&h[1]===69&&h[2]===223&&h[3]===163,mp4=String.fromCharCode(...h.slice(4,8))==='ftyp';
  if(!mp4&&!webm)throw Error('请选择有效的 MP4 或 WebM 视频。');
  const clip=file.slice(0,file.size,mp4?'video/mp4':'video/webm'),v=document.createElement('video'),url=URL.createObjectURL(clip);
  v.muted=true;v.preload='auto';v.playsInline=true;
  function loaded(event,run){return new Promise((resolve,reject)=>{const timer=setTimeout(fail,12000);function clear(){clearTimeout(timer);v.removeEventListener(event,ok);v.removeEventListener('error',fail)}function ok(){clear();resolve()}function fail(){clear();reject(Error('此浏览器无法解码这段视频，请选择 H.264 MP4 或其他可播放的短片。'))}v.addEventListener(event,ok,{once:true});v.addEventListener('error',fail,{once:true});run()})}
  try{
    await loaded('loadeddata',()=>{v.src=url;v.load()});
    if(!Number.isFinite(v.duration)||v.duration<=0||v.duration>60.05||!v.videoWidth)throw Error('请选择有画面且时长不超过 60 秒的短片。');
    for(const f of [0,.25,.5,.75,.94]){
      if(f)await loaded('seeked',()=>{v.currentTime=Math.max(0,Math.min(v.duration-.01,v.duration*f))});
      const message=await Guard.inspectPixels(v);if(message)throw Error(message);
    }
    return clip;
  }finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}
}
async function importClip(file){
  const original=dlg,g=idGroup(dlg.g),status=$('clip-status');if(!g||g.mode!=='video')return;
  if(dlg.checking)throw Error('正在检查上一段短片。');dlg.checking=true;status.textContent='正在设备上抽查画面，请稍候…';
  try{Guard.text(file.name);const clip=await checkClip(file);if(dlg!==original||!$('modal').open)return;
    const updated={...g,shots:[{...g.shots[0],clip,status:'ready'}]};await saveGroup(updated);videoDialog(updated);note('已保存短片，可在作品中编辑四平台配文');
  }finally{original.checking=false;if(status.isConnected)status.textContent=''}
}
function exportBox(g){const video=g.mode==='video',ready=g.shots.filter(s=>video?s.clip:s.src).length,selected=g.shots.filter(s=>s.src&&s.picked).length;
  show('export','下载发布包','<div class="dialogbody"><p>'+e(g.title)+' · '+(video?'已导入短片':'已出图 '+ready+' 张，精选 '+selected+' 张')+'</p><div class="checks">'+(video?'':'<label><input id="onlypicked" type="checkbox" '+(selected?'checked':'')+'>仅打包精选照片</label><label><input id="verticalout" type="checkbox">同时导出 9:16 竖版 JPG</label>')+'<label><input id="withcopy" type="checkbox" checked>包含四个平台的配文'+(video?'和镜头脚本':'及拍摄提示词')+'</label>'+(video?'':'<label><input id="withmotion" type="checkbox" checked>包含已制作的动态或实况文件</label>')+'</div><p class="hint">'+(video?'保留视频原文件，自拍参考不会放进发布包。':'照片按镜头顺序编号。AI 原图保留原文件，另有发布说明。')+'</p></div><div class="modalacts">'+btn('do-export','下载 ZIP','download','','primary')+'</div>',{g:g.id});
}
async function doExport(g){
  Guard.group(g);const video=g.mode==='video',withCopy=$('withcopy').checked,mark=Studio.stamp(g),files=[];
  if(video){const clip=g.shots[0].clip;if(!clip)throw Error('请先导入短片。');files.push(['视频/'+Core.nameSafe(g.title)+(clip.type==='video/webm'?'.webm':'.mp4'),clip]);}
  const shots=video?g.shots:g.shots.filter(s=>s.src&&(!$('onlypicked').checked||s.picked));
  if(!shots.length)throw Error('请精选至少一张照片，或取消「仅打包精选照片」。');
  if(!video)for(const s of shots){const name=basename(g,s),b=await M.blob(s.src);files.push(['照片/'+name+'.'+ext(b),b]);if($('verticalout').checked)files.push(['竖版9比16/'+name+'.jpg',await M.jpeg(s.src,true,!!mark)]);if($('withmotion').checked&&s.motion)files.push(['动态/'+name+'.gif',s.motion]);if($('withmotion').checked&&s.live)files.push(['实况/'+name+'_JPG_MOV.zip',s.live])}
  if(withCopy){for(const [k,label] of Object.entries(Studio.platforms)){let c=Studio.draft(g,k);Guard.text(c.title,c.body);files.push(['四平台配文/'+label+'.txt','\uFEFF'+Studio.published(g,c)+'\n'])}
    let w=Studio.draft(g,'wechat');files.push(['发布文案.txt','\uFEFF'+Studio.published(g,w)+'\n']);const prompted=shots.filter(s=>s.prompt);if(prompted.length)files.push([video?'镜头脚本.txt':'拍摄提示词.txt','\uFEFF'+prompted.map(s=>s.title+'\n'+s.prompt).join('\n\n')]);
  }
  if(mark)files.push(['AI内容发布说明.txt','\uFEFF'+mark+'\n请保留来源标识，发布时主动声明并勾选平台的 AI 标识。虚构剧情另作说明。请核对授权、文案和每一帧内容。']);
  M.download(await M.zip(files),Core.nameSafe(g.title)+'_发布包.zip');closeModal();note('发布包已生成');
}
async function screenReference(ref){
  if(typeof ref==='string'&&(Studio.models.some(m=>m.image===ref)||['cafe','coast','flowers','street'].some(k=>ref==='./media/'+k+'.jpg')))return;
  await Guard.image(await M.blob(ref));
}
init().catch(err=>{renderGroups();go('studio');note('无法读取本地作品，请允许浏览器保存网站数据。'+(err.message||''))});
