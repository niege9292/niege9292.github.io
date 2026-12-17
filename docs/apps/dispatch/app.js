const $=id=>document.getElementById(id)
const ready=()=>document.documentElement.dataset.dispatch==='ready'
const modal=$('modal'),file=$('video'),player=$('player'),key='babu-log-v1'
const brands=['#ee8a21','#152324','#ec3651','#e16c98','#f46728','#e92223']
let timer,url
function toast(s){
 const out=document.querySelector('output')
 out.textContent=s;out.hidden=false;clearTimeout(timer);timer=setTimeout(()=>out.hidden=true,3000)
}
function guide(){
 $('content').replaceChildren($('install').content.cloneNode(true));modal.showModal()
}
$('guide').onclick=guide
function list(){return sites.map((_,i)=>i).filter(i=>$('sel'+i).checked)}
function update(){
 const count=list().length
 $('all').textContent=count===6?'清空选择':'全选'
 $('guide').textContent=ready()?'扩展已连接':'安装扩展'
 $('hint').textContent=ready()?'扩展已连接 · 确认后会打开 '+count+' 个后台。请等传送完成再离开。':'未检测到扩展。安装后可辅助上传，或点「后台」手动投稿。'
 $('send').textContent=ready()?'一键分发到 '+count+' 个平台 →':'安装扩展以分发 →'
}
function logs(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
function save(i,status){
 try{localStorage.setItem(key,JSON.stringify([{name:$('title').value,platform:sites[i][0],status,time:new Date().toLocaleString()},...logs()].slice(0,150)))}
 catch{toast('浏览器未允许保存记录')}
}
sites.forEach(([name,href],i)=>{
 const row=document.createElement('div');row.className='target'
 row.innerHTML='<input type="checkbox" id="sel'+i+'"><label for="sel'+i+'"><b style="--brand:'+brands[i]+'">'+['微','抖','红','B','快','▶'][i]+'</b><span>'+name+'<small id="status'+i+'">待选择</small></span></label><a href="'+href+'" target="_blank" rel="noopener noreferrer">后台 ↗</a><button title="手动登记发布结果">登记</button>'
 $('targets').append(row)
 const box=$('sel'+i),s=$('status'+i)
 box.onchange=()=>{if(['待选择','待分发'].includes(s.textContent))s.textContent=box.checked?'待分发':'待选择';update()}
 s.onchange=()=>{if(!s.textContent.startsWith('本地传送'))save(i,s.textContent)}
 row.querySelector('button').onclick=()=>{
 if(!$('title').value.trim())return toast('请先输入标题')
 if(confirm('已核对 '+name+' 的账号、原创和 AI 标识，并确认后台已成功发布《'+$('title').value+'》？')){
 s.textContent='已发布 · 手动登记';box.checked=false;save(i,s.textContent);update()
 }
 }
})
$('all').onclick=()=>{const on=list().length!==6;sites.forEach((_,i)=>{const b=$('sel'+i);b.checked=on;b.onchange()})}
$('send').onclick=()=>{
 if(!ready())return guide()
 if(!file.files.length||!file.files[0].type.startsWith('video/'))return toast('先选择视频')
 if(!$('title').value.trim())return toast('请输入标题')
 if(!list().length)return toast('请勾选目标平台')
}
file.onchange=()=>{
 const f=file.files[0];if(!f)return
 if(!f.type.startsWith('video/')){file.value='';return toast('请选择视频文件')}
 if(url)URL.revokeObjectURL(url)
 player.src=url=URL.createObjectURL(f);player.hidden=$('meta').hidden=false;$('drop').hidden=true
 $('filename').textContent=f.name+' · '+(f.size/1048576).toFixed(1)+' MB'
 $('title').value=f.name.replace(/\.[^.]+$/,'')
 $('body').value=$('tags').value=''
 sites.forEach((_,i)=>$('status'+i).textContent=$('sel'+i).checked?'待分发':'待选择')
}
$('replace').onclick=()=>file.click()
$('cover').onclick=()=>{
 if(player.readyState<2)return toast('请等待视频画面载入')
 const [x,y]=$('ratio').value.split(':').map(Number),c=document.createElement('canvas')
 c.width=Math.round(1080*x/Math.min(x,y));c.height=Math.round(1080*y/Math.min(x,y))
 const s=Math.max(c.width/player.videoWidth,c.height/player.videoHeight),w=s*player.videoWidth,h=s*player.videoHeight
 c.getContext('2d').drawImage(player,(c.width-w)/2,(c.height-h)/2,w,h)
 const a=document.createElement('a');a.download=$('title').value+'-'+x+'x'+y+'.jpg';a.href=c.toDataURL('image/jpeg',.94);a.click()
}
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
 const field=$(b.dataset.copy)
 try{await navigator.clipboard.writeText(field.value);toast('已复制')}catch{field.select();toast('请手动复制所选内容')}
})
$('history').onclick=()=>{
 const c=$('content');c.innerHTML='<h2>本机投稿记录</h2><p>仅保留最近 150 条状态。上传进度以后台为准。</p>'
 for(const r of logs()){const p=document.createElement('p');p.textContent=[r.time,r.platform,r.name,r.status].join(' · ');c.append(p)}
 const b=document.createElement('button');b.textContent='清空记录';b.onclick=()=>{if(confirm('删除本机全部投稿记录？')){localStorage.removeItem(key);modal.close()}};c.append(b);modal.showModal()
}
new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['data-dispatch']})
update()
