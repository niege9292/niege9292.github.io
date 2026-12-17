importScripts('sites.js')
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:desk}))
const store=chrome.storage.session
chrome.tabs.onRemoved.addListener(tab=>store.remove(String(tab)))
async function route(m,s){
 if(!s.tab||s.frameId!==0)return
 if(m.op==='new'&&s.url.startsWith(desk)&&sites[m.i]){
 const tab=await chrome.tabs.create({url:'about:blank',active:false})
 await store.set({[tab.id]:{from:s.tab.id,id:m.id,i:m.i,expires:Date.now()+900000}})
 await chrome.tabs.update(tab.id,{url:sites[m.i][1]})
 return true
 }
 const key=String(s.tab.id),j=(await store.get(key))[key]
 if(!j||j.expires<Date.now()||new URL(s.url).origin!==new URL(sites[j.i][1]).origin)return
 if(m.op==='info'&&j.started)return
 if(m.op==='start'){
 if(j.started)return false
 await store.set({[key]:{...j,started:true}})
 return true
 }
 if(!['status','info','chunk'].includes(m.op))return
 if(m.end)await store.remove(key)
 return chrome.tabs.sendMessage(j.from,{...m,id:j.id},{frameId:0})
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{route(m,s).then(x=>reply(x??null),()=>reply(null));return true})
