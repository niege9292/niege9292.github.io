'use strict';
const Core=(()=>{
const topics=[
 {tag:'咖啡馆',theme:'周末在咖啡馆偷半天空闲',loc:['窗边的小圆桌','吧台旁的取餐口','街角咖啡店门口','露台靠墙的长凳'],act:['用指尖轻轻转动冰咖啡杯','捧着杯子听朋友讲话','把搭在椅背上的外套拿起来','被窗外经过的自行车吸引']},
 {tag:'老街漫步',theme:'慢慢走过深圳的老街',loc:['老式骑楼的阴影里','报刊亭旁的窄巷','社区面包店门口','街角转弯处'],act:['提着纸袋侧身让路','抬头辨认一面旧招牌','伸手接过刚买的小吃','过马路前停了半步']},
 {tag:'居家日常',theme:'待在家里的松弛周末',loc:['阳台晾衣架旁','餐桌靠近窗的一端','门厅穿衣镜旁','半开的厨房门边'],act:['冲好一杯手冲咖啡','对镜理一下衣领','正踮脚够书架上的书','刚把洗好的梨放进盘里']},
 {tag:'海边日落',theme:'去深圳湾等太阳落下',loc:['海边步道栏杆旁','海风吹动的树荫下','堤岸台阶上','通往海面的坡道'],act:['把吹乱的头发别到耳后','停下来看远处水面','拎着帆布包往前走','抬手挡住一点夕阳']},
 {tag:'花店挑花',theme:'街角花店里的一束小花',loc:['老社区花店的门口','花店后排木架前','鲜花集市的小摊边','摆满水桶的店内过道'],act:['弯腰端详一朵花','接过用牛皮纸包好的花束','伸手比对两支花的颜色','闻着一小束洋甘菊']},
 {tag:'出门穿搭',theme:'出门前的最后一分钟',loc:['楼下电梯间','走廊尽头的窗前','玄关的落地镜前','公寓门口的小台阶'],act:['调整帆布包肩带','回头找掉在桌上的钥匙','边走边挽起袖口','用手机照一下今天的穿搭']},
 {tag:'雨天散步',theme:'雨刚停，出门透口气',loc:['挂着水滴的便利店门口','湿漉漉的人行道','老小区的雨棚边','公交站牌下'],act:['把收好的伞放进袋子','小步绕过地上的水洼','抬手试试还有没有雨','停下来给湿叶子拍照']},
 {tag:'菜场早晨',theme:'早起的人先逛一圈菜市场',loc:['早市的蔬菜摊边','熟食档旁的过道','开满小摊的巷子口','社区水果店外'],act:['挑了两只熟透的番茄','握着刚出炉的包子','拎起装着青菜的布袋','笑着听摊主说话']},
 {tag:'书店闲逛',theme:'在书店消磨一个下午',loc:['独立书店窄窄的书架间','二手书摊前','书店靠窗的木桌旁','旧书柜的拐角'],act:['翻开刚抽出来的一本书','把读过的书推回书架','探身去看书脊','坐下来让朋友看一页插画']},
 {tag:'夜市晚饭',theme:'晚饭就交给街边小摊',loc:['面馆雾气氤氲的窗旁','夜市入口的路灯下','热闹的路边小吃摊前','巷口的折叠桌旁'],act:['接过一份热腾腾的肠粉','把椅子往朋友身边挪','低头搅动碗里的汤','用纸巾擦掉杯壁的水珠']}
];
const styles={'清新日常':'手机直出的人间烟火感，柔和自然光、低锐化、接近原片的色彩','街头胶片':'小型旁轴相机的抓拍感，轻微颗粒、温暖高光、克制的胶片颜色','氛围穿搭':'朋友随手拍的当日穿搭，衣料真实、光影温柔、姿态松弛'};
const angles=['稍远一点的环境人像','朋友视角的半身照','微微侧后方的抓拍','自然平视的三分之二身照','走动中的回身一瞥','有一点前景遮挡的近景'];
const looks=['齐肩短发、奶油色针织衫','利落的低马尾、砖红色棉衬衣','黑色长直发、浅蓝牛仔外套','微卷中长发、亚麻白衬衫','短卷发、藏青色条纹上衣','松松的丸子头、灰绿色开衫','黑色耳下短发、墨蓝色工装衬衣','及肩卷发、焦糖色夹克'];function uuid(){
    if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
    const hex=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
const mix=a=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[j],b[i]]=[b[i],b[j]]}return b};const pick=a=>a[Math.floor(Math.random()*a.length)];
const dateLocal=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const nameSafe=s=>String(s||'随手拍').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,42)||'随手拍';
function seed(){let imgs=[['cafe','窗边那杯冰咖啡',0],['street','拐进老街',1],['flowers','挑一束小雏菊',4],['coast','等到海边亮灯',3]];return {id:'opening-album',title:'深圳周末，随手四拍',mode:'random',style:'清新日常',engine:'sample',created:Date.now(),seed:true,brief:'深圳的周末，把时间花在咖啡馆、老街、花店和海边。',caption:{title:'周末没走远，在深圳捡了四个瞬间',body:'窗边的冰咖啡还没喝完，街口的花已经挑好了。走到深圳湾的时候刚好赶上日落。\n\n你最想在哪一张里多待十分钟？'},shots:imgs.map(([k,title,n],i)=>({id:'sample-'+k,title,prompt:topics[n].theme+'。'+topics[n].loc[0]+'，'+topics[n].act[0]+'，24岁以上的虚构成年人物，朋友手机抓拍，竖幅单张照片。',src:'./media/'+k+'.jpg',status:'ready',picked:true}))}}
function make({mode,style,count,theme,topic,ref,refName}){let deck=mix(topics),main=topics.find(t=>t.tag===topic),explicit=theme.trim(),title=explicit||main?.theme||(mode==='series'?'同一个人的周末相册':'随机生活随拍'),vibes=mix(looks),shots=[],ang=mix(angles),anchor=pick(looks);
 const genLoc=['主题场景的入口或外侧','走近主体的活动区域','同一主题下的另一处角落','主人公短暂停留的地方','能交代环境的开阔位置','带有自然前景的安静角落'],genAct=['动作刚刚开始，神情放松','做与主题密切相关的一件小事','回应身旁朋友的声音','停下观察一个有关主题的小细节','自然而然换一个方向','与一个符合主题的物品互动'];
 const locset=main?mix(main.loc):mix(genLoc),actset=main?mix(main.act):mix(genAct);
 for(let i=0;i<count;i++){let t=main||deck[i%deck.length],custom=!!explicit&&!main,loc=custom?locset[i%locset.length]:main?locset[i%locset.length]:pick(t.loc),act=custom?actset[i%actset.length]:main?actset[i%actset.length]:pick(t.act);let person=mode==='series'?(i===0&&!ref?'建立本组唯一主角，外形方向为'+anchor+'。':'以提供的参考照片为身份锚点，保持脸型、五官、发色、年龄一致，除非主题要求，保留同一身穿着。'):'本张是独立人物，外形方向为'+vibes[i%vibes.length]+'，若与用户指定细节冲突，优先服从主题。';
 let prompt=mode==='custom'?explicit+'\n第 '+(i+1)+' 张，共 '+count+' 张。忠实遵循以上手写指令，采用'+ang[i%ang.length]+'。':('拍摄主题：'+(explicit||t.theme)+'。\n这一帧：'+loc+'，'+act+'。机位：'+ang[i%ang.length]+'。\n'+person);
 prompt+='\n画面为一张独立的竖幅生活照片，'+(ref?'人物以已获授权的成年参考照为准':'主体是虚构的成年人（25岁以上）')+'，风格为'+styles[style]+'。保留自然皮肤细节和生活痕迹。独立成片，保留生成平台的来源标识。';
 shots.push({id:uuid(),title:custom||mode==='custom'?'镜头 '+String(i+1).padStart(2,'0')+' · '+ang[i%ang.length]:loc,prompt,status:'waiting',picked:true});}
 return {id:uuid(),mode,style,topic:main?.tag||'',title:title.slice(0,48),brief:title,created:Date.now(),engine:'manual',ref:ref||null,refName:refName||'',shots};}
function groupState(g){let s=g.shots;if(g.mode==='video')return s[0]?.clip?'ready':'waiting';if(s.every(x=>x.src))return 'ready';if(s.some(x=>x.status==='running'||x.status==='queued'))return 'running';if(s.some(x=>x.status==='error'))return 'error';return 'waiting'}
function captionFor(g,kind=0){if(g.engine==='imported'){
  const selected=g.shots.filter(s=>s.src&&s.picked).length||g.shots.length;
  if(kind===1)return {title:'哪一张最适合当封面？',body:'挑了 '+selected+' 张放在一起。要是只留一张，你会选哪张？'};
  if(kind===2)return {title:g.title,body:'把这几个瞬间收在一起。'};
  return {title:g.title,body:'今天的相册，选了 '+selected+' 张。'};
}
const first=g.shots.find(s=>s.src)||g.shots[0],count=g.shots.filter(s=>s.src).length||g.shots.length;const tag=g.topic||'',topicsCopy={
'咖啡馆':['坐在窗边，把时间喝慢一点','冰块化到一半，阳光才照到桌角。今天在窗边多坐了一会儿。','你会选靠窗，还是靠吧台？'],
'老街漫步':['今天没有目的地，只有几个街角','拐进小巷的时候，刚好闻到面包出炉。绕了点路，也多捡了几个瞬间。','你们那儿还有这样的老街吗？'],
'花店挑花':['路过花店，给今天挑了一束花','本来只想看一眼，走的时候手里多了一束小花。','你第一眼看中了哪一束？'],
'海边日落':['等海风，也等到了这一场日落','在栏杆边站了一会儿。海面一点点变金，等回过神，路灯已经亮了。','你上一次看日落是什么时候？'],
'居家日常':['今天的活动半径，只有一个家','窗户开了条缝，衣角被风轻轻带起来。周末可以过得很小。','如果今天不出门，你最想做什么？']};
let c=topicsCopy[tag],intro=g.brief.length>45?g.brief.slice(0,44)+'…':g.brief,scene=first.title.replace(/^镜头 \d+ · /,'');if(kind===0)return c?{title:c[0],body:c[1]+'\n\n'+c[2]}:{title:g.seed?'周末没走远，在深圳捡了四个瞬间':intro,body:g.seed?seed().caption.body:'这一组从「'+scene+'」开始。挑了 '+count+' 张，放在一起刚好是一段小相册。\n\n哪一张适合当封面？'};
if(kind===1)return {title:'封面纠结了，帮我选一张？',body:'「'+intro+'」拍成了这一组。\n如果只留一张，你会选第几张？'};return {title:(c?c[0]:intro).slice(0,26),body:c?c[1]:('把「'+intro+'」放进今天的小相册。')};}
let dbPromise;function db(){return dbPromise??=new Promise((res,rej)=>{const req=indexedDB.open('suishou-filmroom',1);req.onupgradeneeded=()=>{for(const k of ['groups','people','plans','meta'])req.result.createObjectStore(k,{keyPath:'id'})};req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
async function dbOp(store,mode,fn){const d=await db();return new Promise((res,rej)=>{const tx=d.transaction(store,mode),r=fn(tx.objectStore(store));tx.oncomplete=()=>res(r.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||new Error('保存被中断'))})}
const storage={all:s=>dbOp(s,'readonly',t=>t.getAll()),get:(s,k)=>dbOp(s,'readonly',t=>t.get(k)),put:(s,v)=>dbOp(s,'readwrite',t=>t.put(v)),del:(s,k)=>dbOp(s,'readwrite',t=>t.delete(k))};
const memory=new Map();let temporary=false;
function bucket(k){if(!memory.has(k))memory.set(k,new Map());return memory.get(k)}
async function op(method,key,arg){if(!temporary){try{return await storage[method](key,arg)}catch(error){
if(!globalThis.FILM_OFFLINE||!['SecurityError','InvalidStateError','UnknownError','NotSupportedError','ReferenceError'].includes(error.name))throw error;
temporary=true;if(typeof document!=='undefined'){const notice=document.getElementById('offline-status');if(notice){notice.hidden=false;notice.textContent='当前浏览器仅支持临时作品，关闭前请下载发布包。'}}}}
const values=bucket(key);if(method==='all')return [...values.values()];if(method==='get')return values.get(arg);if(method==='put')return values.set(arg.id,arg);return values.delete(arg)}
const records={all:k=>op('all',k),get:(k,id)=>op('get',k,id),put:(k,v)=>op('put',k,v),del:(k,id)=>op('del',k,id)};
return {topics,styles,uuid,mix,pick,dateLocal,esc,nameSafe,seed,make,groupState,captionFor,records};})();
