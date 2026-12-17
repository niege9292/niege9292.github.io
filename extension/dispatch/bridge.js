const el=id=>document.getElementById(id)
const jobs=new Map()
function report(i,status){
 el('status'+i).textContent=status
 el('status'+i).dispatchEvent(new Event('change'))
}
document.documentElement.dataset.dispatch='ready'
el('send').addEventListener('click',async ev=>{
 if(!ev.isTrusted||el('send').disabled)return
 const file=el('video').files[0]
 const ids=sites.map((_,i)=>i).filter(i=>el('sel'+i).checked)
 if(!file||!file.type.startsWith('video/')||!ids.length||!el('title').value.trim())return
 if(file.size>512*1024*1024)return alert('扩展测试版每条限 512 MB，请改用手动上传。')
 if(file.size*ids.length>1024**3)return alert('选中平台的文件总量超过 1 GB，请减少平台分批投递。')
 if([...jobs.values()].some(j=>ids.includes(j.i)))return alert('已有投递正在进行，请检查后台。若页面中断，请关闭旧任务标签页并刷新工作台。')
 if(!confirm('将 '+file.name+' 上传到以下平台当前登录的账号：\n'+ids.map(i=>sites[i][0]).join('、')+'\n请先确认账号正确。上传可能产生平台草稿，扩展不会点击发布。'))return
 for(const i of ids){
 const id=crypto.randomUUID()
 const job={i,file,title:el('title').value.trim(),body:[el('body').value,el('tags').value].filter(Boolean).join('\n')}
 jobs.set(id,job)
 setTimeout(()=>{if(jobs.delete(id)&&file===el('video').files[0])report(i,'会话结束，请核对后台')},900000)
 report(i,'正在打开后台')
 try{if(!await chrome.runtime.sendMessage({op:'new',id,i}))throw Error()}catch{jobs.delete(id);report(i,'无法打开，请刷新重试')}
 }
})
chrome.runtime.onMessage.addListener((m,_,reply)=>{
 const job=jobs.get(m.id)
 if(!job)return
 if(m.op==='status'){if(job.file===el('video').files[0])report(job.i,m.text);if(m.end)jobs.delete(m.id);reply(true)}
 if(m.op==='info')reply({name:job.file.name,type:job.file.type,size:job.file.size,title:job.title,body:job.body,i:job.i})
 if(m.op==='chunk'){
 const reader=new FileReader()
 reader.onload=()=>reply(reader.result.split(',')[1])
 reader.onerror=()=>reply(null)
 reader.readAsDataURL(job.file.slice(m.offset,m.offset+1024*1024))
 return true
 }
})
