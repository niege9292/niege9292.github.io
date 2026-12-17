const ask=(op,data={})=>chrome.runtime.sendMessage({op,...data})
const status=(text,end=false)=>ask('status',{text,end})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
function uploadInput(){
 return [...document.querySelectorAll('input[type=file]:not(:disabled)')].find(x=>/video|\.mp4|\.mov/i.test(x.accept))
}
function fill(node,value){
 if(!node||!value||node.disabled||node.readOnly||(node.value||node.innerText||'').trim())return false
 node.focus()
 if(node.isContentEditable){
 if(!document.execCommand('insertText',false,value))return false
 }else{
 Object.getOwnPropertyDescriptor(node instanceof HTMLInputElement?HTMLInputElement.prototype:HTMLTextAreaElement.prototype,'value').set.call(node,value)
 }
 node.dispatchEvent(new Event('input',{bubbles:true}))
 node.dispatchEvent(new Event('change',{bubbles:true}))
 node.blur()
 return true
}
function fields(i){
 const nodes=[...document.querySelectorAll('input[type=text],input:not([type]),textarea,[contenteditable=true]')].filter(n=>n.getClientRects().length)
 const label=n=>['placeholder','data-placeholder','aria-label','data-contents'].map(k=>n.getAttribute(k)||'').join(' ')
 const title=nodes.find(n=>/标题|title/i.test(label(n)))
 const body=nodes.find(n=>n!==title&&/描述|正文|简介|分享你的|description|添加作品介绍/i.test(label(n)))
 if(i===5)return [document.querySelector('#title-textarea #textbox')||title,document.querySelector('#description-textarea #textbox')||body]
 return [title,body]
}
async function run(){
 const job=await ask('info')
 if(!job)return
 await status('请确认登录并进入上传页')
 let input
 for(let n=0;n<150&&!input;n++){input=uploadInput();if(!input)await wait(1000)}
 if(!input||input.files.length)return status('未找到空上传框，请手动处理',true)
 if(!await ask('start'))return
 const parts=[]
 for(let offset=0;offset<job.size;offset+=1024*1024){
 const chunk=await ask('chunk',{offset})
 if(!chunk)throw Error()
 parts.push(Uint8Array.from(atob(chunk),c=>c.charCodeAt(0)))
 if(parts.length%5===1)await status('本地传送 '+Math.floor(offset/job.size*100)+'%')
 }
 const file=new File(parts,job.name,{type:job.type})
 parts.length=0
 if(file.size!==job.size||!input.isConnected||input.files.length)throw Error()
 const dt=new DataTransfer()
 dt.items.add(file);input.files=dt.files
 input.dispatchEvent(new Event('input',{bubbles:true}))
 input.dispatchEvent(new Event('change',{bubbles:true}))
 status('已交给上传框，请核对进度')
 let a=false,b=!job.body
 for(let n=0;n<45;n++){
 if(n)await wait(1000)
 const [title,body]=fields(job.i)
 if(!a)a=fill(title,job.title)
 if(!b)b=fill(body,job.body)
 if(a&&b)break
 }
 await status('已传入文件 · '+(a&&b?'请核对文案和上传进度':'请补填'+(!a?'标题':'')+(!b?'简介':'')+'并检查上传'),true)
}
run().catch(()=>status('传送中断，请检查后台',true).catch(()=>{}))
