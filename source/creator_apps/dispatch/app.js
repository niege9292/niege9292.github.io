const $=id=>document.getElementById(id)
const modal=$('modal'),file=$('video'),player=$('player'),key='babu-log-v1'
const brands=['#ee8a21','#152324','#ec3651','#e16c98','#f46728','#e92223']
let timer,url
function toast(s){
 const out=document.querySelector('output')
 out.textContent=s;out.hidden=false;clearTimeout(timer);timer=setTimeout(()=>out.hidden=true,3000)
}
function progress(){
 const done=document.querySelectorAll('#targets input:checked').length
 $('progress').textContent='已发布 '+done+' / '+sites.length
}
function logs(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
function save(i,status){
 try{localStorage.setItem(key,JSON.stringify([{name:$('title').value,platform:sites[i][0],status,time:new Date().toLocaleString()},...logs()].slice(0,150)))}
 catch{toast('浏览器未允许保存记录')}
}
sites.forEach(([name,href],i)=>{
 const row=document.createElement('div');row.className='target'
 row.innerHTML='<b style="--brand:'+brands[i]+'">'+['微','抖','红','B','快','▶'][i]+'</b><strong>'+name+'</strong><a href="'+href+'" aria-label="打开'+name+'投稿后台" target="_blank" rel="noopener noreferrer">打开后台</a><label><input type="checkbox" id="done'+i+'" aria-label="'+name+'已发布">已发</label>'
 $('targets').append(row)
 row.querySelector('a').onclick=()=>window.dispatchEvent(new Event('babu:used'))
 const box=$('done'+i)
 box.onchange=()=>{
   if(!$('title').value.trim()){box.checked=false;$('title').focus();return toast('输入标题后即可登记')}
   save(i,box.checked?'已发布 · 手动登记':'已撤销登记')
   progress()
 }
})
$('copyAll').onclick=async()=>{
 const text=['title','body','tags'].map(id=>$(id).value.trim()).filter(Boolean).join('\n\n')
 if(!text)return toast('请先填写标题、简介或话题')
 try{await navigator.clipboard.writeText(text);toast('已复制标题、简介和话题');$('manualCopy').hidden=true}
 catch{const box=$('manualCopy');box.value=text;box.hidden=false;box.select();toast('请手动复制选中的文案')}
}
function resetProgress(){
 document.querySelectorAll('#targets input').forEach(box=>box.checked=false)
 $('manualCopy').hidden=true;progress()
}
$('title').addEventListener('input',resetProgress)
player.onerror=()=>toast('浏览器无法预览此视频，仍可使用文案和投稿入口')
file.onchange=()=>{
 const f=file.files[0];if(!f)return
 if(!f.type.startsWith('video/')){file.value='';return toast('请选择视频文件')}
 if(url)URL.revokeObjectURL(url)
 player.src=url=URL.createObjectURL(f);player.hidden=$('meta').hidden=false;$('drop').hidden=true
 $('filename').textContent=f.name+' · '+(f.size/1048576).toFixed(1)+' MB'
 if(!$('title').value.trim()||$('title').value===$('title').dataset.auto)$('title').value=f.name.replace(/\.[^.]+$/,'')
 $('title').dataset.auto=f.name.replace(/\.[^.]+$/,'')
 resetProgress()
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
progress()
