'use strict';
const {esc:e,records:db}=Core,M=MediaKit,$=id=>document.getElementById(id);
const store={groups:[],people:[],plans:[],view:'studio',mode:'random',count:4,style:'清新日常',theme:'',topic:'',pickRef:null,refName:'',filter:'all',preset:Core.topics.slice(0,5),local:null,engine:'manual',source:'model',modelId:'qinghe',format:'photo',custom:false,rights:false,provider:'jimeng',videoStyle:'outfit',seconds:5,videoNotes:''};
let dlg={kind:''},toastTimer,writing=false,refreshing=false,pendingFiles=[],tempPerson=null;
const tabNames={random:'主题随机',series:'同一人连拍',custom:'手写提示词',imported:'照片导入'},states={waiting:'待导入',queued:'已排队',running:'生成中',ready:'已完成',error:'失败'};
const idGroup=id=>store.groups.find(g=>g.id===id),getShot=(g,id)=>g.shots.find(s=>s.id===id);
const btn=(act,label,icon='',attrs='',cls='btn')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attrs+'>'+(icon?ic(icon):'')+e(label)+'</button>';
const data=(g,s)=>'data-g="'+e(g.id)+'"'+(s?' data-s="'+e(s.id)+'"':'');
const textInfo=x=>'<p class="hint">'+e(x)+'</p>';
function note(msg){const n=$('toast');($('modal').open?$('modal'):document.body).append(n);n.hidden=false;n.textContent=String(msg);clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,4300)}
function show(kind,title,html,opts={}){dlg={kind,...opts};const m=$('modal');m.classList.toggle('wide',!!opts.wide);$('modalbody').innerHTML='<div class="dialoghead"><h2>'+e(title)+'</h2>'+btn('close','','x','aria-label="关闭弹窗"','iconbtn')+'</div>'+html;if(!m.open)m.showModal();m.scrollTop=0}
function closeModal(){if($('modal').open)$('modal').close()}
$('modal').addEventListener('close',()=>{dlg={kind:''};document.body.append($('toast'));pendingFiles=[];tempPerson=null});
$('modal').addEventListener('click',ev=>{if(ev.target===$('modal')){const r=$('modal').getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeModal()}});
function localPref(value){try{if(value!==undefined)localStorage.setItem('suishou-engine',value);return localStorage.getItem('suishou-engine')}catch{return null}}
function go(view){if(!['studio','plans','people'].includes(view))view='studio';store.view=view;for(const v of ['studio','people','plans'])$(v).hidden=v!==view;document.querySelectorAll('[data-nav]').forEach(b=>{b.classList.toggle('active',b.dataset.nav===view);b.setAttribute('aria-current',b.dataset.nav===view?'page':'false')});if(location.hash!=='#'+view){try{history.replaceState(null,'','#'+view)}catch{}}if(view==='people')renderPeople();if(view==='plans')renderPlans()}
$('theme').addEventListener('input',ev=>{store.theme=ev.target.value;if(store.topic){store.topic='';for(const b of $('chips').querySelectorAll('.chip'))b.classList.remove('on')}$('wordcount').textContent=store.theme.length+' / 800';const rand=$('chips').querySelector('[data-topic=""]');if(rand)rand.classList.toggle('on',!store.theme&&!store.topic);themeFeedback()});
$('look').addEventListener('change',ev=>store.style=ev.target.value);
async function saveGroup(g){await db.put('groups',g);let p=store.groups.findIndex(x=>x.id===g.id);if(p<0)store.groups.unshift(g);else store.groups[p]=g;renderGroups()}
function empty(icon,title,sub,action=''){return '<div class="empty">'+ic(icon)+'<strong>'+e(title)+'</strong><p>'+e(sub)+'</p>'+action+'</div>'}
function renderGroups(){let all=[...store.groups].sort((a,b)=>b.created-a.created);$('groupcount').textContent=all.length;const filters=[['all','全部'],['ready','已完成'],['pending','待出图'],['motion','有动态'],['error','失败']];$('filters').innerHTML=filters.map(([k,v])=>'<button class="filter '+(k===store.filter?'on':'')+'" data-filter="'+k+'" aria-pressed="'+(k===store.filter)+'">'+v+'</button>').join('');
let list=all.filter(g=>{const s=Core.groupState(g);return store.filter==='all'||store.filter===s||(store.filter==='pending'&&['waiting','running'].includes(s))||(store.filter==='motion'&&g.shots.some(x=>x.motion||x.live||x.clip))});
$('groups').innerHTML=list.map(g=>{if(g.mode==='video')return videoCard(g);const done=g.shots.filter(s=>s.src).length,state=Core.groupState(g),at=data(g),tag=g.seed?'开箱样片':states[state];const extra=state==='error'?'<div class="albumnote">'+e(g.shots.find(s=>s.error)?.error||'有镜头需要重试')+'</div>':'';
return '<article class="album" id="g-'+e(g.id)+'"><div class="albumhead"><div><div class="albumtitle"><h3>'+e(g.title)+'</h3><span class="tag '+(state==='error'?'bad':state!=='ready'?'wait':'')+'">'+e(tag)+'</span></div><div class="groupmeta"><span>'+e(tabNames[g.mode])+'</span><i>·</i><span>'+e(g.style)+'</span><i>·</i><span>'+done+'/'+g.shots.length+' 张</span><i>·</i><span>'+e(g.seed?'原创 AI 样片':g.engine==='codex'?'本机 Codex':g.engine==='imported'?'设备相册':(Studio.provider[g.provider]||Studio.provider.chatgpt).name+'出图')+'</span></div></div><div class="albumacts">'+(state!=='ready'&&g.engine==='manual'?btn('handoff','出图 / 导入','upload',at,'btn tint small'):'')+(state==='error'&&g.engine==='codex'?btn('retry','重试','rotate',at,'btn tint small'):'')+(done?btn('caption','四平台配文','pen',at,'btn small')+btn('export','发布包','download',at,'btn tint small'):'')+btn('groupmenu','','more',at+' aria-label="作品组选项"','iconbtn')+'</div></div><div class="grid">'+g.shots.map((s,i)=>shotHTML(g,s,i)).join('')+'</div>'+extra+'</article>'}).join('')||empty('layers',all.length?'这项筛选下还没有作品':'作品台还是空的',all.length?'换个筛选，或回到全部作品。':'选一个你想拍的主题，开始第一组作品。',all.length?btn('all-groups','查看全部'):'')}
function shotHTML(g,s,i){const a=data(g,s),index=String(i+1).padStart(2,'0');let pic=s.src?'<button class="photo" data-act="photo" '+a+' aria-label="查看'+e(s.title)+'"><img src="'+e(M.src(s.src))+'" loading="lazy" alt="'+e(s.title)+'"><span class="imageindex">'+index+'</span>'+(Studio.stamp(g)?'<span class="ai-mark">AI 生成</span>':'')+(s.motion||s.live?'<span class="motionlabel">'+(s.live?'实况':'GIF')+'</span>':'')+'</button>'+btn('pick','', 'star',a+' aria-pressed="'+!!s.picked+'" aria-label="'+(s.picked?'取消精选':'设为精选')+' · '+e(s.title)+'" title="'+(s.picked?'已精选':'设为精选')+'"','pick '+(s.picked?'on':'')):'<button class="placeholder '+(s.status==='running'?'running':s.status==='error'?'failed':'')+'" style="width:100%" data-act="'+(g.engine==='manual'?'handoff':'shot-info')+'" '+a+'>'+ic(s.status==='error'?'rotate':s.status==='running'?'aperture':'image')+'<span>'+index+' · '+e(states[s.status]||'待出图')+'</span></button>';
return '<div class="shot">'+pic+'<div class="cardtail"><div class="cardtext"><span>'+e(s.title)+'</span></div>'+btn(s.src?'photo':'shot-info','','more',a+' aria-label="镜头选项 · '+e(s.title)+'"')+'</div></div>'}
function renderPeople(){$('peoplecount').textContent=store.people.length;$('personlist').innerHTML=store.people.map(p=>'<div class="personcard"><div class="personphoto"><img src="'+e(M.src(p.image))+'" alt="'+e(p.name)+'"></div><div class="cardtail"><strong>'+e(p.name)+'</strong><div class="inline">'+btn('use-person','续拍','','data-p="'+e(p.id)+'"','btn small')+btn('del-person','','trash','data-p="'+e(p.id)+'" aria-label="删除人物"','iconbtn')+'</div></div></div>').join('')||empty('people','还没有固定人物','可以上传参考照，也可以从喜欢的作品里存下一位主角。',btn('add-person','添加第一个人物','plus','','btn tint'))}
function renderPlans(){const list=[...store.plans].sort((a,b)=>a.done-b.done||a.due-b.due);$('plancount').textContent=list.length;$('planlist').innerHTML=list.map(p=>{let dt=new Date(p.due);return '<div class="planrow"><div class="datebox"><small>'+(dt.getMonth()+1)+' 月</small><b>'+dt.getDate()+'</b></div><div class="planname"><strong>'+e(p.theme)+'</strong><span class="meta">'+e(dt.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}))+' · '+p.count+' 张 · '+e(p.style)+' · '+(p.done?'已创建作品':p.auto?'本机定时开拍':'手动开拍')+'</span></div><div class="actions">'+(!p.done&&!p.auto?btn('run-plan','开拍','aperture','data-p="'+e(p.id)+'"','btn small'):p.done&&idGroup(p.groupId)?btn('goto-group','查看作品','arrow','data-g="'+e(p.groupId)+'"','btn small'):'')+btn('del-plan','','trash','data-p="'+e(p.id)+'" aria-label="移除排期"','iconbtn')+'</div></div>'}).join('')||empty('calendar','给下一组照片留个位置','排好日期、主题和张数，开拍时直接取用。',btn('add-plan','添加第一条排期','plus','','btn tint'))}
async function api(path,payload,raw=false){const res=await fetch('/api/'+path,payload===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!res.ok){const x=await res.json().catch(()=>({}));throw Error(x.error||'本机服务暂时无法访问')};return raw?res.blob():res.json()}
async function syncLocal(){if(!store.local||refreshing)return;refreshing=true;try{const [jobs,plans]=await Promise.all([api('jobs'),api('plans')]);let changes=false;
for(const fresh of jobs){let g=idGroup(fresh.id);if(g&&fresh.shots.every((s,i)=>s.status===g.shots[i]?.status&&s.src===(g.shots[i]?.src||null)&&s.error===(g.shots[i]?.error||'')))continue;let merged={...g,...fresh,shots:fresh.shots.map(s=>({...g?.shots.find(x=>x.id===s.id),...s,picked:g?.shots.find(x=>x.id===s.id)?.picked??true}))};await db.put('groups',merged);if(g)store.groups[store.groups.indexOf(g)]=merged;else store.groups.unshift(merged);changes=true}for(const p of plans){let old=store.plans.find(x=>x.id===p.id);if(old&&p.done===old.done)continue;await db.put('plans',p);if(old)store.plans[store.plans.indexOf(old)]=p;else store.plans.push(p);changes=true}if(changes){renderGroups();if(store.view==='plans')renderPlans()}}finally{refreshing=false}}
async function jobPayload(g){return {...g,ref:undefined,refData:g.ref?await M.dataUrl(await M.jpeg(g.ref)):null}}
async function submit(g){Guard.group(g);if(g.ref)await screenReference(g.ref);g.provider=g.provider||store.provider;if(store.engine==='codex'){if(!store.local?.login)throw Error('请先在本机登录 Codex，或选择即梦出图。');g.engine='codex';await api('jobs',await jobPayload(g));g.shots.forEach(s=>s.status='queued')}await saveGroup(g);store.filter='all';go('studio');renderGroups();if(g.engine==='manual')handoff(g);else{closeModal();note('拍摄已加入本机队列');syncLocal().catch(()=>{})}requestAnimationFrame(()=>document.getElementById('g-'+g.id)?.scrollIntoView({block:'nearest',behavior:'smooth'}))}
function personDialog(source=null){tempPerson=source;show('person','保存为固定人物','<div class="dialogbody"><div id="personpreview">'+(source?'<div class="displayref"><span class="personthumb"><img alt="" src="'+e(M.src(source))+'"></span>已选参考照片</div>':'')+'</div>'+rightsCheck()+'<label class="btn importline">'+ic('upload')+'选择参考照<input id="person-file" type="file" accept="image/jpeg,image/png,image/webp" hidden></label><div><label class="fieldlabel" for="person-name">人物名称</label><input id="person-name" class="dialoginput" maxlength="35" placeholder="比如，小满"></div></div><div class="modalacts">'+btn('save-person','存入人物库','check','','primary')+'</div>')}
function planDialog(){let t=new Date();t.setDate(t.getDate()+1);show('plan','添加日更排期','<div class="dialogbody"><div><label class="fieldlabel" for="plan-theme">拍摄主题</label><input id="plan-theme" class="dialoginput" maxlength="150" placeholder="比如，下班后在深圳湾吹风" value="'+e(store.theme)+'"></div><div><label class="fieldlabel" for="plan-time">拍摄时间</label><input id="plan-time" type="datetime-local" class="dialoginput" value="'+Core.dateLocal(t)+'T09:00"></div><div class="twocol"><div><label class="fieldlabel" for="plan-n">照片张数</label><select id="plan-n" class="dialoginput">'+[2,3,4,6].map(n=>'<option '+(n===store.count?'selected':'')+'>'+n+'</option>').join('')+'</select></div><div><label class="fieldlabel" for="plan-style">照片风格</label><select id="plan-style" class="dialoginput">'+Object.keys(Core.styles).map(v=>'<option '+(v===store.style?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></div></div>'+(store.local?.login?'<div class="checks"><label><input id="plan-auto" type="checkbox" checked>到点用本机 Codex 自动出图</label></div><p class="hint">保持本机服务运行。关机期间错过的排期，会在下次启动时执行一次。</p>':'<p class="hint">网页排期可在这里手动开拍。Mac 本机版支持到点自动出图。</p>')+'</div><div class="modalacts">'+btn('save-plan','保存排期','calendar','','primary')+'</div>')}
function manualPrompt(g,shot){let todo=shot?[shot]:g.shots.filter(s=>!s.src);if(!todo.length)todo=g.shots;let base='请实际生成 '+todo.length+' 张可分别下载的照片，每张单独出图。每条镜头对应一张，不要拼成九宫格或联系表。';if(g.mode==='series'||g.ref)base+='\n这是同一主角的组图。'+(g.ref||g.shots[0].src?'用我附上的人物图作统一参考。':'请把第一个镜头作为主角参考，之后逐张基于首图继续拍摄。');return base+'\n\n'+todo.map(x=>'镜头 '+(g.shots.indexOf(x)+1)+' · '+x.title+'\n'+x.prompt).join('\n\n')}
function groupMenu(g){const at=data(g);show('gmenu','作品组选项','<div class="listactions">'+(g.engine==='manual'?btn('handoff','拍摄单与图片导入','upload',at):'')+(g.shots.some(s=>s.prompt)?btn('download-prompts','下载本组提示词','note',at):'')+btn('reuse','用这个主题再拍一组','rotate',at)+btn('delete-group','删除这一组','trash',at,'btn danger')+'</div>',{g:g.id})}
function shotInfo(g,s){show('shotinfo',s.title,'<div class="dialogbody"><p>'+e(s.error||states[s.status]||'待出图')+'</p><div class="promptbox">'+e(s.prompt)+'</div></div><div class="modalacts">'+(g.engine==='manual'?btn('handoff','去生图或导入','upload',data(g,s),'primary'):s.status==='error'?btn('retry','重试失败镜头','rotate',data(g),'primary'):'')+'</div>',{g:g.id,s:s.id})}
function photo(g,s){const at=data(g,s);show('photo',s.title,'<div class="previewlayout"><div class="previewphoto"><img src="'+e(M.src(s.src))+'" alt="'+e(s.title)+'"></div><div class="detailactions"><div class="hint">'+e(g.title)+' · 第 '+(g.shots.indexOf(s)+1)+' 张</div>'+btn('dl-photo','下载原图','download',at)+btn('video-from','用这张图做短片','film',at)+btn('continue-person','以此人出套图','frames',at)+btn('save-from','存为固定人物','people',at)+btn('redraw','重拍这一张','rotate',at)+btn('outfit','同景换装','sliders',at)+btn('motion','做成动态 / 实况','film',at)+(s.prompt?btn('shot-info','查看单张提示词','note',at):'')+'</div></div>',{g:g.id,s:s.id,wide:true})}
function motionBox(g,s){show('motion','制作动态与实况','<div class="dialogbody"><p>给这张静态照片加一段轻微的镜头移动。</p><label class="fieldlabel" for="move-style">镜头动作</label><select id="move-style" class="dialoginput"><option value="zoom">自然推近</option><option value="pan">横向轻移</option></select><div class="settingsrow"><strong>'+ic('film')+'循环动图 GIF</strong><p>2.4 秒循环，适合预览和作为动图使用。</p><div class="actions">'+btn('make-gif','生成并下载 GIF','download','','btn tint small')+(s.motion?btn('dl-gif','下载上次成品','download','','btn small'):'')+'</div></div><div class="settingsrow"><strong>'+ic('aperture')+'iPhone 实况照片</strong><p>'+(store.local?.apple?'本机编码配对的 JPG 和 MOV 文件，下载后请同时导入 Mac「照片」。':'打开 Mac 本机版，可生成带配对标识的 JPG + MOV。')+'</p><div class="actions">'+(store.local?.apple?btn('make-live','生成实况文件对','download','','btn tint small'):store.local||globalThis.FILM_OFFLINE?'':'<a class="btn small" href="./suishou-mac.zip" download>'+ic('download')+'下载本机版</a>')+(s.live?btn('dl-live','下载实况','download','','btn small'):'')+'</div></div></div>',{g:g.id,s:s.id})}
async function clip(txt){try{await navigator.clipboard.writeText(txt);return true}catch{const area=document.createElement('textarea');area.value=txt;area.style.cssText='position:fixed;top:0;left:0;opacity:.01';($('modal').open?$('modalbody'):document.body).append(area);area.select();let ok=document.execCommand('copy');area.remove();if(!ok)throw Error('浏览器未允许复制，请选中文字后手动复制');return true}}
function dlText(str,name){M.download(new Blob(['\uFEFF',str],{type:'text/plain;charset=utf-8'}),name)}
function ext(b){return ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[b.type.split(';')[0]]||'jpg'}
const basename=(g,s)=>String(g.shots.indexOf(s)+1).padStart(2,'0')+'_'+Core.nameSafe(s.title);
function confirmBox(title,body,fn){show('confirm',title,'<p class="dialogintro">'+e(body)+'</p><div class="modalacts">'+btn('close','取消')+btn('confirm','删除','trash','','btn danger')+'</div>',{fn})}
async function busy(button,label,fn){if(button.disabled)return;button.disabled=true;const old=button.innerHTML;button.innerHTML='<span class="spinner"></span>'+e(label);try{return await fn()}finally{button.disabled=false;button.innerHTML=old}}
function importMap(g,files,slot){let candidates=slot?[slot]:g.shots.filter(s=>!s.src);if(files.length>candidates.length)throw Error('当前有 '+candidates.length+' 个空镜头，请选择相应数量的照片。');if(!candidates.length)throw Error('这组的镜头已经填满。');pendingFiles=Array.from(files);show('import','把照片放回镜头','<div class="dialogbody"><p>每个文件对应一个镜头，可以调整下面的顺序。</p>'+pendingFiles.map((f,i)=>'<div><label class="fieldlabel" for="slot-'+i+'">'+e(f.name)+'</label><select class="dialoginput mapping" id="slot-'+i+'">'+candidates.map((s,j)=>'<option value="'+e(s.id)+'" '+(i===j?'selected':'')+'>第 '+(g.shots.indexOf(s)+1)+' 张 · '+e(s.title)+'</option>').join('')+'</select></div>').join('')+'</div><div class="modalacts">'+btn('do-import','保存 '+files.length+' 张照片','check','','primary')+'</div>',{g:g.id})}
document.addEventListener('change',async ev=>{try{
  const x=ev.target;
  if(x.id==='video-length'){store.seconds=Number(x.value);return}
  if(!x.files?.length)return;
  if(x.id==='album-files'){listImportFiles(x.files);return}
  if(x.id==='clip-file'){await importClip(x.files[0]);return}
  if(x.id==='ref-file'||x.id==='person-file'){
    requireRights();const original=dlg,f=x.files[0];Guard.text(f.name);note('正在设备上检查照片…');
    const img=await M.imported(f);if(dlg!==original||!$('modal').open)return;
    if(x.id==='ref-file'){store.referenceVirtual=false;setRef(img,f.name.replace(/\.[^.]+$/,''),true)}
    else{dlg.virtual=false;tempPerson=img;$('personpreview').innerHTML='<div class="displayref"><span class="personthumb"><img alt="" src="'+e(M.src(img))+'"></span>参考照片已就绪</div>'}
  }else if(x.id==='shots-file'){const g=idGroup(dlg.g);importMap(g,x.files,dlg.s?getShot(g,dlg.s):null)}
}catch(err){note(err.message);if(ev.target.type==='file')ev.target.value=''}});
async function checkEngine(){if(!['127.0.0.1','localhost'].includes(location.hostname))return;let status=await api('status');if(status.name!=='suishou-local')return;store.local=status;store.engine=status.login&&localPref()!=='manual'?'codex':'manual';form()}
function editingCaption(){return {title:$('cap-title').value.trim(),body:$('cap-body').value.trim()}}
function usePlanData(p){return Core.make({mode:'random',theme:p.theme,topic:'',count:p.count,style:p.style})}
async function act(a,b){
let g=idGroup(b.dataset.g||dlg.g),s=g?getShot(g,b.dataset.s||dlg.s):null,pe=store.people.find(x=>x.id===b.dataset.p),pl=store.plans.find(x=>x.id===b.dataset.p);
switch(a){
case 'terms':terms();break;
case 'business':business();break;
case 'copy-contact':await clip(CONTACT);note('已复制微信号 '+CONTACT);break;
case 'set-provider':if(Studio.provider[b.dataset.provider]){store.engine='manual';localPref('manual');store.provider=b.dataset.provider;try{localStorage.setItem('film-provider',store.provider)}catch{}form();closeModal()}break;
case 'model':{const fromLibrary=!!b.closest('#library-models');store.modelId=b.dataset.model;store.source='model';go('studio');form();if(fromLibrary)window.scrollTo({top:0,behavior:'smooth'});break}
case 'toggle-custom':store.custom=!store.custom;form();$('theme').focus();break;
case 'video-style':if(Object.values(Studio.videoExamples).flat().includes(store.videoNotes))store.videoNotes='';store.videoStyle=b.dataset.style;form();break;
case 'video-example':store.videoNotes=b.dataset.value;form();break;
case 'open-video':videoDialog(g);break;
case 'confirm-reference':requireRights();await screenReference(dlg.ref);setRef(dlg.ref,dlg.refName,true);break;
case 'video-from':store.format='video';store.theme='';store.topic='';if(g.virtual||g.seed){setRef(s.src,s.title,true);store.referenceVirtual=true}else{store.referenceVirtual=false;setRef(s.src,s.title)}break;
case 'cap-platform':{const c=editingCaption();Guard.text(c.title,c.body);dlg.cache[dlg.p]=c;caption(g,b.dataset.platform,0,dlg.cache);break}
case 'mark-album-ai':{g.origin='ai';await saveGroup(g);caption(g,dlg.p,0,dlg.cache);break}

case 'close':closeModal();break;
case 'share-tool':await shareTool();break;
case 'copy-site-url':await clip($('share-url').value);note('已复制网址');break;
case 'new-import':openImportAlbum();break;
case 'save-import-album':await busy(b,'正在整理',saveImportAlbum);break;
case 'settings':openSettings();break;
case 'check-engine':await checkEngine();openSettings();break;
case 'engine-manual':case 'engine-codex':store.engine=a==='engine-codex'?'codex':'manual';localPref(store.engine);form();closeModal();note('已使用'+(store.engine==='codex'?'本机 Codex':' ChatGPT 接力'));break;
case 'shuffle-presets':{let old=new Set(store.preset.map(t=>t.tag));store.preset=Core.mix(Core.topics.filter(t=>!old.has(t.tag))).slice(0,5);form();break}
case 'choose-ref':openRef();break;
case 'clear-ref':store.pickRef=null;store.rights=false;store.referenceVirtual=false;store.refName='';form();break;
case 'create':{if(writing)return;writing=true;try{await busy(b,'准备中',createFromForm)}finally{writing=false}break}
case 'all-groups':store.filter='all';renderGroups();break;
case 'groupmenu':groupMenu(g);break;
case 'photo':photo(g,s);break;
case 'pick':s.picked=!s.picked;await saveGroup(g);break;
case 'shot-info':shotInfo(g,s);break;
case 'handoff':handoff(g,s);break;
case 'copy-prompt':Guard.text(dlg.prompt);await clip(dlg.prompt);note('已复制拍摄单');break;
case 'download-ref':{const b=await M.blob(dlg.ref);M.download(b,'主角参考.'+ext(b));break}
case 'do-import':await busy(b,'保存中',async()=>{const original=dlg;const ids=[...document.querySelectorAll('.mapping')].map(v=>v.value);if(new Set(ids).size!==ids.length)throw Error('同一个镜头只能放一张照片。');const files=[];for(const f of pendingFiles){Guard.text(f.name);files.push(await M.imported(f))}if(original!==dlg||!$('modal').open)return;const updated={...g,shots:g.shots.map(s=>{let i=ids.indexOf(s.id);return i<0?s:{...s,src:files[i],picked:true,status:'ready',error:'',motion:null,live:null}})};await saveGroup(updated);closeModal();note('已导入 '+files.length+' 张照片')});break;
case 'download-prompts':Guard.group(g);dlText(g.shots.map((s,i)=>(i+1)+'. '+s.title+'\n'+s.prompt).join('\n\n'),Core.nameSafe(g.title)+'_拍摄单.txt');break;
case 'reuse':{
  store.format='photo';store.theme=g.brief;store.custom=g.mode==='custom';store.style=Core.styles[g.style]?g.style:'清新日常';store.count=[2,3,4,6].includes(g.shots.length)?g.shots.length:2;store.topic=g.topic||'';
  const built=Studio.models.find(m=>m.image===g.ref);
  if(built){store.modelId=built.id;store.source='model'}else if(g.ref){setRef(g.ref,g.refName||'参考人物');break}else store.source='random';
  closeModal();go('studio');form();window.scrollTo({top:0,behavior:'smooth'});break}
case 'delete-group':if(g.shots.some(s=>['running','queued'].includes(s.status))){note('这组还在生成，完成后可以删除');break}confirmBox('删除这一组？','这组照片、配文和动态将从工作台移除。',async()=>{if(g.engine==='codex'&&store.local)await api('remove',{id:g.id});await db.del('groups',g.id);store.groups=store.groups.filter(x=>x.id!==g.id);renderGroups();closeModal();note('作品组已删除')});break;
case 'confirm':await busy(b,'处理中',dlg.fn);break;
case 'dl-photo':{const file=await M.blob(s.src);M.download(file,basename(g,s)+'.'+ext(file));break}
case 'continue-person':store.format='photo';store.theme='';store.topic='';store.referenceVirtual=!!(g.seed||g.virtual);setRef(s.src,s.title,store.referenceVirtual);note('主角已选好，写下这组要拍的场景');break;
case 'add-person':personDialog();break;
case 'save-from':personDialog(s.src);dlg.virtual=!!(g.seed||g.virtual);break;
case 'save-person':await busy(b,'保存中',async()=>{requireRights();let name=$('person-name').value.trim();Guard.text(name);if(!tempPerson||!name)throw Error('请选一张参考照，并给人物起个名字。');await screenReference(tempPerson);const person={id:Core.uuid(),name,virtual:!!dlg.virtual,image:await M.blob(tempPerson),created:Date.now()};await db.put('people',person);store.people.unshift(person);renderPeople();closeModal();note('已存入人物库')});break;
case 'use-person':case 'choose-person':if(pe){store.referenceVirtual=!!pe.virtual;if(a==='choose-person')requireRights();await screenReference(pe.image);setRef(pe.image,pe.name,a==='choose-person')}break;
case 'del-person':confirmBox('移除这个人物？','已生成的作品仍可在作品台查看。',async()=>{await db.del('people',pe.id);store.people=store.people.filter(x=>x.id!==pe.id);renderPeople();closeModal()});break;
case 'redraw':case 'outfit':show('variant',a==='outfit'?'同景换装':'重拍这一张','<div class="dialogbody"><p>'+e(s.title)+' · 新照片会另存为一组。</p>'+(!(g.seed||g.virtual)?rightsCheck():'')+'<textarea id="variant-words" class="dialogtext" maxlength="400" rows="3" placeholder="'+(a==='outfit'?'比如，换成米白色针织衫和深蓝牛仔裤':'比如，镜头稍微拉远，等她回头那一刻')+'"></textarea></div><div class="modalacts">'+btn('do-variant',store.engine==='codex'?'生成新照片':'创建单张拍摄单','aperture','','primary')+'</div>',{g:g.id,s:s.id,variant:a});break;
case 'do-variant':await busy(b,'创建中',async()=>{if(!(g.seed||g.virtual))requireRights();const outfit=dlg.variant==='outfit',change=$('variant-words').value.trim();Guard.text(change);if(outfit&&!change)throw Error('请写下想换的衣服。');const v=Core.make({mode:'series',theme:g.brief,style:Core.styles[g.style]?g.style:'清新日常',count:1,ref:s.src,refName:s.title});v.virtual=!!(g.seed||g.virtual);v.title=s.title+' · '+(outfit?'换装':'重拍');v.shots[0].title=v.title;v.shots[0].prompt=(outfit?'严格保留参考照片中的成年人物、场景、光线和机位，只更换服装。服装要求：':'以参考图为准重拍这一帧。保持人物身份与生活照质感。镜头要求：')+(change||'自然调整抓拍瞬间，视角略有变化。')+'\n原镜头：'+s.prompt;await submit(v)});break;
case 'retry':Guard.group(g);await busy(b,'重新排队',async()=>{await api('retry',{id:g.id});await syncLocal();closeModal();note('失败的镜头已重新排队')});break;
case 'try-sample': {
  const sample = Core.seed();
  const existing = idGroup(sample.id);
  if (existing) caption(existing);
  else {
    await saveGroup(sample);
    caption(sample);
  }
  break;
}
case 'caption':caption(g);break;
case 'next-caption':{dlg.variant=(dlg.variant+1)%3;const c=Studio.draft(g,dlg.p,dlg.variant,true);$('cap-title').value=c.title;$('cap-body').value=c.body;break}
case 'copy-caption':{let c=editingCaption();Guard.text(c.title,c.body);await clip(Studio.published(g,c));note('已复制'+Studio.platforms[dlg.p]+'配文');break}
case 'save-caption':{let c=editingCaption();if(!c.title&&!c.body)throw Error('请填写标题或正文。');Guard.text(c.title,c.body);dlg.cache[dlg.p]=c;g.captions={...(g.captions||{}),...dlg.cache};if(g.captions.wechat)g.caption=g.captions.wechat;await saveGroup(g);closeModal();note('配文已保存');break}
case 'copy-caption-brief':await clip('请根据我上传的这组生活照，为微信贴图号配文。主题是「'+g.brief+'」。请给 3 个 18 字内标题和一段 80 字以内正文。用普通人发照片的语气，抓住画面里真实的小细节，不虚构地名、店名。');note('已复制写作指令，可与精选照片一起发给 ChatGPT');break;
case 'ai-caption':await busy(b,'正在看图',async()=>{let shots=g.shots.filter(s=>s.src&&s.picked);if(!shots.length)shots=g.shots.filter(s=>s.src);let imgs=await Promise.all(shots.slice(0,4).map(async s=>M.dataUrl(await M.jpeg(s.src))));let c=await api('copy',{theme:g.brief,images:imgs});Guard.text(c.title,c.body);if(dlg.kind==='caption'&&dlg.g===g.id){$('cap-title').value=c.title;$('cap-body').value=c.body;note('文案已生成，可编辑后保存')}});break;
case 'export':exportBox(g);break;
case 'do-export':await busy(b,'正在打包',()=>doExport(g));break;
case 'motion':motionBox(g,s);break;
case 'make-gif':await busy(b,'正在编码',async()=>{const val=$('move-style').value;s.motion=await M.motion(s.src,val,(n,t)=>b.textContent='正在编码 '+n+'/'+t,!!Studio.stamp(g));await saveGroup(g);M.download(s.motion,basename(g,s)+'.gif');closeModal();note('循环动图已保存')});break;
case 'dl-gif':M.download(s.motion,basename(g,s)+'.gif');break;
case 'make-live':await busy(b,'Mac 正在编码',async()=>{s.live=await api('live',{image:await M.dataUrl(await M.jpeg(s.src,false,!!Studio.stamp(g))),motion:$('move-style').value},true);await saveGroup(g);M.download(s.live,basename(g,s)+'_实况.zip');closeModal();note('实况文件对已保存')});break;
case 'dl-live':M.download(s.live,basename(g,s)+'_实况.zip');break;
case 'add-plan':planDialog();break;
case 'save-plan':await busy(b,'正在保存',async()=>{let theme=$('plan-theme').value.trim(),due=new Date($('plan-time').value).getTime();Guard.text(theme);if(!theme||!Number.isFinite(due))throw Error('请填写拍摄主题和时间。');const plan={id:Core.uuid(),theme,due,count:Number($('plan-n').value),style:$('plan-style').value,auto:!!$('plan-auto')?.checked,done:false};if(plan.auto){if(due<=Date.now())throw Error('自动排期需要选择未来的时间。');let j=usePlanData(plan);j.engine='codex';plan.groupId=j.id;await api('plans',{plan,job:await jobPayload(j)})}await db.put('plans',plan);store.plans.push(plan);renderPlans();closeModal();note('日更排期已保存')});break;
case 'run-plan':await busy(b,'创建中',async()=>{let j=usePlanData(pl);if(pl.groupId)j.id=pl.groupId;await submit(j);pl.done=true;pl.groupId=j.id;await db.put('plans',pl);renderPlans()});break;
case 'goto-group':go('studio');store.filter='all';renderGroups();requestAnimationFrame(()=>document.getElementById('g-'+g.id)?.scrollIntoView({block:'start'}));break;
case 'del-plan':confirmBox('移除这条排期？','该主题将从日更计划中移除。',async()=>{if(pl.auto&&store.local)await api('plan-remove',{id:pl.id});await db.del('plans',pl.id);store.plans=store.plans.filter(x=>x.id!==pl.id);renderPlans();closeModal()});break;
}}
document.addEventListener('input',ev=>{if(ev.target.id==='video-notes'){store.videoNotes=ev.target.value;themeFeedback()}});
document.addEventListener('click',async ev=>{
  const relay=ev.target.closest('a[data-relay-link]');
  if(relay){try{Guard.text(dlg.prompt);clip(dlg.prompt).then(()=>note('已复制，请在'+dlg.service+'中粘贴')).catch(()=>note('请展开镜头文字手动复制'))}catch(err){ev.preventDefault();note(err.message)}return}
  const b=ev.target.closest('button');if(!b)return;
  try{if(b.dataset.nav){go(b.dataset.nav);window.scrollTo(0,0)}
    else if(b.dataset.format){store.format=b.dataset.format;form()}
    else if(b.dataset.source){store.source=b.dataset.source;form()}
    else if(b.dataset.count){store.count=Number(b.dataset.count);form()}
    else if(b.hasAttribute('data-topic')){store.topic=b.dataset.topic;store.theme=Core.topics.find(t=>t.tag===store.topic)?.theme||'';form()}
    else if(b.dataset.filter){store.filter=b.dataset.filter;renderGroups()}
    else if(b.dataset.act)await act(b.dataset.act,b)
  }catch(err){note(err?.message||'操作未完成，请重试')}
});
window.addEventListener('hashchange',()=>go(location.hash.slice(1)));
async function shareTool(){
  const hosted=['suishou-studio.congenialledge4.chatgpt.site','localhost','127.0.0.1',''].includes(location.hostname);
  const link=hosted?SHORT_URL:location.origin+location.pathname;
  let copied=false;try{await clip(link);copied=true}catch{}
  show('share','分享随手片场','<div class="dialogbody">'+(hosted?'<div class="share-qr"><img src="'+e(M.src('./media/share-code.png'))+'" width="168" height="168" alt="随手片场短网址二维码"></div>':'')+
    '<label for="share-url" class="fieldlabel">'+(copied?'已复制网址，可直接发给朋友':'复制网址发给朋友')+'</label><input id="share-url" class="dialoginput" readonly value="'+e(link)+'">'+(hosted?'<p class="hint">部分大陆网络无法打开当前托管网址。内测时也可以通过微信发送电脑离线包。</p>':'')+(!globalThis.FILM_OFFLINE&&!store.local?'<a class="btn tint" href="./suishou-offline.zip" download>下载电脑离线包</a>':'')+'</div><div class="modalacts">'+btn('copy-site-url','复制网址','copy','','primary')+'</div>');
}
function openImportAlbum(){
  const title=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric'})+'的随手拍';
  show('import-album','导入已有照片',
    '<div class="dialogbody"><div><label for="new-album-title" class="fieldlabel">作品名称</label>'+
    '<input id="new-album-title" class="dialoginput" maxlength="48" placeholder="'+e(title)+'"></div>'+
    rightsCheck()+'<div><label for="album-origin" class="fieldlabel">这组素材的来源</label><select id="album-origin" class="dialoginput"><option value="">请选择</option><option value="camera">自行拍摄或已授权的实拍</option><option value="ai">含 AI 生成或合成图片</option></select></div><label class="btn importline">'+ic('upload')+'选择照片<input id="album-files" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden></label>'+
    '<p class="hint" id="import-files">每组可选 1–9 张 JPG、PNG 或 WebP。原图保存在当前浏览器。</p></div>'+
    '<div class="modalacts">'+btn('save-import-album','加入作品台','check','disabled','primary')+'</div>',{files:[],defaultTitle:title});
}
function listImportFiles(files){
  const selected=Array.from(files),button=document.querySelector('[data-act="save-import-album"]');
  dlg.files=[];button.disabled=true;
  if(!selected.length||selected.length>9){$('import-files').textContent='每组可选 1–9 张，请重新选择。';return}
  dlg.files=selected;button.disabled=false;
  $('import-files').textContent=selected.map((f,i)=>(i+1)+'. '+f.name).join('、');
}
async function saveImportAlbum(){
  const dialogState=dlg,title=$('new-album-title').value.trim()||dialogState.defaultTitle;
  requireRights();const origin=$('album-origin').value;if(!['camera','ai'].includes(origin))throw Error('请先选择素材来源。');Guard.text(title,...dialogState.files.map(f=>f.name));if(!dialogState.files.length)throw Error('先选一张照片。');
  const shots=[];
  for(const file of dialogState.files){
    const src=await M.imported(file);
    const name=file.name.replace(/\.[^.]+$/,'').slice(0,48);
    shots.push({id:Core.uuid(),title:name||'照片 '+(shots.length+1),src,status:'ready',picked:true,prompt:''});
  }
  if(dlg!==dialogState||!$('modal').open)return;
  const g={id:Core.uuid(),title,brief:title,created:Date.now(),mode:'imported',style:'原图',engine:'imported',origin,shots};
  try{await saveGroup(g)}catch(err){if(err.name==='QuotaExceededError')throw Error('浏览器剩余空间不足，可减少本次张数后重试。');throw err}
  store.filter='all';renderGroups();closeModal();note('已导入 '+shots.length+' 张，可编辑配文或下载发布包');
  requestAnimationFrame(()=>document.getElementById('g-'+g.id)?.scrollIntoView({block:'nearest',behavior:'smooth'}));
}
async function init(){try{const saved=localStorage.getItem('film-provider');if(Studio.provider[saved])store.provider=saved}catch{}form();const [groups,people,plans,mark]=await Promise.all([db.all('groups'),db.all('people'),db.all('plans'),db.get('meta','seeded')]);store.groups=groups;store.people=people;store.plans=plans;if(!mark){const g=Core.seed();await db.put('groups',g);await db.put('meta',{id:'seeded',yes:true});if(!idGroup(g.id))store.groups.unshift(g)}renderGroups();go(location.hash.slice(1)||'studio');await checkEngine().catch(()=>{});if(store.local){await syncLocal();setInterval(()=>syncLocal().catch(()=>{}),4000)}}
